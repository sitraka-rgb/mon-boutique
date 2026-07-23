import { NextResponse } from "next/server";
import { validateLogin, getAdminCredentials } from "@/lib/auth";
import {
  checkRateLimit,
  registerFailure,
  resetRateLimit,
} from "@/lib/rate-limit";
import { createOtp } from "@/lib/otp";
import { sendOtpEmail, isEmailConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

// Masque une adresse e-mail : e***@gmail.com
function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  const shown = user.slice(0, 1);
  return `${shown}${"*".repeat(Math.max(2, user.length - 1))}@${domain}`;
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const key = `login:${ip}`;

  // Protection anti brute-force
  const rate = checkRateLimit(key);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Trop de tentatives. Réessayez dans ${Math.ceil(
          rate.retryAfterSec / 60
        )} minute(s).`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "");
  const password = String(body?.password ?? "");

  // 1re étape : vérifier e-mail + mot de passe
  if (!validateLogin(email, password)) {
    registerFailure(key);
    const creds = getAdminCredentials();
    const emailOk = email.trim().toLowerCase() === creds.email.toLowerCase();
    return NextResponse.json(
      { error: emailOk ? "Mot de passe incorrect." : "E-mail incorrect." },
      { status: 401 }
    );
  }

  // Identifiants OK -> on réinitialise le compteur
  resetRateLimit(key);

  // 2e étape : générer un OTP et l'envoyer par e-mail à l'admin
  const creds = getAdminCredentials();
  const { challengeId, code } = createOtp();
  const { delivered, error } = await sendOtpEmail(creds.email, code);

  // Si l'e-mail n'a pas pu être envoyé, on prévient clairement l'admin.
  if (!delivered) {
    return NextResponse.json(
      {
        error:
          (error || "Impossible d'envoyer le code par e-mail.") +
          " Vérifiez votre configuration e-mail.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    otpRequired: true,
    challengeId,
    maskedEmail: maskEmail(creds.email),
    delivered: true,
    emailConfigured: isEmailConfigured(),
  });
}
