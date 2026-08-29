import { getUser } from "@/lib/auth/session";
import { AdminDisputesClient } from "@/components/admin/admin-disputes-client";
export default async function AdminDisputesPage() {
  const user = (await getUser())!;
  return <AdminDisputesClient user={user} />;
}
