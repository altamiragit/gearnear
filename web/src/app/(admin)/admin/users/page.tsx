import { getUser } from "@/lib/auth/session";
import { AdminUsersClient } from "@/components/admin/admin-users-client";
export default async function AdminUsersPage() {
  const user = (await getUser())!;
  return <AdminUsersClient user={user} />;
}
