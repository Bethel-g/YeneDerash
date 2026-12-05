/* eslint-disable @typescript-eslint/no-var-requires */
// Custom Next.js server with Socket.IO for emergency live location updates.
// Run with: npm run dev  (development)
//           npm run start (production, after npm run build)
const { createServer } = require("http");
const crypto = require("crypto");
const next = require("next");
const { Server } = require("socket.io");
const { PrismaClient } = require("@prisma/client");

const dev = !process.argv.includes("--prod") && process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3000);
const app = next({ dev });
const handle = app.getRequestHandler();
const prisma = new PrismaClient();

const STAFF_COOKIE = "yenederash_staff_session";
const MIN_INTERVAL_MS = 1200;
const lastUpdateBySession = new Map();

function sessionSecret() {
  const secret = process.env.STAFF_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("STAFF_SESSION_SECRET must be configured.");
  }
  return secret || "dev-insecure-secret-change-me";
}

function trackingSecret() {
  const secret = process.env.TRACKING_TOKEN_SECRET || process.env.STAFF_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("TRACKING_TOKEN_SECRET or STAFF_SESSION_SECRET must be configured.");
  }
  return secret || "dev-insecure-tracking-secret-change-me";
}

function locationKey() {
  const secret = process.env.LOCATION_ENCRYPTION_KEY || process.env.STAFF_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("LOCATION_ENCRYPTION_KEY or STAFF_SESSION_SECRET must be configured.");
  }
  return crypto
    .createHash("sha256")
    .update(secret || "dev-insecure-location-secret-change-me")
    .digest();
}

function sign(value, secret) {
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}

