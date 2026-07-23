import { redirect } from "next/navigation";
import { db } from "@/db";
import { products, orders } from "@/db/schema";
import { desc } from "drizzle-orm";
import { isAuthenticated } from "@/lib/auth";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAuthenticated())) {
    redirect("/admin/login");
  }

  const [productRows, orderRows] = await Promise.all([
    db.select().from(products).orderBy(desc(products.createdAt)),
    db.select().from(orders).orderBy(desc(orders.createdAt)),
  ]);

  // Map productId -> image la plus à jour (pour afficher la vraie photo
  // du produit dans les commandes, même les anciennes).
  const productImages: Record<number, string> = {};
  for (const p of productRows) {
    if (p.imageUrl) productImages[p.id] = p.imageUrl;
  }

  return (
    <AdminDashboard
      initialProducts={productRows}
      initialOrders={orderRows}
      productImages={productImages}
    />
  );
}
