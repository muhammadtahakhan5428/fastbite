import type { Metadata } from "next";
import OrderDetails from "@/components/OrderDetails";

export const metadata: Metadata = {
  title: "Order status",
  description: "View your FastBite order confirmation and status.",
};

export default async function OrderPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return <OrderDetails orderNumber={orderNumber} />;
}
