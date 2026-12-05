import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashVerificationCode, randomReference, randomVerificationCode } from "@/lib/security";
import { emitEmergencyEvent } from "@/lib/emergency";

const ALLOWED_VIOLENCE = new Set([
  "physical", "sexual", "emotional", "economic", "digital", "harmful-traditional", "stalking", "not-sure",
]);

const ALLOWED_REPORTING = new Set(["self", "witness", "someone-else", "anonymous"]);
const ALLOWED_SUPPORT = new Set(["police", "medical", "legal", "shelter", "counseling"]);

function cleanText(value: unknown, max: number): string {
  return String(value ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

function parseAge(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const age = Number(value);
  return Number.isInteger(age) && age >= 0 && age <= 120 ? age : null;
}

function parseIncidentDate(value: unknown): Date | null {
  const text = cleanText(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const parsed = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseIncidentTime(value: unknown): string {
  const text = cleanText(value, 5);
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text) ? text : "";
}

function pickDestinations(input: unknown): ("ONE_STOP_CENTER" | "POLICE")[] {
  const arr = Array.isArray(input) ? input : [];
  const mapped = arr.map((v) => {
    if (v === "one-stop-center") return "ONE_STOP_CENTER" as const;
    if (v === "police") return "POLICE" as const;
    return null;
  }).filter(Boolean) as ("ONE_STOP_CENTER" | "POLICE")[];
  return [...new Set(mapped)];
}

function destinationsForSupport(support: string[]): ("ONE_STOP_CENTER" | "POLICE")[] {
  const destinations = new Set<"ONE_STOP_CENTER" | "POLICE">(["ONE_STOP_CENTER"]);
  if (support.includes("police")) destinations.add("POLICE");
  return [...destinations];
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reportType = body?.reportType === "emergency" ? "EMERGENCY" : "STANDARD";
    const isUrgent = reportType === "EMERGENCY" ? true : !!body?.isUrgent;
    const language = ["en", "am", "om", "ti"].includes(body?.language) ? body.language : "en";

    const reportingType = ALLOWED_REPORTING.has(body?.reportingType) ? body.reportingType : "self";

    const violenceTypesRaw = Array.isArray(body?.violenceTypes) ? body.violenceTypes : [];
    const violenceTypes = [...new Set(violenceTypesRaw.filter((v: unknown) => typeof v === "string" && ALLOWED_VIOLENCE.has(v)))] as string[];
    if (violenceTypes.length === 0) violenceTypes.push("not-sure");

    const supportRequiredRaw = Array.isArray(body?.supportRequired) ? body.supportRequired : [];
    const supportRequired = [...new Set(supportRequiredRaw.filter((v: unknown) => typeof v === "string" && ALLOWED_SUPPORT.has(v)))] as string[];

    const description = cleanText(body?.description, 4000);
    const incidentDate = parseIncidentDate(body?.incidentDate);
    const incidentTime = parseIncidentTime(body?.incidentTime);
    const ongoingIncident = !!body?.ongoingIncident;

    const locationText = cleanText(body?.locationText, 500);
    const region = cleanText(body?.region, 100);
    const city = cleanText(body?.city, 100);
    const zone = cleanText(body?.zone, 100);
    const woreda = cleanText(body?.woreda, 100);
    const kebele = cleanText(body?.kebele, 100);

    const gpsLat = typeof body?.gpsLat === "number" && body.gpsLat >= -90 && body.gpsLat <= 90 ? body.gpsLat : null;
    const gpsLng = typeof body?.gpsLng === "number" && body.gpsLng >= -180 && body.gpsLng <= 180 ? body.gpsLng : null;

    const survivorName = cleanText(body?.survivorName, 120);
    const survivorAge = parseAge(body?.survivorAge);
    const survivorPhone = cleanText(body?.survivorPhone, 40);
    const safeContact = cleanText(body?.safeContact, 200);

    const perpetratorRelationship = cleanText(body?.perpetratorRelationship, 120);
    const perpetratorName = cleanText(body?.perpetratorName, 120);
    const perpetratorDetails = cleanText(body?.perpetratorDetails, 1000);

    const requestedDestinations = pickDestinations(body?.destinations);
    const destinationTypes = requestedDestinations.length > 0
      ? [...new Set<"ONE_STOP_CENTER" | "POLICE">(["ONE_STOP_CENTER", ...requestedDestinations])]
      : destinationsForSupport(supportRequired);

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
    if (!selectedInstitutions.some((institution) => institution.type === "ONE_STOP_CENTER")) {
      return NextResponse.json({ ok: false, message: "No verified active One-Stop Center is currently available." }, { status: 400 });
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
          reportingType,
          violenceTypes,
          description,
          incidentDate,
          incidentTime,
          ongoingIncident,
          locationText,
          region,
          city,
          zone,
          woreda,
          kebele,
          gpsLat,
          gpsLng,
          survivorName,
          survivorAge,
          survivorPhone,
          safeContact,
          perpetratorRelationship,
          perpetratorName,
          perpetratorDetails,
          supportRequired,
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
          details: `type=${reportType};reporting=${reportingType};support=${supportRequired.join(",")};destinations=${selectedInstitutions.map((i) => i.type).join(",")}`,
        },
      });

      // Urgent reports open an emergency response workflow for every receiving
      // institution. No live location exists until the survivor explicitly
      // consents on the tracking screen.
      if (isUrgent) {
        for (const referral of created.referrals) {
          const response = await tx.emergencyResponse.create({
            data: {
              reportId: created.id,
              referralId: referral.id,
              institutionId: referral.institutionId,
              status: "RECEIVED",
              statusHistory: {
                create: {
                  status: "RECEIVED",
                  note: "Urgent report received.",
                  actorType: "SURVIVOR",
                },
              },
            },
          });
          await tx.auditLog.create({
            data: {
              reportId: created.id,
              actorType: "SYSTEM",
              action: "EMERGENCY_RESPONSE_CREATED",
              details: `response=${response.id};institution=${referral.institutionId}`,
            },
          });
        }
      }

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
    }, {
      // The prototype uses a remote Postgres instance; give the transaction
      // enough time to finish on a slow connection.
      maxWait: 10000,
      timeout: 25000,
    });

    if (isUrgent) {
      for (const institution of selectedInstitutions) {
        emitEmergencyEvent({ institutionId: institution.id }, "emergency:new", {
          reason: "urgent_report",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      // Return reference and private code once. (Code is not stored in plain text.)
      reference: report.reference,
      verificationCode,
      createdAt: report.createdAt.toISOString(),
      referralId: report.referrals[0]?.id ?? null,
      destinations: selectedInstitutions.map((i) => i.type === "ONE_STOP_CENTER" ? "one-stop-center" : "police"),
    }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reports error", err);
    return NextResponse.json({ ok: false, message: "Could not save report." }, { status: 500 });
  }
}
