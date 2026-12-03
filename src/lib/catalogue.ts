import "server-only";
import { connection } from "next/server";
import { db } from "./firebase-admin";
import { photoUrl } from "./photos";

/** Something a pro sells, with its photo (a small JPEG data URL), name and price (catalogue/{id}). */
export type CatalogueDoc = { userId: string; image: string; name: string; price: number; description: string; createdAt: number };
export type CatalogueItem = { id: string; url: string; name: string; price: number; description: string };

/** A pro's catalogue, newest first. */
export async function getCatalogue(userId: string): Promise<CatalogueItem[]> {
  await connection();
  const snap = await db().collection("catalogue").where("userId", "==", userId).get();
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as CatalogueDoc) }))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((c) => ({ id: c.id, url: photoUrl("item", c.id, c.image)!, name: c.name, price: c.price, description: c.description ?? "" }))
    .filter((c) => !!c.url);
}

/** One catalogue item, or null if it doesn't exist or isn't this pro's. */
export async function getCatalogueItem(userId: string, id: string): Promise<CatalogueItem | null> {
  if (!id || id.includes("/")) return null;
  const snap = await db().collection("catalogue").doc(id).get();
  const c = snap.data() as CatalogueDoc | undefined;
  if (!c || c.userId !== userId) return null;
  return { id, url: photoUrl("item", id, c.image) ?? "", name: c.name, price: c.price, description: c.description ?? "" };
}
