import { cookies } from "next/headers";
import crypto from "crypto";

const COOKIE_NAME = "mada_admin_session";
// Durée de vie de la session : 8 heures (plus court = plus sûr)
const SESSION_MAX_AGE = 60 * 60 * 8;

// Enlève d'éventuels guillemets autour d'une valeur d'environnement
function clean(value: string | undefined): string {
  if (!value) return "";
  return value.trim().replace(/^["']|["']$/g, "");
}

// Repli intégré : un secret fort utilisé si la variable d'env est absente,
// pour éviter que les sessions cassent si le .env est réinitialisé.
const FALLBACK_SECRET =
  "37caa17dc5874f59a63fd355e285343d79114ca240141071826306db17fd976cbbe77917d5716174116a1f78a9990fc0";

function getSecret() {
  return clean(process.env.ADMIN_SESSION_SECRET) || FALLBACK_SECRET;
}

export function getAdminCredentials() {
  return {
    email:
      clean(process.env.ADMIN_EMAIL) || "sitrakiniaina.rinah.safidy@gmail.com",
    password: clean(process.env.ADMIN_PASSWORD) || "@Safidy15",
  };
}

function sign(value: string) {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("hex");
}

// Comparaison à temps constant pour éviter les "timing attacks"
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Compare quand même contre soi-même pour garder un temps constant
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

// Le jeton contient une date d'expiration signée : admin:<expiration>.<signature>
export function makeSessionToken() {
  const expires = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `admin:${expires}`;
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const idx = token.lastIndexOf(".");
  if (idx === -1) return false;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  if (!payload.startsWith("admin:")) return false;
  // Vérifie la signature (à temps constant)
  if (!safeEqual(sign(payload), sig)) return false;
  // Vérifie l'expiration
  const expires = Number(payload.slice("admin:".length));
  if (!Number.isFinite(expires) || Date.now() > expires) return false;
  return true;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;

export function verifySessionToken(token: string | undefined | null): boolean {
  return verifyToken(token);
}

export function validateLogin(email: string, password: string): boolean {
  const creds = getAdminCredentials();
  const emailOk = safeEqual(
    email.trim().toLowerCase(),
    creds.email.toLowerCase()
  );
  const passOk = safeEqual(password, creds.password);
  return emailOk && passOk;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export async function createSession() {
  const token = makeSessionToken();
  const store = await cookies();
  store.set(COOKIE_NAME, token, cookieOptions());
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifyToken(token);
}

// Renvoie une réponse 401 si l'utilisateur n'est pas admin, sinon null.
export async function requireAdmin(): Promise<Response | null> {
  if (await isAuthenticated()) return null;
  return Response.json({ error: "Non autorisé" }, { status: 401 });
}

// Protection CSRF : vérifie que la requête vient bien de notre propre site.
// (Les requêtes provenant d'un autre domaine sont rejetées.)
export function verifyOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  // Certaines requêtes légitimes (curl, apps) n'ont pas d'Origin :
  // on l'accepte seulement s'il n'y en a pas du tout.
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}
