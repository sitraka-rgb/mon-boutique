import { db } from "@/db";
import { products } from "@/db/schema";
import { desc } from "drizzle-orm";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rows = await db.select().from(products).orderBy(desc(products.createdAt));

  const categories = Array.from(new Set(rows.map((p) => p.category)));

  return (
    <div>
      <section className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-2xl text-3xl font-extrabold sm:text-4xl">
          Achetez en ligne, livré partout à Madagascar 🇲🇬
        </h1>
        <p className="mt-3 max-w-xl text-emerald-50">
          Pas besoin de créer un compte. Choisissez vos produits, ajoutez au
          panier et commandez avec votre contact et votre adresse de livraison.
        </p>
      </section>

      {categories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <span
              key={c}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-600"
            >
              {c}
            </span>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-4xl">🛒</p>
          <p className="mt-3 text-lg font-semibold text-slate-700">
            Aucun produit pour le moment
          </p>
          <p className="mt-1 text-sm text-slate-500">
            L&apos;administrateur peut ajouter des produits depuis l&apos;espace
            admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
