import { getUser } from "@/lib/auth/session";
import { SupplierSlotsClient } from "@/components/supplier/supplier-slots-client";

export default async function SupplierSlotsPage() {
  const user = (await getUser())!;
  return <SupplierSlotsClient user={user} />;
}
