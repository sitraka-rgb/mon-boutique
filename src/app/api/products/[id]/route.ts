import { db } from "@/db";
import { products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin, verifyOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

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
  await db.delete(products).where(eq(products.id, numId));
  return Response.json({ ok: true });
}
