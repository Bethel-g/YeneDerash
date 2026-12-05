import crypto from "node:crypto";

export type TrackingTokenPayload = {
  sid: string;
  rid: string;
  exp: number;
  v: 1;
};

function getSecret(): string {
  const secret = process.env.TRACKING_TOKEN_SECRET || process.env.STAFF_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("TRACKING_TOKEN_SECRET or STAFF_SESSION_SECRET must be configured.");
  }
  return secret || "dev-insecure-tracking-secret-change-me";
}

function sign(value: string): string {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");
}

/**
 * Short-lived token that lets a consenting survivor authenticate real-time
 * updates without putting the reference/private code or coordinates in a URL.
 */
export function createTrackingToken(
  sessionId: string,
  reportId: string,
  expiresAt?: Date,
): string {
  const payload: TrackingTokenPayload = {
    sid: sessionId,
    rid: reportId,
    exp: expiresAt
      ? Math.floor(expiresAt.getTime() / 1000)
      : Math.floor(Date.now() / 1000) + 60 * 60,
    v: 1,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readTrackingToken(token: string | null | undefined): TrackingTokenPayload | null {
  if (!token) return null;
  const [body, sig] = String(token).split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TrackingTokenPayload;
    if (!payload.sid || !payload.rid || payload.v !== 1) return null;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
