import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staff-auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const referral = await prisma.referral.findUnique({
      where: { id: params.id },
      include: { institution: true, report: true },
    });
    if (!referral || referral.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    if (referral.status === "ACKNOWLEDGED") {
      return NextResponse.json({ ok: true, already: true, referralId: referral.id });
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const upd = await tx.referral.update({
        where: { id: referral.id },
        data: {
          status: "ACKNOWLEDGED",
          acknowledgedAt: now,
          acknowledgedById: session.user.id,
          assignedStaffId: referral.assignedStaffId ?? session.user.id,
          assignedAt: referral.assignedAt ?? now,
        },
      });

      await tx.auditLog.create({
        data: {
          reportId: referral.reportId,
          actorType: "STAFF",
          actorId: session.user.id,
          action: "REFERRAL_ACKNOWLEDGED",
          details: `institution=${session.user.institutionId};referral=${referral.id}`,
        },
      });

      // Notify survivor (visible in tracking). No sensitive staff details beyond institution name.
      await tx.notification.create({
        data: {
          audience: "SURVIVOR",
          channel: "IN_APP",
          type: "REFERRAL_ACKNOWLEDGED",
          title: "Report acknowledged",
          body: `${referral.institution.name} has acknowledged your report.`,
          reportId: referral.reportId,
          referralId: referral.id,
        },
      });

      await tx.caseMessage.create({
        data: {
          referralId: referral.id,
          senderType: "SYSTEM",
          body: `${referral.institution.name} acknowledged this referral. A responsible staff member can now reply securely.`,
        },
      });

      return upd;
    });

    return NextResponse.json({
      ok: true,
      referralId: updated.id,
      status: updated.status,
      acknowledgedAt: updated.acknowledgedAt?.toISOString(),
      assignedStaffId: updated.assignedStaffId,
    });
  } catch (err) {
    console.error("POST /api/staff/referrals/[id]/acknowledge error", err);
    return NextResponse.json({ ok: false, message: "Could not acknowledge referral." }, { status: 500 });
  }
}
