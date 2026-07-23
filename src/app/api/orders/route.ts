import { db } from "@/db";
import { orders, products, type OrderItem } from "@/db/schema";
import { desc, inArray } from "drizzle-orm";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { checkRateLimit, registerFailure } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

// Coupe une chaîne à une longueur max (anti-abus / anti-injection de données)
function cut(s: unknown, max: number): string {
  return String(s ?? "").trim().slice(0, max);
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  return Response.json(rows);
}

type IncomingItem = {
  id: number;
  quantity: number;
  selections?: Record<string, string>;
};

export async function POST(req: Request) {
  // Protection CSRF
  if (!verifyOrigin(req)) {
    return Response.json({ error: "Origine refusée." }, { status: 403 });
  }
  // Anti-spam : limite le nombre de commandes par IP
  const ip = getClientIp(req);
  const rate = checkRateLimit(`order:${ip}`);
  if (!rate.allowed) {
    return Response.json(
      { error: "Trop de commandes envoyées. Réessayez plus tard." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    registerFailure(`order:${ip}`);
    return Response.json({ error: "Données invalides." }, { status: 400 });
  }

  // Limite la taille du panier (anti-abus)
  if (Array.isArray(body.items) && body.items.length > 100) {
    return Response.json({ error: "Panier trop volumineux." }, { status: 400 });
  }

  const { customerName, phone, email, region, city, address, note, items } =
    body as {
      customerName?: string;
      phone?: string;
      email?: string;
      region?: string;
      city?: string;
      address?: string;
      note?: string;
      items?: IncomingItem[];
    };

  if (!customerName?.trim())
    return Response.json({ error: "Le nom est obligatoire." }, { status: 400 });
  if (!phone?.trim())
    return Response.json(
      { error: "Le numéro de téléphone est obligatoire." },
      { status: 400 }
    );
  if (!region?.trim() || !city?.trim() || !address?.trim())
    return Response.json(
      { error: "L'adresse de livraison est obligatoire." },
      { status: 400 }
    );
  if (!items || !Array.isArray(items) || items.length === 0)
    return Response.json({ error: "Le panier est vide." }, { status: 400 });

  const ids = items.map((i) => Number(i.id)).filter((n) => Number.isFinite(n));
  if (ids.length === 0)
    return Response.json({ error: "Panier invalide." }, { status: 400 });

  const dbProducts = await db
    .select()
    .from(products)
    .where(inArray(products.id, ids));

  const priceMap = new Map(dbProducts.map((p) => [p.id, p]));

  const orderItems: OrderItem[] = [];
  let total = 0;
  for (const it of items) {
    const p = priceMap.get(Number(it.id));
    // Quantité bornée entre 1 et 1000 (anti-abus)
    const qty = Math.min(1000, Math.max(1, Math.round(Number(it.quantity) || 1)));
    if (!p) continue;
    // Récupère les choix du client (couleur, taille, ...) validés
    // contre les options réelles du produit.
    const selections: Record<string, string> = {};
    const rawSel =
      it && typeof it === "object" && "selections" in it
        ? (it as { selections?: Record<string, string> }).selections
        : undefined;
    if (rawSel && typeof rawSel === "object") {
      for (const opt of p.options ?? []) {
        const chosen = rawSel[opt.name];
        if (chosen && opt.values.includes(chosen)) {
          selections[opt.name] = chosen;
        }
      }
    }

    orderItems.push({
      productId: p.id,
      name: p.name,
      price: p.price,
      quantity: qty,
      imageUrl: p.imageUrl,
      selections: Object.keys(selections).length ? selections : undefined,
    });
    total += p.price * qty;
  }

  if (orderItems.length === 0)
    return Response.json(
      { error: "Aucun produit valide dans le panier." },
      { status: 400 }
    );

  const [created] = await db
    .insert(orders)
    .values({
      customerName: cut(customerName, 120),
      phone: cut(phone, 40),
      email: cut(email, 160),
      region: cut(region, 80),
      city: cut(city, 80),
      address: cut(address, 400),
      note: cut(note, 500),
      items: orderItems,
      total,
    })
    .returning();

  // Comptabilise la commande pour la limite anti-spam
  registerFailure(`order:${ip}`);

  return Response.json(created, { status: 201 });
}
