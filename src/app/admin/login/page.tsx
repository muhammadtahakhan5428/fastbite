import type { Metadata } from "next";
import AdminLogin from "@/components/admin/AdminLogin";

export const metadata: Metadata = {
  title: "Admin sign in",
  description: "Sign in to the FastBite admin dashboard.",
};

export default function AdminLoginPage() {
  return <AdminLogin />;
}
