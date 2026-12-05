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

    const referral = await prisma.referral.findUnique({ where: { id: params.id } });
    if (!referral || referral.institutionId !== session.user.institutionId) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    if (referral.status === "ACKNOWLEDGED") {
      return NextResponse.json({ ok: true, already: true, referralId: referral.id });
    }

    const updated = await prisma.referral.update({
      where: { id: referral.id },
      data: {
        status: "ACKNOWLEDGED",
        acknowledgedAt: new Date(),
        acknowledgedById: session.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        reportId: referral.reportId,
        actorType: "STAFF",
        actorId: session.user.id,
        action: "REFERRAL_ACKNOWLEDGED",
        details: `institution=${session.user.institutionId};referral=${referral.id}`,
      },
    });

    return NextResponse.json({
      ok: true,
      referralId: updated.id,
      status: updated.status,
      acknowledgedAt: updated.acknowledgedAt?.toISOString(),
    });
  } catch (err) {
    console.error("POST /api/staff/referrals/[id]/acknowledge error", err);
    return NextResponse.json({ ok: false, message: "Could not acknowledge referral." }, { status: 500 });
  }
}
