import { db } from "@/db";
import { orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin, verifyOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const STATUSES = ["En attente", "Confirmée", "Livrée", "Annulée"];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifyOrigin(req)) {
    return Response.json({ error: "Origine refusée." }, { status: 403 });
  }
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const numId = Number(id);
  const body = await req.json().catch(() => null);
  const status = body?.status;
  if (!Number.isInteger(numId) || numId <= 0 || !STATUSES.includes(status)) {
    return Response.json({ error: "Requête invalide" }, { status: 400 });
  }
  const [updated] = await db
    .update(orders)
    .set({ status })
    .where(eq(orders.id, numId))
    .returning();
  if (!updated) {
    return Response.json({ error: "Commande introuvable" }, { status: 404 });
  }
  return Response.json(updated);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!verifyOrigin(req)) {
    return Response.json({ error: "Origine refusée." }, { status: 403 });
  }
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return Response.json({ error: "ID invalide" }, { status: 400 });
  }
  await db.delete(orders).where(eq(orders.id, numId));
  return Response.json({ ok: true });
}
