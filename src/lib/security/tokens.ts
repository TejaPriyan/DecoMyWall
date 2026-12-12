import crypto from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = {
  N: 16384,
  r: 8,
  p: 1,
};

const DEFAULT_PIN_COOKIE_TTL_SECONDS = 60 * 60 * 12; // 12 hours

// Process-scoped fallback secret used only when PIN_COOKIE_SECRET and SUPABASE_SERVICE_ROLE_KEY
// are unset (for example during isolated local unit tests).
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");

function getPinCookieSigningSecret(): string {
  const configured = process.env.PIN_COOKIE_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceKey && serviceKey.length >= 16) {
    return crypto
      .createHash("sha256")
      .update(`yearwoven:pin-cookie:${serviceKey}`, "utf8")
      .digest("hex");
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

/**
 * Generates a high-entropy 192-bit URL-safe random slug (32 base64url chars).
 */
export function generateRandomSlug(): string {
  return crypto.randomBytes(24).toString("base64url");
}

/**
 * Generates a 256-bit URL-safe invite or reveal token (43 base64url chars).
 */
export function generateInviteToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Computes a deterministic SHA-256 hex digest for opaque tokens before DB lookup or storage.
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export interface HashedPin {
  hash: string;
  salt: string;
}

/**
 * Hashes a wall PIN with a unique 128-bit salt using scrypt.
 */
export function hashPin(pin: string): HashedPin {
  const normalized = pin.trim();
  if (normalized.length < 4 || normalized.length > 32) {
    throw new Error("PIN must be between 4 and 32 characters.");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(normalized, salt, SCRYPT_KEY_LENGTH, SCRYPT_OPTIONS)
    .toString("hex");
  return { hash: derived, salt };
}

/**
 * Constant-time PIN verification using scrypt + timingSafeEqual.
 */
export function verifyPin(
  candidatePin: string,
  storedHash: string | null | undefined,
  storedSalt: string | null | undefined
): boolean {
  if (!candidatePin || !storedHash || !storedSalt) {
    return false;
  }
  const normalized = candidatePin.trim();
  if (normalized.length === 0 || normalized.length > 64) {
    return false;
  }

  let expectedBuf: Buffer;
  try {
    expectedBuf = Buffer.from(storedHash, "hex");
  } catch {
    return false;
  }

  if (expectedBuf.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }

  const candidateBuf = crypto.scryptSync(
    normalized,
    storedSalt,
    SCRYPT_KEY_LENGTH,
    SCRYPT_OPTIONS
  );

  if (candidateBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(candidateBuf, expectedBuf);
}

/**
 * Derives a short non-reversible fingerprint from a stored PIN hash so changing a wall's PIN
 * immediately invalidates previously issued PIN unlock cookies without exposing pin_hash.
 */
export function getPinFingerprint(pinHash: string): string {
  return hashToken(`pin-version:${pinHash}`).slice(0, 16);
}

/**
 * Deterministic cookie name scoped strictly to a single wall slug.
 */
export function getPinCookieName(wallSlug: string): string {
  const slugTag = hashToken(`pin-cookie-name:${wallSlug}`).slice(0, 16);
  return `yw_pin_${slugTag}`;
}

export interface PinUnlockCookieDescriptor {
  name: string;
  value: string;
  options: {
    httpOnly: true;
    sameSite: "lax";
    secure: boolean;
    path: "/";
    maxAge: number;
  };
}

interface PinCookiePayload {
  slug: string;
  v: string;
  exp: number;
}

function signCookiePayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(encodedPayload, "utf8")
    .digest("base64url");
}

/**
 * Creates an HMAC-signed HttpOnly cookie descriptor authorizing access to one PIN-protected wall.
 */
export function createPinUnlockCookie(
  wallSlug: string,
  pinFingerprint: string,
  options?: { ttlSeconds?: number; nowMs?: number; secret?: string }
): PinUnlockCookieDescriptor {
  const ttlSeconds = options?.ttlSeconds ?? DEFAULT_PIN_COOKIE_TTL_SECONDS;
  const nowMs = options?.nowMs ?? Date.now();
  const secret = options?.secret ?? getPinCookieSigningSecret();

  const payload: PinCookiePayload = {
    slug: wallSlug,
    v: pinFingerprint,
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signCookiePayload(encodedPayload, secret);

  return {
    name: getPinCookieName(wallSlug),
    value: `${encodedPayload}.${signature}`,
    options: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ttlSeconds,
    },
  };
}

/**
 * Verifies an HMAC-signed PIN unlock cookie against the exact wall slug, expiry, and optional
 * PIN version fingerprint.
 */
export function verifyPinUnlockCookie(
  cookieValue: string | null | undefined,
  expectedSlug: string,
  expectedPinFingerprint?: string,
  options?: { nowMs?: number; secret?: string }
): boolean {
  if (!cookieValue || !expectedSlug) {
    return false;
  }

  const parts = cookieValue.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return false;
  }

  const secret = options?.secret ?? getPinCookieSigningSecret();
  const expectedSig = signCookiePayload(encodedPayload, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return false;
  }

  let parsed: PinCookiePayload;
  try {
    const raw = Buffer.from(encodedPayload, "base64url").toString("utf8");
    parsed = JSON.parse(raw) as PinCookiePayload;
  } catch {
    return false;
  }

  if (parsed.slug !== expectedSlug) {
    return false;
  }

  if (expectedPinFingerprint && parsed.v !== expectedPinFingerprint) {
    return false;
  }

  const nowSeconds = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  if (typeof parsed.exp !== "number" || parsed.exp <= nowSeconds) {
    return false;
  }

  return true;
}
