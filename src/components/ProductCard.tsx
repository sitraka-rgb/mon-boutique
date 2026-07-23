"use client";

import { useState } from "react";
import { useCart } from "./CartProvider";
import { formatAr } from "@/lib/format";
import type { Product } from "@/db/schema";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const outOfStock = product.stock <= 0;
  const options = product.options ?? [];

  function choose(name: string, value: string) {
    setSelections((s) => ({ ...s, [name]: value }));
    setError("");
  }

  function handleAdd() {
    // Vérifie que toutes les options requises sont choisies
    for (const opt of options) {
      if (!selections[opt.name]) {
        setError(`Veuillez choisir : ${opt.name}`);
        return;
      }
    }
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      selections: options.length ? selections : undefined,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="relative aspect-square w-full overflow-hidden bg-slate-100">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl">
            📦
          </div>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-xs font-medium text-slate-600">
          {product.category}
        </span>
        {outOfStock && (
          <span className="absolute right-2 top-2 rounded-full bg-red-500 px-2 py-1 text-xs font-semibold text-white">
            Rupture
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold text-slate-900">{product.name}</h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">
            {product.description}
          </p>
        )}

        {/* Options : couleur, taille, ... */}
        {options.length > 0 && (
          <div className="mt-3 space-y-2">
            {options.map((opt) => (
              <div key={opt.name}>
                <p className="mb-1 text-xs font-medium text-slate-600">
                  {opt.name}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {opt.values.map((v) => {
                    const active = selections[opt.name] === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => choose(opt.name, v)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white text-slate-600 hover:border-emerald-400"
                        }`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between">
          <span className="text-lg font-bold text-emerald-600">
            {formatAr(product.price)}
          </span>
          {product.stock > 0 && (
            <span className="text-xs text-slate-400">
              {product.stock} en stock
            </span>
          )}
        </div>

        {error && (
          <p className="mt-2 text-xs font-medium text-red-500">{error}</p>
        )}

        <button
          onClick={handleAdd}
          disabled={outOfStock}
          className="mt-3 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {outOfStock
            ? "Indisponible"
            : added
              ? "✓ Ajouté !"
              : "Ajouter au panier"}
        </button>
      </div>
    </div>
  );
}
