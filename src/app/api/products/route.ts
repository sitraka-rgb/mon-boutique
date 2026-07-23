import { db } from "@/db";
import { products, type NewProduct } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireAdmin, verifyOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select().from(products).orderBy(desc(products.createdAt));
  return Response.json(rows);
}

export async function POST(req: Request) {
  if (!verifyOrigin(req)) {
    return Response.json({ error: "Origine refusée." }, { status: 403 });
  }
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  if (!body || !body.name || body.price === undefined) {
    return Response.json(
      { error: "Nom et prix sont obligatoires." },
      { status: 400 }
    );
  }
  const price = Number(body.price);
  const stock = Number(body.stock ?? 0);
  if (!Number.isFinite(price) || price < 0) {
    return Response.json({ error: "Prix invalide." }, { status: 400 });
  }

  // Nettoyage des options (couleur, taille, ...)
  const rawOptions = Array.isArray(body.options) ? body.options : [];
  const options = rawOptions
    .map((o: { name?: unknown; values?: unknown }) => {
      const name = String(o?.name ?? "").trim();
      const values = Array.isArray(o?.values)
        ? o.values
            .map((v: unknown) => String(v).trim())
            .filter((v: string) => v.length > 0)
        : [];
      return { name, values };
    })
    .filter(
      (o: { name: string; values: string[] }) =>
        o.name.length > 0 && o.values.length > 0
    );

  const cut = (s: unknown, max: number) =>
    String(s ?? "").trim().slice(0, max);

  const newProduct: NewProduct = {
    name: cut(body.name, 160),
    description: cut(body.description, 2000),
    price: Math.round(price),
    imageUrl: cut(body.imageUrl, 200_000_000), // autorise le base64 (image jusqu'à 100 Mo)
    category: cut(body.category, 80) || "Général",
    stock: Number.isFinite(stock) ? Math.round(stock) : 0,
    options: options.slice(0, 10),
  };

  const [created] = await db.insert(products).values(newProduct).returning();
  return Response.json(created, { status: 201 });
}
