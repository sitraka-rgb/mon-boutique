"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { formatAr } from "@/lib/format";
import { MADAGASCAR, REGIONS, formatRegion } from "@/lib/madagascar";

export default function CartPage() {
  const { lines, setQuantity, removeItem, total, clear } = useCart();

  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    region: "",
    city: "",
    address: "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ id: number } | null>(null);

  const cities = useMemo(
    () => (form.region ? MADAGASCAR[form.region] ?? [] : []),
    [form.region]
  );

  function update(field: keyof typeof form, value: string) {
    setForm((f) => ({
      ...f,
      [field]: value,
      ...(field === "region" ? { city: "" } : {}),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (lines.length === 0) {
      setError("Votre panier est vide.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          region: formatRegion(form.region),
          items: lines.map((l) => ({
            id: l.id,
            quantity: l.quantity,
            selections: l.selections,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Une erreur est survenue.");
      } else {
        setSuccess({ id: data.id });
        clear();
      }
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-white p-8 text-center">
        <p className="text-5xl">✅</p>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Commande envoyée !
        </h1>
        <p className="mt-2 text-slate-600">
          Votre commande <strong>#{success.id}</strong> a bien été enregistrée.
          Nous vous contacterons bientôt au numéro fourni pour confirmer la
          livraison.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700"
        >
          Continuer les achats
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Mon panier</h1>

      {lines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-4xl">🛒</p>
          <p className="mt-3 font-semibold text-slate-700">
            Votre panier est vide
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700"
          >
            Voir les produits
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Items */}
          <div className="lg:col-span-3">
            <div className="space-y-3">
              {lines.map((l) => (
                <div
                  key={l.key}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {l.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={l.imageUrl}
                        alt={l.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-2xl">
                        📦
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{l.name}</p>
                    {l.selections &&
                      Object.keys(l.selections).length > 0 && (
                        <p className="truncate text-xs text-slate-500">
                          {Object.entries(l.selections)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" · ")}
                        </p>
                      )}
                    <p className="text-sm text-emerald-600">
                      {formatAr(l.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setQuantity(l.key, l.quantity - 1)}
                      className="h-8 w-8 rounded-lg border border-slate-200 text-lg leading-none hover:bg-slate-100"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-medium">
                      {l.quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(l.key, l.quantity + 1)}
                      className="h-8 w-8 rounded-lg border border-slate-200 text-lg leading-none hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(l.key)}
                    className="ml-2 text-sm text-red-500 hover:underline"
                  >
                    Retirer
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-100 p-4">
              <span className="font-semibold">Total</span>
              <span className="text-xl font-bold text-emerald-600">
                {formatAr(total)}
              </span>
            </div>
          </div>

          {/* Checkout form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h2 className="text-lg font-bold">Informations de livraison</h2>

            <Field label="Nom complet *">
              <input
                required
                value={form.customerName}
                onChange={(e) => update("customerName", e.target.value)}
                className={inputCls}
                placeholder="Ex : Rakoto Jean"
              />
            </Field>

            <Field label="Téléphone / Contact *">
              <input
                required
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                className={inputCls}
                placeholder="Ex : 034 12 345 67"
              />
            </Field>

            <Field label="E-mail (facultatif)">
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className={inputCls}
                placeholder="exemple@mail.com"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Région *">
                <select
                  required
                  value={form.region}
                  onChange={(e) => update("region", e.target.value)}
                  className={inputCls}
                >
                  <option value="">Choisir…</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {formatRegion(r)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ville / District *">
                <select
                  required
                  value={form.city}
                  onChange={(e) => update("city", e.target.value)}
                  className={inputCls}
                  disabled={!form.region}
                >
                  <option value="">Choisir…</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Adresse détaillée *">
              <textarea
                required
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                className={inputCls}
                rows={2}
                placeholder="Quartier, rue, point de repère…"
              />
            </Field>

            <Field label="Note (facultatif)">
              <textarea
                value={form.note}
                onChange={(e) => update("note", e.target.value)}
                className={inputCls}
                rows={2}
                placeholder="Instructions particulières…"
              />
            </Field>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300"
            >
              {submitting
                ? "Envoi…"
                : `Commander — ${formatAr(total)}`}
            </button>
            <p className="text-center text-xs text-slate-400">
              Paiement à la livraison. Aucun compte requis.
            </p>
          </form>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}
