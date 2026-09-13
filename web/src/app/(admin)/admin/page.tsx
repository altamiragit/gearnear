import { redirect } from "next/navigation";

// Sign-in and sign-up send admins to /admin, which had no page and 404d.
export default function AdminIndexPage() {
  redirect("/admin/overview");
}
