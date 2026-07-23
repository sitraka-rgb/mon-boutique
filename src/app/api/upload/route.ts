import { NextResponse } from "next/server";
import { requireAdmin, verifyOrigin } from "@/lib/auth";
import { detectImageType } from "@/lib/image-check";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 100 * 1024 * 1024; // 100 Mo

export async function POST(req: Request) {
  // 1) Protection CSRF
  if (!verifyOrigin(req)) {
    return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  }
  // 2) Authentification admin obligatoire
  const denied = await requireAdmin();
  if (denied) return denied;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image trop lourde (max 100 Mo)." },
      { status: 400 }
    );
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Fichier vide." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());

  // 3) Vérifie le VRAI type via les magic bytes (pas seulement l'extension)
  const realType = detectImageType(bytes);
  if (!realType) {
    return NextResponse.json(
      { error: "Fichier non valide : seules les vraies images (JPEG, PNG, WEBP, GIF) sont acceptées." },
      { status: 400 }
    );
  }

  const base64 = bytes.toString("base64");
  const dataUrl = `data:${realType};base64,${base64}`;

  return NextResponse.json({ url: dataUrl });
}
