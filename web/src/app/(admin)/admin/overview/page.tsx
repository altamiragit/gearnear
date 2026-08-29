import { getUser } from "@/lib/auth/session";
import { AdminOverviewClient } from "@/components/admin/admin-overview-client";
export default async function AdminOverviewPage() {
  const user = (await getUser())!;
  return <AdminOverviewClient user={user} />;
}
