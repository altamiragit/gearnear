import { getUser } from "@/lib/auth/session";
import { SupplierPayoutsClient } from "@/components/supplier/supplier-payouts-client";

export default async function SupplierPayoutsPage() {
  const user = (await getUser())!;
  return <SupplierPayoutsClient user={user} />;
}
