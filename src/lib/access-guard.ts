import { prisma } from "./prisma";
import { verifyCode } from "./security";

const MAX_FAILED_ATTEMPTS = 10;
const WINDOW_MINUTES = 15;

export async function verifySurvivorAccess(referenceRaw: string, codeRaw: string) {
  const reference = String(referenceRaw || "").trim().toUpperCase();
  const code = String(codeRaw || "").trim().toUpperCase();
  if (!reference || !code) return { ok: false as const, reason: "missing" as const };

  const report = await prisma.report.findUnique({
    where: { reference },
    include: { referrals: { include: { institution: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!report) return { ok: false as const, reason: "not_found" as const };

  if (report.accessCodeRevokedAt) return { ok: false as const, reason: "revoked" as const };
  if (report.accessCodeExpiresAt && report.accessCodeExpiresAt < new Date()) {
    return { ok: false as const, reason: "expired" as const };
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() - WINDOW_MINUTES * 60 * 1000);
  const recentFailures = report.lastFailedAccessAt && report.lastFailedAccessAt > windowStart ? report.failedAccessAttempts : 0;
  if (recentFailures >= MAX_FAILED_ATTEMPTS) {
    return { ok: false as const, reason: "rate_limited" as const };
  }

  const valid = verifyCode(code, report.verificationCodeHash);
  if (!valid) {
    await prisma.report.update({
      where: { id: report.id },
      data: {
        failedAccessAttempts: recentFailures + 1,
        lastFailedAccessAt: now,
      },
    });
    return { ok: false as const, reason: "not_found" as const };
  }

  if (report.failedAccessAttempts !== 0 || report.lastFailedAccessAt) {
    await prisma.report.update({
      where: { id: report.id },
      data: { failedAccessAttempts: 0, lastFailedAccessAt: null },
    });
  }

  return { ok: true as const, report };
}
