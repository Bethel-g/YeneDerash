import crypto from "node:crypto";

/**
 * Application-level encryption for live location coordinates.
 *
 * The database (including managed PostgreSQL) should also have storage
 * encryption enabled. This adds a second layer so a database dump alone does
 * not reveal precise GBV survivor coordinates.
 *
 * Set LOCATION_ENCRYPTION_KEY in production. In development we derive a key
 * from the existing session secret so the prototype works without extra setup.
 */
function getKey(): Buffer {
  const secret = process.env.LOCATION_ENCRYPTION_KEY || process.env.STAFF_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("LOCATION_ENCRYPTION_KEY or STAFF_SESSION_SECRET must be configured.");
  }
  return crypto
    .createHash("sha256")
    .update(secret || "dev-insecure-location-secret-change-me")
    .digest();
}

export type Coordinates = { lat: number; lng: number };

export function isValidCoordinates(value: unknown): value is Coordinates {
  if (!value || typeof value !== "object") return false;
  const lat = (value as Coordinates).lat;
  const lng = (value as Coordinates).lng;
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function encryptCoords(coords: Coordinates): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const plaintext = Buffer.from(JSON.stringify({ lat: coords.lat, lng: coords.lng }), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptCoords(payload: string | null | undefined): Coordinates | null {
  if (!payload) return null;
  try {
    const [ivPart, tagPart, dataPart] = String(payload).split(".");
    if (!ivPart || !tagPart || !dataPart) return null;
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getKey(),
      Buffer.from(ivPart, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(dataPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    const parsed = JSON.parse(plaintext) as Coordinates;
    return isValidCoordinates(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
