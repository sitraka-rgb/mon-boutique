// Envoi d'e-mail via Resend. Le code OTP n'est JAMAIS écrit dans les logs
// (sécurité). En cas d'échec, on renvoie simplement delivered=false.

function clean(v: string | undefined): string {
  return (v ?? "").trim().replace(/^["']|["']$/g, "");
}

// Repli intégré si la variable d'environnement est absente/réinitialisée.
const FALLBACK_RESEND_KEY = "re_Nxm5sQii_H9DjgJKP3WujGn2MYzdMR56y";
const FALLBACK_FROM = "onboarding@resend.dev";

function getApiKey(): string {
  return clean(process.env.RESEND_API_KEY) || FALLBACK_RESEND_KEY;
}

export function isEmailConfigured(): boolean {
  return getApiKey().length > 0;
}

export async function sendOtpEmail(
  to: string,
  code: string
): Promise<{ delivered: boolean; error?: string }> {
  const apiKey = getApiKey();
  const from = clean(process.env.OTP_FROM_EMAIL) || FALLBACK_FROM;

  if (!apiKey) {
    // Aucun service e-mail configuré : on n'expose PAS le code.
    return {
      delivered: false,
      error: "Service e-mail non configuré (RESEND_API_KEY manquante).",
    };
  }

  const subject = "Votre code de connexion — Boutique LS";
  const text = `Votre code de vérification est : ${code}\n\nCe code expire dans 5 minutes.\nSi vous n'êtes pas à l'origine de cette connexion, ignorez ce message.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
      <h2 style="color:#059669">Boutique LS — Espace admin</h2>
      <p>Votre code de vérification est :</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#0f172a">${code}</p>
      <p style="color:#64748b">Ce code expire dans 5 minutes.</p>
      <p style="color:#94a3b8;font-size:12px">Si vous n'êtes pas à l'origine de cette connexion, ignorez ce message.</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text, html }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      // On journalise l'erreur technique (SANS le code) pour le diagnostic.
      console.error("[OTP] Échec envoi e-mail:", res.status, detail);
      return {
        delivered: false,
        error: `Échec de l'envoi de l'e-mail (code ${res.status}).`,
      };
    }
    return { delivered: true };
  } catch (e) {
    console.error("[OTP] Erreur réseau e-mail:", e);
    return {
      delivered: false,
      error: "Erreur réseau lors de l'envoi de l'e-mail.",
    };
  }
}
