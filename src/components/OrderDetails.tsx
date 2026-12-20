"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useFormatPrice } from "@/hooks/useFormatPrice";
import { ApiError } from "@/lib/api";
import { fetchOrder } from "@/services/orders";
import type { Order } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  RECEIVED: "Order received",
  PREPARING: "Preparing your food",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export default function OrderDetails({ orderNumber }: { orderNumber: string }) {
  const formatPrice = useFormatPrice();
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const requestSeq = useRef(0);

  const loadOrder = useCallback(async () => {
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    try {
      const nextOrder = await fetchOrder(orderNumber);
      if (seq !== requestSeq.current) return;
      setOrder(nextOrder);
      setError(null);
      setNotFound(false);
      setStatus("ready");
    } catch (err) {
      if (seq !== requestSeq.current) return;
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
        setError("We couldn't find an order with that number.");
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load this order right now. Please try again.",
        );
      }
      setStatus("error");
    }
  }, [orderNumber]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadOrder();
    });
    return () => {
      requestSeq.current += 1;
    };
  }, [loadOrder]);

  function handleRetry() {
    setStatus("loading");
    setError(null);
    setNotFound(false);
    void loadOrder();
  }

  if (status === "loading") {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 px-4 py-20 text-center sm:px-6">
        <div
          aria-hidden="true"
          className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-accent"
        />
        <p role="status" className="text-sm font-semibold text-muted">
          Loading order {orderNumber}&hellip;
        </p>
      </div>
    );
  }

  if (status === "error" || !order) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 px-4 py-20 text-center sm:px-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-2xl font-black text-danger">
          !
        </div>
        <h1 className="text-2xl font-black tracking-tight text-text">
          {notFound ? "Order not found" : "We couldn't load your order"}
        </h1>
        <p className="max-w-md text-sm text-muted">
          {error ?? "Please check the order number and try again."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!notFound ? (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
            >
              Try again
            </button>
          ) : null}
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border px-6 text-sm font-bold text-text transition hover:bg-surface-muted"
          >
            Back to menu
          </Link>
        </div>
      </div>
    );
  }

  const statusLabel = STATUS_LABELS[order.status] ?? order.status;
  const placedAt = new Date(order.createdAt).toLocaleString();

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Order confirmation
            </p>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-text sm:text-3xl">
              {statusLabel}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Order <span className="font-bold text-text">{order.orderNumber}</span>{" "}
              &middot; {placedAt}
            </p>
          </div>
          <span className="rounded-pill bg-success-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-success">
            {order.status.replaceAll("_", " ")}
          </span>
        </div>

        <div className="mt-5 rounded-card bg-surface-muted p-4 text-sm text-muted">
          <p>
            Estimated time:{" "}
            <span className="font-bold text-text">
              {order.estimatedTimeMin}&ndash;{order.estimatedTimeMax} minutes
            </span>
          </p>
          <p className="mt-1">
            {order.orderType === "DELIVERY"
              ? `Delivering to ${order.deliveryAreaName ?? "your area"}`
              : "Pickup from the restaurant"}
          </p>
        </div>

        <div className="mt-6">
          <h2 className="text-base font-extrabold text-text">Your order</h2>
          <ul className="mt-3 divide-y divide-border">
            {order.items.map((item, index) => (
              <li key={`${item.menuItemId}-${index}`} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-text">
                      {item.quantity}&times; {item.itemName}
                    </p>
                    {item.selectedOptions.length > 0 ? (
                      <p className="mt-0.5 text-xs text-muted">
                        {item.selectedOptions
                          .map((option) => option.label)
                          .join(", ")}
                      </p>
                    ) : null}
                    {item.specialInstructions ? (
                      <p className="mt-0.5 text-xs italic text-muted">
                        Note: {item.specialInstructions}
                      </p>
                    ) : null}
                  </div>
                  <p className="whitespace-nowrap text-sm font-bold text-text">
                    {formatPrice(item.lineTotal)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 space-y-1.5 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted">Subtotal</span>
            <span className="font-semibold text-text">
              {formatPrice(order.subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted">Delivery fee</span>
            <span className="font-semibold text-text">
              {formatPrice(order.deliveryFee)}
            </span>
          </div>
          {order.discount > 0 ? (
            <div className="flex items-center justify-between text-success">
              <span>
                Discount{order.promoCode ? ` (${order.promoCode})` : ""}
              </span>
              <span className="font-semibold">
                -{formatPrice(order.discount)}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="font-bold text-text">Total</span>
            <span className="text-lg font-black text-text">
              {formatPrice(order.total)}
            </span>
          </div>
        </div>

        <div className="mt-6 rounded-card border border-border bg-background/50 p-4 text-sm">
          <h2 className="font-extrabold text-text">Customer details</h2>
          <p className="mt-2 text-muted">
            {order.customerName} &middot; {order.customerPhone}
          </p>
          {order.orderType === "DELIVERY" ? (
            <p className="mt-1 text-muted">{order.address}</p>
          ) : null}
          {order.notes ? (
            <p className="mt-2 text-xs italic text-muted">Note: {order.notes}</p>
          ) : null}
          <p className="mt-3 text-xs text-muted">
            Pay with cash when your order arrives or at pickup.
          </p>
        </div>

        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
          >
            Back to menu
          </Link>
        </div>
      </div>
    </section>
  );
}
