import { getUser } from "@/lib/auth/session";
import { DriverDeliveriesClient } from "@/components/driver/driver-deliveries-client";

export default async function DriverDeliveriesPage() {
  const user = (await getUser())!;
  return <DriverDeliveriesClient user={user} />;
}
