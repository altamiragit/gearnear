import { notFound } from "next/navigation";
import { getItem } from "@/lib/api/catalog";
import { ItemDetailClient } from "./item-detail-client";

// params is a Promise from Next 15 onward; reading it synchronously yields
// undefined, which sent every item straight to notFound().
export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getItem(id);
  if (!item) notFound();
  return <ItemDetailClient item={item} />;
}
