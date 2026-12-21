"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useModalFocus } from "@/hooks/useModalFocus";
import { ApiError } from "@/lib/api";
import { updateAdminOrderStatus } from "@/services/admin";
import type { Order, OrderStatus } from "@/types";

const ORDER_STATUSES: OrderStatus[] = [
  "RECEIVED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  RECEIVED: "Received",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  RECEIVED: "bg-surface-muted text-text",
  PREPARING: "bg-warning-soft text-warning",
  OUT_FOR_DELIVERY: "bg-accent/10 text-accent",
  DELIVERED: "bg-success-soft text-success",
  CANCELLED: "bg-danger-soft text-danger",
};

interface StatusAction {
  status: OrderStatus;
  label: string;
  tone: "primary" | "danger";
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[status]}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

function formatElapsed(createdAt: string, now: number): string {
  if (now <= 0) return "Just now";
  const created = new Date(createdAt).getTime();
  if (!Number.isFinite(created)) return "Just now";
  const diffMinutes = Math.max(0, Math.floor((now - created) / 60_000));
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  if (hours < 24) {
    return minutes > 0 ? `${hours}h ${minutes}m ago` : `${hours}h ago`;
  }
  return `${Math.floor(hours / 24)}d ago`;
}

function itemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

function getStatusActions(order: Order): StatusAction[] {
  if (order.status === "RECEIVED") {
    return [
      { status: "PREPARING", label: "Start preparing", tone: "primary" },
      { status: "CANCELLED", label: "Cancel order", tone: "danger" },
    ];
  }
  if (order.status === "PREPARING") {
    const actions: StatusAction[] = [];
    if (order.orderType === "DELIVERY") {
      actions.push({
        status: "OUT_FOR_DELIVERY",
        label: "Send out for delivery",
        tone: "primary",
      });
    } else {
      actions.push({
        status: "DELIVERED",
        label: "Mark delivered",
        tone: "primary",
      });
    }
    actions.push({ status: "CANCELLED", label: "Cancel order", tone: "danger" });
    return actions;
  }
  if (order.status === "OUT_FOR_DELIVERY") {
    return [{ status: "DELIVERED", label: "Mark delivered", tone: "primary" }];
  }
  return [];
}

interface OrdersTabProps {
  orders: Order[] | null;
  status: "loading" | "ready" | "error";
  error: string | null;
  token: string;
  formatPrice: (amount: number) => string;
  onRetry: () => void;
  onOrderUpdated: (order: Order) => void;
  onUnauthorized: () => void;
}

