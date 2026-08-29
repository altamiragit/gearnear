import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { SupplierNav } from "@/components/supplier/supplier-nav";

export default async function SupplierLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  if (user.role !== "supplier" && user.role !== "admin") redirect("/dashboard");

  return (
    <div className="min-h-screen bg-neutral-50">
      <SupplierNav user={user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {children}
      </main>
    </div>
  );
}
