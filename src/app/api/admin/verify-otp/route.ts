import { NextResponse } from "next/server";
import { makeSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { verifyOtp } from "@/lib/otp";
import { checkRateLimit, registerFailure } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const key = `otp:${ip}`;

  const rate = checkRateLimit(key);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const challengeId = String(body?.challengeId ?? "");
  const code = String(body?.code ?? "");

  if (!challengeId || !/^\d{6}$/.test(code)) {
    registerFailure(key);
    return NextResponse.json(
      { error: "Code invalide (6 chiffres attendus)." },
      { status: 400 }
    );
  }

  const result = verifyOtp(challengeId, code);
  if (!result.ok) {
    registerFailure(key);
    const messages: Record<string, string> = {
      expired: "Le code a expiré. Recommencez la connexion.",
      invalid: "Code incorrect.",
      toomany: "Trop d'essais. Recommencez la connexion.",
      notfound: "Session expirée. Recommencez la connexion.",
    };
    return NextResponse.json(
      { error: messages[result.reason] || "Vérification échouée." },
      { status: 401 }
    );
  }

  // OTP valide -> on crée la session admin
  const token = makeSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return res;
}
