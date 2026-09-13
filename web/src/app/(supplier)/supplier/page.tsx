import { redirect } from "next/navigation";

// Sign-in and sign-up send suppliers to /supplier, which had no page and 404d.
// Mirrors the driver index.
export default function SupplierIndexPage() {
  redirect("/supplier/dashboard");
}
