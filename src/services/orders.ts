import { apiFetch } from "@/lib/api";
import type { Order, OrderCreatePayload } from "@/types";

export function createOrder(payload: OrderCreatePayload): Promise<Order> {
  return apiFetch<Order>("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchOrder(
  orderNumber: string,
  signal?: AbortSignal,
): Promise<Order> {
  return apiFetch<Order>(`/api/orders/${encodeURIComponent(orderNumber)}`, {
    signal,
    cache: "no-store",
  });
}
