import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySurvivorAccess } from "@/lib/access-guard";
import { MAX_EVIDENCE_FILES, saveEvidenceFile, validateEvidenceFile } from "@/lib/evidence-storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const access = await verifySurvivorAccess(
      String(form.get("reference") || ""),
      String(form.get("code") || ""),
    );
    if (!access.ok) {
      const status = access.reason === "rate_limited" ? 429 : 404;
      const message = access.reason === "rate_limited"
        ? "Too many attempts. Please wait and try again."
        : "Not found.";
      return NextResponse.json({ ok: false, message }, { status });
    }

    const files = form.getAll("files").filter((item): item is File => item instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ ok: true, count: 0 });
    }
    if (files.length > MAX_EVIDENCE_FILES) {
      return NextResponse.json({ ok: false, message: "Too many files." }, { status: 400 });
    }

    const existingCount = await prisma.reportEvidence.count({ where: { reportId: access.report.id } });
    if (existingCount + files.length > MAX_EVIDENCE_FILES) {
      return NextResponse.json({ ok: false, message: "Too many files." }, { status: 400 });
    }

    // Validate everything first so a rejected file does not leave partial uploads behind.
    for (const file of files) validateEvidenceFile(file);

    const saved = [];
    for (const file of files) {
      saved.push(await saveEvidenceFile(access.report.id, file));
    }

    await prisma.reportEvidence.createMany({
      data: saved.map((item) => ({
        reportId: access.report.id,
        originalName: item.originalName,
        mimeType: item.mimeType,
        size: item.size,
        storageKey: item.storageKey,
      })),
    });

    await prisma.auditLog.create({
      data: {
        reportId: access.report.id,
        actorType: "SURVIVOR",
        action: "EVIDENCE_UPLOADED",
        details: `files=${saved.length}`,
      },
    });

    return NextResponse.json({ ok: true, count: saved.length }, { status: 201 });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "file_too_large") {
      return NextResponse.json({ ok: false, message: "One or more files are too large." }, { status: 400 });
    }
    if (code === "unsupported_file") {
      return NextResponse.json({ ok: false, message: "One or more file types are not allowed." }, { status: 400 });
    }
    if (code === "empty_file") {
      return NextResponse.json({ ok: false, message: "One or more files are empty." }, { status: 400 });
    }
    console.error("POST /api/reports/evidence error", err);
    return NextResponse.json({ ok: false, message: "Could not upload evidence." }, { status: 500 });
  }
}
