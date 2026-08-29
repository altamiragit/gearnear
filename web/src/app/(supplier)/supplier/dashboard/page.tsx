import { getUser } from "@/lib/auth/session";
import { SupplierDashboardClient } from "@/components/supplier/supplier-dashboard-client";

export default async function SupplierDashboardPage() {
  const user = (await getUser())!;
  return <SupplierDashboardClient user={user} />;
}
