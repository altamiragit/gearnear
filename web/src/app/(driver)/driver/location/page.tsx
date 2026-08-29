import { getUser } from "@/lib/auth/session";
import { DriverLocationClient } from "@/components/driver/driver-location-client";

export default async function DriverLocationPage() {
  const user = (await getUser())!;
  return <DriverLocationClient user={user} />;
}