function verifyToken(token, secret, requireVersion) {
  if (!token || typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (requireVersion && payload.v !== 1) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(header) {
  const out = {};
  String(header || "")
    .split(";")
    .forEach((part) => {
      const index = part.indexOf("=");
      if (index === -1) return;
      out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    });
  return out;
}

function encryptCoords(lat, lng) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", locationKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify({ lat, lng }), "utf8")),
    cipher.final(),
  ]);
  return [
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

function validCoord(value, min, max) {
  const num = Number(value);
  return Number.isFinite(num) && num >= min && num <= max ? num : null;
}

async function loadSocketIdentity(socket) {
  const cookies = parseCookies(socket.handshake.headers.cookie);
  const staffPayload = verifyToken(cookies[STAFF_COOKIE], sessionSecret(), false);
  if (staffPayload?.uid) {
    const staff = await prisma.staffUser.findUnique({
      where: { id: staffPayload.uid },
      include: { institution: true },
    });
    if (staff?.active && staff.institution?.active) {
      return {
        type: "staff",
        staff: {
          id: staff.id,
          name: staff.name,
          role: staff.role,
          institutionId: staff.institutionId,
          institutionName: staff.institution.name,
        },
      };
    }
  }

  const trackingToken = socket.handshake.auth?.trackingToken;
  const trackingPayload = verifyToken(trackingToken, trackingSecret(), true);
  if (trackingPayload?.sid && trackingPayload?.rid) {
    return {
      type: "survivor",
      tracking: { sessionId: trackingPayload.sid, reportId: trackingPayload.rid },
    };
  }

  return null;
}

async function canJoinTracking(identity, sessionId) {
  if (!identity) return null;
  const session = await prisma.trackingSession.findUnique({
    where: { id: sessionId },
    include: {
      response: {
        include: {
          assignments: { where: { status: "ACCEPTED" }, select: { staffId: true } },
        },
      },
    },
  });
  if (!session) return null;
  if (
    !session.survivorConsentAt ||
    session.survivorSharingStoppedAt ||
    session.responderSharingStoppedAt ||
    session.expiresAt <= new Date() ||
    !["RECEIVED", "ASSIGNED", "EN_ROUTE"].includes(session.response.status)
  ) return null;

  if (identity.type === "survivor") {
    if (identity.tracking.sessionId !== session.id) return null;
    if (identity.tracking.reportId !== session.reportId) return null;
    return session;
  }

  if (identity.type === "staff") {
    if (session.response.institutionId !== identity.staff.institutionId) return null;
    const acceptedStaffId = session.response.assignments[0]?.staffId || null;
    if (acceptedStaffId !== identity.staff.id) return null;
    return session;
  }

  return null;
}

async function handleLocationUpdate(socket, payload) {
  const identity = socket.data.identity;
  const sessionId = String(payload?.sessionId || "");
  const session = await canJoinTracking(identity, sessionId);
  if (!session) throw new Error("unauthorized_tracking_session");
  if (!session.survivorConsentAt || session.survivorSharingStoppedAt) throw new Error("tracking_not_active");
  if (session.expiresAt <= new Date()) throw new Error("tracking_expired");

  const party = String(payload?.party || "").toUpperCase();
  if (party !== "SURVIVOR" && party !== "RESPONDER") throw new Error("invalid_party");
  if (identity.type === "survivor" && party !== "SURVIVOR") throw new Error("forbidden_party");
  if (identity.type === "staff" && party !== "RESPONDER") throw new Error("forbidden_party");

  const lat = validCoord(payload?.lat, -90, 90);
  const lng = validCoord(payload?.lng, -180, 180);
  if (lat === null || lng === null) throw new Error("invalid_coordinates");

  const now = Date.now();
  const previous = lastUpdateBySession.get(session.id) || 0;
  if (now - previous < MIN_INTERVAL_MS) return;
  lastUpdateBySession.set(session.id, now);

  const capturedAt = payload?.capturedAt && !Number.isNaN(new Date(payload.capturedAt).getTime())
    ? new Date(payload.capturedAt)
    : new Date();
  const accuracy = validCoord(payload?.accuracy, 0, 100000);
  const heading = validCoord(payload?.heading, 0, 360);
  const speed = validCoord(payload?.speed, 0, 1000);
  const receivedAt = new Date();
  const encryptedPayload = encryptCoords(lat, lng);

  const result = await prisma.$transaction(async (tx) => {
    await tx.trackingLocation.upsert({
      where: { sessionId_party: { sessionId: session.id, party } },
      create: {
        sessionId: session.id,
        party,
        encryptedPayload,
        accuracy,
        heading,
        speed,
        capturedAt,
        receivedAt,
      },
      update: { encryptedPayload, accuracy, heading, speed, capturedAt, receivedAt },
    });
    if (party === "SURVIVOR") {
      await tx.trackingSession.update({
        where: { id: session.id },
        data: { lastSurvivorAt: receivedAt },
      });
    } else {
      await tx.trackingSession.update({
        where: { id: session.id },
        data: {
          lastResponderAt: receivedAt,
          responderSharingStartedAt: session.responderSharingStartedAt || receivedAt,
        },
      });
    }
  });

  const event = {
    sessionId: session.id,
    party,
    lat,
    lng,
    accuracy,
    heading,
    speed,
    capturedAt: capturedAt.toISOString(),
    receivedAt: receivedAt.toISOString(),
  };
  socket.to(`tracking:${session.id}`).emit("location:updated", event);
  return result;
}

app.prepare().then(async () => {
  const httpServer = createServer((req, res) => handle(req, res));
  const io = new Server(httpServer, {
    path: "/api/socket",
    cors: { origin: false },
    serveClient: false,
  });

  globalThis.__emergencyIO = io;

  io.use(async (socket, next) => {
    try {
      const identity = await loadSocketIdentity(socket);
      if (!identity) return next(new Error("unauthorized"));
      socket.data.identity = identity;
      return next();
    } catch (err) {
      console.error("socket auth error", err);
      return next(new Error("unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    const identity = socket.data.identity;
    if (identity.type === "staff") {
      socket.join(`institution:${identity.staff.institutionId}`);
    }

    socket.on("tracking:join", async (payload, callback) => {
      try {
        const sessionId = String(payload?.sessionId || "");
        const session = await canJoinTracking(identity, sessionId);
        if (!session) {
          if (typeof callback === "function") callback({ ok: false, message: "Not authorized for this tracking session." });
          return;
        }
        socket.join(`tracking:${session.id}`);
        if (typeof callback === "function") callback({ ok: true, sessionId: session.id });
      } catch (err) {
        console.error("tracking:join error", err);
        if (typeof callback === "function") callback({ ok: false, message: "Could not join tracking." });
      }
    });

    socket.on("location:update", async (payload, callback) => {
      try {
        await handleLocationUpdate(socket, payload);
        if (typeof callback === "function") callback({ ok: true });
      } catch (err) {
        if (typeof callback === "function") callback({ ok: false, message: err.message || "Could not update location." });
      }
    });
  });

  httpServer.listen(port, () => {
    console.log(`የኔ ደራሽ ready on http://localhost:${port} (${dev ? "development" : "production"})`);
  });
});

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
