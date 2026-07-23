"use client";

import { useState } from "react";

type Step = "credentials" | "otp";

export default function AdminLoginPage() {
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitCredentials(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Connexion échouée.");
        setLoading(false);
        return;
      }
      // Passe à l'étape OTP
      setChallengeId(data.challengeId);
      setMaskedEmail(data.maskedEmail || "");
      setStep("otp");
      setInfo(
        `Un code de vérification a été envoyé à ${data.maskedEmail}. Pensez à vérifier vos spams.`
      );
      setLoading(false);
    } catch {
      setError("Erreur réseau. Réessayez.");
      setLoading(false);
    }
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Vérification échouée.");
        setLoading(false);
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Erreur réseau. Réessayez.");
      setLoading(false);
    }
  }

  function backToCredentials() {
    setStep("credentials");
    setCode("");
    setError("");
    setInfo("");
    setChallengeId("");
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <p className="text-4xl">{step === "otp" ? "📩" : "🔐"}</p>
          <h1 className="mt-3 text-2xl font-bold">Espace Administrateur</h1>
          <p className="mt-1 text-sm text-slate-500">
            {step === "credentials"
              ? "Connectez-vous pour gérer les produits et les commandes."
              : "Saisissez le code de vérification (2e étape de sécurité)."}
          </p>
        </div>

        {step === "credentials" ? (
          <form onSubmit={submitCredentials} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                E-mail
              </span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                placeholder="admin@mail.com"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                Mot de passe
              </span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                placeholder="••••••••"
              />
            </label>
            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300"
            >
              {loading ? "Vérification…" : "Continuer"}
            </button>
          </form>
        ) : (
          <form onSubmit={submitOtp} className="space-y-4">
            {info && (
              <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                {info}
              </p>
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                Code de vérification (6 chiffres)
              </span>
              <input
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-2xl font-bold tracking-[0.4em] outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                placeholder="______"
              />
            </label>
            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300"
            >
              {loading ? "Vérification…" : "Se connecter"}
            </button>
            <button
              type="button"
              onClick={backToCredentials}
              className="w-full text-center text-sm text-slate-500 hover:underline"
            >
              ← Recommencer
            </button>
          </form>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-slate-400">
        Accès protégé par vérification en deux étapes (2FA).
      </p>
    </div>
  );
}
