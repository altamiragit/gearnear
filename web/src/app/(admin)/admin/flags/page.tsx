import { getUser } from "@/lib/auth/session";
import { AdminFlagsClient } from "@/components/admin/admin-flags-client";
export default async function AdminFlagsPage() {
  const user = (await getUser())!;
  return <AdminFlagsClient user={user} />;
}
