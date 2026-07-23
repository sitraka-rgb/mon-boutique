import crypto from "crypto";

// Stockage temporaire des OTP en mémoire (id de challenge -> données)
type OtpEntry = {
  codeHash: string;
  expiresAt: number;
  attempts: number;
};

const store = new Map<string, OtpEntry>();

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;

function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

// Génère un OTP à 6 chiffres et un identifiant de challenge
export function createOtp(): { challengeId: string; code: string } {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const challengeId = crypto.randomBytes(24).toString("hex");
  store.set(challengeId, {
    codeHash: hashCode(code),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
  });
  return { challengeId, code };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "expired" | "invalid" | "toomany" | "notfound" };

export function verifyOtp(challengeId: string, code: string): VerifyResult {
  const entry = store.get(challengeId);
  if (!entry) return { ok: false, reason: "notfound" };

  if (Date.now() > entry.expiresAt) {
    store.delete(challengeId);
    return { ok: false, reason: "expired" };
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    store.delete(challengeId);
    return { ok: false, reason: "toomany" };
  }

  entry.attempts += 1;

  const provided = hashCode(String(code).trim());
  const a = Buffer.from(provided);
  const b = Buffer.from(entry.codeHash);
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!match) {
    store.set(challengeId, entry);
    return { ok: false, reason: "invalid" };
  }

  // Succès : usage unique
  store.delete(challengeId);
  return { ok: true };
}

// Nettoyage léger des OTP expirés
export function cleanupOtp() {
  const now = Date.now();
  for (const [k, e] of store) {
    if (now > e.expiresAt) store.delete(k);
  }
}
