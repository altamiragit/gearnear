import { getUser } from "@/lib/auth/session";
import { SupplierListingsClient } from "@/components/supplier/supplier-listings-client";

export default async function SupplierListingsPage() {
  const user = (await getUser())!;
  return <SupplierListingsClient user={user} />;
}
