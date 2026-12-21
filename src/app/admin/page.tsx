import type { Metadata } from "next";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description: "Manage FastBite orders, menu items, delivery areas, and store settings.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
