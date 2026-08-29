import { getUser } from "@/lib/auth/session";
import { SupplierBookingsClient } from "@/components/supplier/supplier-bookings-client";

export default async function SupplierBookingsPage() {
  const user = (await getUser())!;
  return <SupplierBookingsClient user={user} />;
}