export default function OrdersTab({
  orders,
  status,
  error,
  token,
  formatPrice,
  onRetry,
  onOrderUpdated,
  onUnauthorized,
}: OrdersTabProps) {
  const [filter, setFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const interval = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    if (filter === "ALL") return orders;
    return orders.filter((order) => order.status === filter);
  }, [orders, filter]);

  const selectedOrder =
    selectedNumber && orders
      ? (orders.find((order) => order.orderNumber === selectedNumber) ?? null)
      : null;

  if (status === "loading" && !orders) {
    return (
      <section aria-labelledby="admin-orders-heading">
        <h2 id="admin-orders-heading" className="text-xl font-black tracking-tight text-text">
          Live Orders
        </h2>
        <div className="mt-4 flex flex-col items-center justify-center gap-3 rounded-card border border-border bg-surface px-4 py-12 text-center shadow-card">
          <div
            aria-hidden="true"
            className="h-9 w-9 animate-spin rounded-full border-4 border-border border-t-accent"
          />
          <p role="status" className="text-sm font-semibold text-muted">
            Loading live orders&hellip;
          </p>
        </div>
      </section>
    );
  }

  if (status === "error" && !orders) {
    return (
      <section aria-labelledby="admin-orders-heading">
        <h2 id="admin-orders-heading" className="text-xl font-black tracking-tight text-text">
          Live Orders
        </h2>
        <div className="mt-4 rounded-card border border-border bg-surface p-6 text-center shadow-card">
          <p className="text-base font-extrabold text-text">
            We couldn&apos;t load orders
          </p>
          <p role="alert" className="mt-2 text-sm text-muted">
            {error ?? "Please try again."}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="admin-orders-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="admin-orders-heading"
            className="text-xl font-black tracking-tight text-text"
          >
            Live Orders
          </h2>
          <p className="mt-1 text-sm text-muted">
            New orders appear automatically within 15 seconds and trigger an
            alert.
          </p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-4 text-sm font-bold text-text transition hover:bg-surface-muted"
        >
          Refresh now
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
        >
          <span>Couldn&apos;t refresh orders: {error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 items-center justify-center rounded-pill border border-danger/40 bg-surface px-4 text-xs font-bold text-danger transition hover:bg-surface-muted"
          >
            Try again
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="admin-orders-filter"
            className="text-xs font-bold text-muted"
          >
            Status
          </label>
          <select
            id="admin-orders-filter"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as "ALL" | OrderStatus)
            }
            className="min-h-11 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-text focus:border-accent focus:outline-none"
          >
            <option value="ALL">All statuses</option>
            {ORDER_STATUSES.map((orderStatus) => (
              <option key={orderStatus} value={orderStatus}>
                {STATUS_LABELS[orderStatus]}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-muted">
          Showing {filteredOrders.length} of {orders?.length ?? 0}{" "}
          {(orders?.length ?? 0) === 1 ? "order" : "orders"}
        </p>
      </div>

      {orders && orders.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-xl font-black text-muted">
            0
          </div>
          <h3 className="mt-3 text-lg font-extrabold text-text">
            No orders yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            New customer orders will appear here automatically. You can leave
            this tab open and keep working.
          </p>
        </div>
      ) : null}

      {orders &&
      orders.length > 0 &&
      filteredOrders.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-6 text-center shadow-card">
          <h3 className="text-base font-extrabold text-text">
            No orders match this status
          </h3>
          <p className="mt-1 text-sm text-muted">
            Try another status filter to see more orders.
          </p>
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
          >
            Show all orders
          </button>
        </div>
      ) : null}

      {filteredOrders.length > 0 ? (
        <ul className="space-y-3">
          {filteredOrders.map((order) => (
            <li
              key={order.id}
              className="rounded-card border border-border bg-surface p-4 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-extrabold text-text">
                      {order.orderNumber}
                    </p>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    <span className="font-semibold text-text">
                      {order.customerName}
                    </span>{" "}
                    &middot;{" "}
                    {order.orderType === "DELIVERY" ? "Delivery" : "Pickup"}{" "}
                    &middot; {itemCount(order)}{" "}
                    {itemCount(order) === 1 ? "item" : "items"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {order.customerPhone} &middot;{" "}
                    {formatElapsed(order.createdAt, now)}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <p className="text-base font-black text-text">
                    {formatPrice(order.total)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedNumber(order.orderNumber)}
                    className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
                  >
                    View details
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {selectedOrder ? (
        <OrderDetailDialog
          key={selectedOrder.orderNumber}
          order={selectedOrder}
          token={token}
          formatPrice={formatPrice}
          onClose={() => setSelectedNumber(null)}
          onOrderUpdated={onOrderUpdated}
          onUnauthorized={onUnauthorized}
        />
      ) : null}
    </section>
  );
}

interface OrderDetailDialogProps {
  order: Order;
  token: string;
  formatPrice: (amount: number) => string;
  onClose: () => void;
  onOrderUpdated: (order: Order) => void;
  onUnauthorized: () => void;
}

function OrderDetailDialog({
  order,
  token,
  formatPrice,
  onClose,
  onOrderUpdated,
  onUnauthorized,
}: OrderDetailDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModalFocus(true, panelRef, closeRef, onClose);

  const [pendingStatus, setPendingStatus] = useState<OrderStatus | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const actions = getStatusActions(order);

  async function handleStatus(nextStatus: OrderStatus) {
    if (pendingStatus) return;
    setPendingStatus(nextStatus);
    setActionError(null);
    try {
      const updated = await updateAdminOrderStatus(
        token,
        order.orderNumber,
        nextStatus,
      );
      onOrderUpdated(updated);
      setConfirmCancel(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to update this order right now. Please try again.",
      );
    } finally {
      setPendingStatus(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-details-title"
      className="fixed inset-0 z-[var(--z-index-dialog)] flex items-end justify-center sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close order details"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-text/50 backdrop-blur-[2px]"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-dialog bg-surface shadow-dialog outline-none sm:rounded-dialog"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
              Order details
            </p>
            <h2
              id="admin-order-details-title"
              className="mt-0.5 break-words text-lg font-extrabold tracking-tight text-text"
            >
              {order.orderNumber}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={order.status} />
              <span className="text-xs text-muted">
                {new Date(order.createdAt).toLocaleString()}
              </span>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-lg font-bold text-muted transition hover:bg-surface-muted hover:text-text"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="rounded-card border border-border bg-background/60 p-4 text-sm">
            <h3 className="text-sm font-extrabold text-text">Customer</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <p>
                <span className="block text-xs font-bold uppercase tracking-wide text-muted">
                  Name &amp; phone
                </span>
                <span className="font-semibold text-text">
                  {order.customerName}
                </span>
                <br />
                <a
                  href={`tel:${order.customerPhone}`}
                  className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline"
                >
                  {order.customerPhone}
                </a>
              </p>
              <p>
                <span className="block text-xs font-bold uppercase tracking-wide text-muted">
                  Order type
                </span>
                <span className="font-semibold text-text">
                  {order.orderType === "DELIVERY" ? "Delivery" : "Self-pickup"}
                </span>
                <span className="block text-xs text-muted">
                  Estimated {order.estimatedTimeMin}&ndash;
                  {order.estimatedTimeMax} minutes
                </span>
              </p>
              {order.orderType === "DELIVERY" ? (
                <>
                  <p>
                    <span className="block text-xs font-bold uppercase tracking-wide text-muted">
                      Delivery area
                    </span>
                    <span className="font-semibold text-text">
                      {order.deliveryAreaName ?? "Not recorded"}
                    </span>
                  </p>
                  <p>
                    <span className="block text-xs font-bold uppercase tracking-wide text-muted">
                      Address
                    </span>
                    <span className="font-semibold text-text">
                      {order.address ?? "Not recorded"}
                    </span>
                  </p>
                </>
              ) : (
                <p className="sm:col-span-2">
                  <span className="block text-xs font-bold uppercase tracking-wide text-muted">
                    Pickup
                  </span>
                  <span className="text-muted">
                    Customer will collect the order from the restaurant.
                  </span>
                </p>
              )}
            </div>
            {order.notes ? (
              <p className="mt-3 rounded-control bg-surface-muted p-3 text-xs italic text-muted">
                Order note: {order.notes}
              </p>
            ) : null}
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-text">Items</h3>
            <ul className="mt-2 divide-y divide-border rounded-card border border-border">
              {order.items.map((item, index) => (
                <li
                  key={`${item.menuItemId}-${index}`}
                  className="flex items-start justify-between gap-3 p-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-text">
                      {item.quantity}&times; {item.itemName}
                    </p>
                    <p className="text-xs text-muted">
                      {formatPrice(item.unitPrice)} each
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
                  <p className="whitespace-nowrap font-bold text-text">
                    {formatPrice(item.lineTotal)}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5 rounded-card bg-surface-muted p-4 text-sm">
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
        </div>

        <div className="border-t border-border bg-surface p-4 sm:p-5">
          {actions.length === 0 ? (
            <p className="rounded-card bg-surface-muted p-3 text-sm text-muted">
              This order is final ({STATUS_LABELS[order.status]}). No further
              status changes are available.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-text">
                  Update status
                </h3>
                <p className="text-xs text-muted">
                  Current status: {STATUS_LABELS[order.status]}
                </p>
              </div>

              {confirmCancel ? (
                <div
                  role="group"
                  aria-label="Confirm cancellation"
                  className="rounded-card border border-danger/30 bg-danger-soft p-3"
                >
                  <p className="text-sm font-semibold text-text">
                    Cancel this order? The customer will see it as cancelled.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleStatus("CANCELLED")}
                      disabled={pendingStatus !== null}
                      className="inline-flex min-h-11 items-center justify-center rounded-pill bg-danger px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {pendingStatus === "CANCELLED"
                        ? "Cancelling..."
                        : "Yes, cancel order"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(false)}
                      disabled={pendingStatus !== null}
                      className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-5 text-sm font-bold text-text transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Keep order
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {actions.map((action) => (
                    <button
                      key={action.status}
                      type="button"
                      disabled={pendingStatus !== null}
                      onClick={() => {
                        if (action.status === "CANCELLED") {
                          setActionError(null);
                          setConfirmCancel(true);
                          return;
                        }
                        void handleStatus(action.status);
                      }}
                      className={
                        action.tone === "primary"
                          ? "inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
                          : "inline-flex min-h-11 items-center justify-center rounded-pill border border-danger/40 bg-surface px-5 text-sm font-bold text-danger transition hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50"
                      }
                    >
                      {pendingStatus === action.status
                        ? "Updating..."
                        : action.label}
                    </button>
                  ))}
                </div>
              )}

              {actionError ? (
                <p
                  role="alert"
                  className="rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
                >
                  {actionError}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
