import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { DriverNav } from "@/components/driver/driver-nav";

export default async function DriverLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  if (user.role !== "driver" && user.role !== "admin") redirect("/dashboard");

  return (
    <div className="min-h-screen bg-neutral-50">
      <DriverNav user={user} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-24 md:pb-16">
        {children}
      </main>
    </div>
  );
}
