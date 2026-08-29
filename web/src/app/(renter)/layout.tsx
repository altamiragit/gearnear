import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { RenterNav } from "@/components/nav/renter-nav";

export default async function RenterLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  if (user.role !== "renter" && user.role !== "admin") redirect("/");
  return (
    <div className="min-h-screen bg-neutral-50">
      <RenterNav user={user} />
      <main className="pt-16">{children}</main>
    </div>
  );
}
