import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Boutique LS — Boutique en ligne",
  description:
    "Achetez vos produits en ligne et faites-vous livrer partout à Madagascar. Sans création de compte.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <CartProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
          <footer className="mt-16 border-t border-slate-200 bg-white">
            <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500">
              <p className="font-semibold text-slate-700">
🇲🇬 Boutique LS
              </p>
              <p className="mt-1">
                Boutique en ligne — Livraison partout à Madagascar. Commandez
                sans créer de compte.
              </p>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
