import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashVerificationCode, randomReference, randomVerificationCode } from "@/lib/security";

const ALLOWED_VIOLENCE = new Set([
  "physical", "sexual", "emotional", "economic", "digital", "harmful-traditional", "stalking", "not-sure",
]);

function pickDestinations(input: unknown): ("ONE_STOP_CENTER" | "POLICE")[] {
  const arr = Array.isArray(input) ? input : [];
  const mapped = arr.map((v) => {
    if (v === "one-stop-center") return "ONE_STOP_CENTER" as const;
    if (v === "police") return "POLICE" as const;
    return null;
  }).filter(Boolean) as ("ONE_STOP_CENTER" | "POLICE")[];
  return [...new Set(mapped)];
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reportType = body?.reportType === "emergency" ? "EMERGENCY" : "STANDARD";
    const isUrgent = reportType === "EMERGENCY" ? true : !!body?.isUrgent;
    const language = ["en", "am", "om", "ti"].includes(body?.language) ? body.language : "en";

    const violenceTypesRaw = Array.isArray(body?.violenceTypes) ? body.violenceTypes : [];
    const violenceTypes = [...new Set(violenceTypesRaw.filter((v: unknown) => typeof v === "string" && ALLOWED_VIOLENCE.has(v)))] as string[];
    if (violenceTypes.length === 0) violenceTypes.push("not-sure");

    const description = String(body?.description || "").slice(0, 4000).trim();
    const locationText = String(body?.locationText || "").slice(0, 500).trim();
    const gpsLat = typeof body?.gpsLat === "number" && body.gpsLat >= -90 && body.gpsLat <= 90 ? body.gpsLat : null;
    const gpsLng = typeof body?.gpsLng === "number" && body.gpsLng >= -180 && body.gpsLng <= 180 ? body.gpsLng : null;

    let destinationTypes = pickDestinations(body?.destinations);
    if (destinationTypes.length === 0) {
      destinationTypes = reportType === "EMERGENCY" ? ["ONE_STOP_CENTER"] : ["ONE_STOP_CENTER"];
    }

    // Only verified, active institutions (US-05)
    const institutions = await prisma.institution.findMany({
      where: { type: { in: destinationTypes }, verified: true, active: true },
      orderBy: { createdAt: "asc" },
      include: { staff: { where: { active: true } } },
    });

    // Ensure one institution per selected type (prototype: first active verified)
    const selectedInstitutions = [] as typeof institutions;
    for (const t of destinationTypes) {
      const found = institutions.find((i) => i.type === t);
      if (found) selectedInstitutions.push(found);
    }
    if (selectedInstitutions.length === 0) {
      return NextResponse.json({ ok: false, message: "No verified active destination available." }, { status: 400 });
    }

    const reference = randomReference();
    const verificationCode = randomVerificationCode();
    const verificationCodeHash = hashVerificationCode(verificationCode);

    const report = await prisma.$transaction(async (tx) => {
      const created = await tx.report.create({
        data: {
          reference,
          verificationCodeHash,
          language,
          isUrgent,
          reportType,
          violenceTypes,
          description,
          locationText,
          gpsLat,
          gpsLng,
          referrals: {
            create: selectedInstitutions.map((inst) => ({
              institutionId: inst.id,
              status: "PENDING_DELIVERY",
            })),
          },
        },
        include: { referrals: true },
      });

      await tx.auditLog.create({
        data: {
          reportId: created.id,
          actorType: "SURVIVOR",
          action: "REPORT_CREATED",
          details: `type=${reportType};destinations=${selectedInstitutions.map((i) => i.type).join(",")}`,
        },
      });

      // Notifications for institution staff (in-app). No report details in notification body.
      const notificationsToCreate: Array<{
        audience: "STAFF" | "SURVIVOR";
        channel: "IN_APP";
        type: string;
        title: string;
        body: string;
        reportId: string;
        referralId?: string;
        institutionId?: string;
        staffUserId?: string;
      }> = [];

      for (const referral of created.referrals) {
        const inst = selectedInstitutions.find((i) => i.id === referral.institutionId);
        const staffMembers = inst?.staff || [];
        for (const staff of staffMembers) {
          notificationsToCreate.push({
            audience: "STAFF",
            channel: "IN_APP",
            type: "NEW_REFERRAL",
            title: isUrgent ? "New urgent referral received" : "New referral received",
            body: "A new report referral was received. Open the dashboard to review and acknowledge it.",
            reportId: created.id,
            referralId: referral.id,
            institutionId: referral.institutionId,
            staffUserId: staff.id,
          });
        }

        // If configured channels existed (SMS/email), we would queue them here.
        // Prototype: record an in-app system note only; no real SMS/email is sent.
        await tx.caseMessage.create({
          data: {
            referralId: referral.id,
            senderType: "SYSTEM",
            body: "Report received. Waiting for institution acknowledgment.",
          },
        });
      }

      // Survivor-facing notification (visible after ref+code tracking)
      notificationsToCreate.push({
        audience: "SURVIVOR",
        channel: "IN_APP",
        type: "REPORT_SUBMITTED",
        title: "Report submitted",
        body: "Your report was submitted. You can track updates here using your reference and private code.",
        reportId: created.id,
      });

      if (notificationsToCreate.length > 0) {
        await tx.notification.createMany({ data: notificationsToCreate });
      }

      return created;
    }, { maxWait: 10000, timeout: 25000 });

    return NextResponse.json({
      ok: true,
      // Return reference and private code once. (Code is not stored in plain text.)
      reference: report.reference,
      verificationCode,
      createdAt: report.createdAt.toISOString(),
      destinations: selectedInstitutions.map((i) => i.type === "ONE_STOP_CENTER" ? "one-stop-center" : "police"),
    }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reports error", err);
    return NextResponse.json({ ok: false, message: "Could not save report." }, { status: 500 });
  }
}
