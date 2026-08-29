import { notFound } from "next/navigation";
import { getItem } from "@/lib/api/catalog";
import { ItemDetailClient } from "./item-detail-client";

export default async function ItemPage({ params }: { params: { id: string } }) {
  const item = await getItem(params.id);
  if (!item) notFound();
  return <ItemDetailClient item={item} />;
}
