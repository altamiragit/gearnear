import { getUser } from "@/lib/auth/session";
import { AdminAuditClient } from "@/components/admin/admin-audit-client";
export default async function AdminAuditPage() {
  const user = (await getUser())!;
  return <AdminAuditClient user={user} />;
}
