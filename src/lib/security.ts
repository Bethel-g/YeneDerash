import crypto from "node:crypto";

const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomReference(): string {
  // Unpredictable reference (fixes blueprint gap: not sequential). Example shape: SH-7K4Q-92MX
  const bytes = crypto.randomBytes(8);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) part1 += REF_CHARS[bytes[i] % REF_CHARS.length];
  for (let i = 4; i < 8; i++) part2 += REF_CHARS[bytes[i] % REF_CHARS.length];
  return `SH-${part1}-${part2}`;
}

export function randomVerificationCode(): string {
  const bytes = crypto.randomBytes(8);
  let out = "";
  for (let i = 0; i < 8; i++) out += REF_CHARS[bytes[i] % REF_CHARS.length];
  return out;
}

export function hashVerificationCode(code: string): string {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export function verifyCode(code: string, hash: string): boolean {
  const input = hashVerificationCode(code);
  const a = Buffer.from(input);
  const b = Buffer.from(hash);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
