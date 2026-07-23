import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

// Option variable d'un produit, ex: { name: "Couleur", values: ["Rouge","Bleu"] }
export type ProductOption = {
  name: string;
  values: string[];
};

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(), // prix en Ariary (MGA)
  imageUrl: text("image_url").notNull().default(""),
  category: text("category").notNull().default("Général"),
  stock: integer("stock").notNull().default(0),
  // Options (couleur, taille, ...) — vide si le produit n'en a pas besoin
  options: jsonb("options").$type<ProductOption[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type OrderItem = {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  // Choix du client, ex: { "Couleur": "Bleu", "Taille": "M" }
  selections?: Record<string, string>;
};

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().default(""),
  // Adresse de livraison (Madagascar)
  region: text("region").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  note: text("note").notNull().default(""),
  items: jsonb("items").$type<OrderItem[]>().notNull(),
  total: integer("total").notNull(),
  status: text("status").notNull().default("En attente"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Order = typeof orders.$inferSelect;
