import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStaffSession } from "@/lib/staff-auth";
import { readEvidenceFile } from "@/lib/evidence-storage";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const evidence = await prisma.reportEvidence.findUnique({
      where: { id: params.id },
      include: {
        report: {
          select: {
            referrals: { select: { institutionId: true } },
          },
        },
      },
    });

    const allowed = evidence?.report.referrals.some(
      (referral) => referral.institutionId === session.user.institutionId,
    );
    if (!evidence || !allowed) {
      return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    }

    const file = await readEvidenceFile(evidence.storageKey);
    const safeName = evidence.originalName.replace(/[\r\n"]/g, "_");

    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": evidence.mimeType,
        "Content-Length": String(evidence.size),
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/staff/evidence error", err);
    return NextResponse.json({ ok: false, message: "Could not load evidence." }, { status: 500 });
  }
}
