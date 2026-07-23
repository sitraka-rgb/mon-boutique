"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatAr } from "@/lib/format";
import type { Product, Order } from "@/db/schema";

type Tab = "orders" | "products" | "add";

const STATUSES = ["En attente", "Confirmée", "Livrée", "Annulée"];

const statusColor: Record<string, string> = {
  "En attente": "bg-amber-100 text-amber-700",
  Confirmée: "bg-blue-100 text-blue-700",
  Livrée: "bg-emerald-100 text-emerald-700",
  Annulée: "bg-red-100 text-red-700",
};

export function AdminDashboard({
  initialProducts,
  initialOrders,
  productImages,
}: {
  initialProducts: Product[];
  initialOrders: Order[];
  productImages: Record<number, string>;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("orders");
  const [productsList, setProductsList] = useState<Product[]>(initialProducts);
  const [ordersList, setOrdersList] = useState<Order[]>(initialOrders);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  // ---- Product add form ----
  const [pForm, setPForm] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    category: "",
    imageUrl: "",
  });
  const [pError, setPError] = useState("");
  const [pLoading, setPLoading] = useState(false);
  const [pSuccess, setPSuccess] = useState("");
  const [uploading, setUploading] = useState(false);
  // Options du produit : ex { name: "Couleur", values: "Rouge, Bleu, Noir" }
  const [pOptions, setPOptions] = useState<
    { name: string; values: string }[]
  >([]);

  function addOptionRow() {
    setPOptions((o) => [...o, { name: "", values: "" }]);
  }
  function updateOptionRow(
    idx: number,
    field: "name" | "values",
    value: string
  ) {
    setPOptions((o) =>
      o.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  }
  function removeOptionRow(idx: number) {
    setPOptions((o) => o.filter((_, i) => i !== idx));
  }

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setPError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPError(data.error || "Échec du téléversement de l'image.");
      } else {
        setPForm((f) => ({ ...f, imageUrl: data.url }));
      }
    } catch {
      setPError("Erreur réseau lors du téléversement.");
    } finally {
      setUploading(false);
    }
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    setPError("");
    setPSuccess("");
    setPLoading(true);
    try {
      const options = pOptions
        .map((o) => ({
          name: o.name.trim(),
          values: o.values
            .split(",")
            .map((v) => v.trim())
            .filter((v) => v.length > 0),
        }))
        .filter((o) => o.name.length > 0 && o.values.length > 0);

      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pForm, options }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPError(data.error || "Erreur lors de l'ajout.");
      } else {
        setProductsList((prev) => [data, ...prev]);
        setPForm({
          name: "",
          description: "",
          price: "",
          stock: "",
          category: "",
          imageUrl: "",
        });
        setPOptions([]);
        setPSuccess("Produit ajouté avec succès ✓");
        setTab("products");
        router.refresh();
      }
    } catch {
      setPError("Erreur réseau.");
    } finally {
      setPLoading(false);
    }
  }

  async function deleteProduct(id: number) {
    if (!confirm("Supprimer ce produit ?")) return;
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProductsList((prev) => prev.filter((p) => p.id !== id));
    }
  }

  async function updateOrderStatus(id: number, status: string) {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrdersList((prev) => prev.map((o) => (o.id === id ? updated : o)));
    }
  }

  async function deleteOrder(id: number) {
    if (!confirm("Supprimer cette commande ?")) return;
    const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
    if (res.ok) {
      setOrdersList((prev) => prev.filter((o) => o.id !== id));
    }
  }

  const pendingCount = ordersList.filter(
    (o) => o.status === "En attente"
  ).length;
  const revenue = ordersList
    .filter((o) => o.status === "Livrée")
    .reduce((s, o) => s + o.total, 0);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tableau de bord Admin</h1>
          <p className="text-sm text-slate-500">
            Gérez vos produits et suivez les commandes.
          </p>
        </div>
        <button
          onClick={logout}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100"
        >
          Déconnexion
        </button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Commandes" value={String(ordersList.length)} />
        <StatCard label="En attente" value={String(pendingCount)} />
        <StatCard label="Produits" value={String(productsList.length)} />
        <StatCard label="Revenu livré" value={formatAr(revenue)} />
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 rounded-xl bg-slate-200 p-1">
        <TabBtn active={tab === "orders"} onClick={() => setTab("orders")}>
          Commandes ({ordersList.length})
        </TabBtn>
        <TabBtn active={tab === "products"} onClick={() => setTab("products")}>
          Produits ({productsList.length})
        </TabBtn>
        <TabBtn active={tab === "add"} onClick={() => setTab("add")}>
          + Ajouter produit
        </TabBtn>
      </div>

      {/* Orders */}
      {tab === "orders" && (
        <div className="space-y-3">
          {ordersList.length === 0 ? (
            <Empty text="Aucune commande pour le moment." />
          ) : (
            ordersList.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">Commande #{o.id}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          statusColor[o.status] || "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {new Date(o.createdAt).toLocaleString("fr-FR")}
                    </p>
                  </div>
                  <span className="text-lg font-bold text-emerald-600">
                    {formatAr(o.total)}
                  </span>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3 text-sm">
                    <p className="font-semibold text-slate-700">
                      👤 Client & contact
                    </p>
                    <p className="mt-1">{o.customerName}</p>
                    <p>
                      📞{" "}
                      <a
                        href={`tel:${o.phone}`}
                        className="text-emerald-600 hover:underline"
                      >
                        {o.phone}
                      </a>
                    </p>
                    {o.email && <p>✉️ {o.email}</p>}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-sm">
                    <p className="font-semibold text-slate-700">
                      📍 Adresse de livraison
                    </p>
                    <p className="mt-1">{o.address}</p>
                    <p>
                      {o.city}, {o.region}
                    </p>
                    {o.note && (
                      <p className="mt-1 text-slate-500">Note : {o.note}</p>
                    )}
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-slate-100 p-3 text-sm">
                  <p className="mb-1 font-semibold text-slate-700">
                    🛒 Produits commandés
                  </p>
                  <ul className="space-y-2">
                    {o.items.map((it, idx) => {
                      // Priorité : vraie photo actuelle du produit (DB),
                      // sinon la photo enregistrée dans la commande.
                      const img =
                        productImages[it.productId] || it.imageUrl || "";
                      return (
                      <li
                        key={idx}
                        className="flex items-center gap-3 text-slate-600"
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img}
                              alt={it.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-lg">
                              📦
                            </div>
                          )}
                        </div>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">
                            {it.name} × {it.quantity}
                          </span>
                          {it.selections &&
                            Object.keys(it.selections).length > 0 && (
                              <span className="block truncate text-xs text-slate-400">
                                {Object.entries(it.selections)
                                  .map(([k, v]) => `${k}: ${v}`)
                                  .join(" · ")}
                              </span>
                            )}
                        </span>
                        <span className="font-medium">
                          {formatAr(it.price * it.quantity)}
                        </span>
                      </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-slate-500">Statut :</span>
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateOrderStatus(o.id, s)}
                      className={`rounded-lg px-3 py-1 text-xs font-medium ${
                        o.status === s
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-300 bg-white hover:bg-slate-100"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  <button
                    onClick={() => deleteOrder(o.id)}
                    className="ml-auto text-xs text-red-500 hover:underline"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Products list */}
      {tab === "products" && (
        <div className="space-y-3">
          {pSuccess && (
            <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
              {pSuccess}
            </p>
          )}
          {productsList.length === 0 ? (
            <Empty text="Aucun produit. Ajoutez-en un depuis l'onglet « Ajouter produit »." />
          ) : (
            productsList.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl">
                      📦
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-sm text-slate-500">
                    {p.category} · Stock : {p.stock}
                  </p>
                </div>
                <span className="font-bold text-emerald-600">
                  {formatAr(p.price)}
                </span>
                <button
                  onClick={() => deleteProduct(p.id)}
                  className="text-sm text-red-500 hover:underline"
                >
                  Supprimer
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add product */}
      {tab === "add" && (
        <form
          onSubmit={addProduct}
          className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-lg font-bold">Ajouter un nouveau produit</h2>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Nom *</span>
            <input
              required
              value={pForm.name}
              onChange={(e) => setPForm({ ...pForm, name: e.target.value })}
              className={inputCls}
              placeholder="Ex : Riz local 5kg"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Description</span>
            <textarea
              value={pForm.description}
              onChange={(e) =>
                setPForm({ ...pForm, description: e.target.value })
              }
              className={inputCls}
              rows={2}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">
                Prix (Ariary) *
              </span>
              <input
                required
                type="number"
                min="0"
                value={pForm.price}
                onChange={(e) => setPForm({ ...pForm, price: e.target.value })}
                className={inputCls}
                placeholder="Ex : 12000"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Stock</span>
              <input
                type="number"
                min="0"
                value={pForm.stock}
                onChange={(e) => setPForm({ ...pForm, stock: e.target.value })}
                className={inputCls}
                placeholder="Ex : 50"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Catégorie</span>
            <input
              value={pForm.category}
              onChange={(e) => setPForm({ ...pForm, category: e.target.value })}
              className={inputCls}
              placeholder="Ex : Alimentation, Vêtements…"
            />
          </label>

          {/* Options : couleur, taille, ... (facultatif) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">
                Options (couleur, taille…)
              </span>
              <button
                type="button"
                onClick={addOptionRow}
                className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                + Ajouter une option
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-500">
              Pour les vêtements par ex. Laissez vide si le produit n&apos;en a
              pas besoin. Séparez les valeurs par des virgules.
            </p>
            {pOptions.length === 0 ? (
              <p className="text-xs italic text-slate-400">
                Aucune option pour ce produit.
              </p>
            ) : (
              <div className="space-y-2">
                {pOptions.map((row, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    <input
                      value={row.name}
                      onChange={(e) =>
                        updateOptionRow(idx, "name", e.target.value)
                      }
                      className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                      placeholder="Nom (ex: Taille)"
                    />
                    <input
                      value={row.values}
                      onChange={(e) =>
                        updateOptionRow(idx, "values", e.target.value)
                      }
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                      placeholder="Valeurs (ex: S, M, L, XL)"
                    />
                    <button
                      type="button"
                      onClick={() => removeOptionRow(idx)}
                      className="rounded-lg px-2 py-1 text-xs text-red-500 hover:bg-red-50"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="block">
            <span className="mb-1 block text-sm font-medium">
              Photo du produit
            </span>
            <div className="flex items-center gap-3">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {pForm.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pForm.imageUrl}
                    alt="Aperçu"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl">
                    📷
                  </div>
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-emerald-700"
                />
                {uploading && (
                  <p className="mt-1 text-xs text-slate-500">
                    Téléversement en cours…
                  </p>
                )}
                {pForm.imageUrl && !uploading && (
                  <button
                    type="button"
                    onClick={() => setPForm({ ...pForm, imageUrl: "" })}
                    className="mt-1 text-xs text-red-500 hover:underline"
                  >
                    Retirer l&apos;image
                  </button>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  JPEG, PNG, WEBP ou GIF — max 100 Mo.
                </p>
              </div>
            </div>
          </div>
          {pError && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {pError}
            </p>
          )}
          <button
            type="submit"
            disabled={pLoading || uploading}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300"
          >
            {pLoading
              ? "Ajout…"
              : uploading
                ? "Image en cours…"
                : "Ajouter le produit"}
          </button>
        </form>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500";

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
        active ? "bg-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
      {text}
    </div>
  );
}
