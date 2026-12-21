"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import DeliveryAreasTab from "@/components/admin/DeliveryAreasTab";
import MenuItemsTab from "@/components/admin/MenuItemsTab";
import OrdersTab from "@/components/admin/OrdersTab";
import StoreSettingsTab from "@/components/admin/StoreSettingsTab";
import { ApiError } from "@/lib/api";
import {
  clearAdminSession,
  loadAdminSession,
  saveAdminSession,
} from "@/lib/adminSession";
import { formatPrice as formatWithCurrency } from "@/lib/format";
import {
  fetchAdminCatalog,
  fetchAdminMe,
  fetchAdminOrders,
} from "@/services/admin";
import type {
  AdminCatalogUpdater,
  AdminSession,
  AdminTab,
  CatalogData,
  Order,
} from "@/types";

const ORDERS_POLL_MS = 15_000;

const TABS: Array<{ value: AdminTab; label: string }> = [
  { value: "orders", label: "Live Orders" },
  { value: "menu", label: "Menu Items" },
  { value: "areas", label: "Delivery Areas" },
  { value: "store", label: "Store Settings" },
];

function FullPageLoading({ message }: { message: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-20 text-center">
      <div
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-accent"
      />
      <p role="status" className="text-sm font-semibold text-muted">
        {message}
      </p>
    </main>
  );
}

function FullPageError({
  title,
  message,
  onRetry,
  onSignIn,
}: {
  title: string;
  message: string;
  onRetry: () => void;
  onSignIn?: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-2xl font-black text-danger">
        !
      </div>
      <h1 className="text-2xl font-black tracking-tight text-text">{title}</h1>
      <p role="alert" className="max-w-md text-sm text-muted">
        {message}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
        >
          Try again
        </button>
        {onSignIn ? (
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-6 text-sm font-bold text-text transition hover:bg-surface-muted"
          >
            Sign in again
          </button>
        ) : null}
      </div>
    </main>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [authState, setAuthState] = useState<"checking" | "ready" | "error">(
    "checking",
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authAttempt, setAuthAttempt] = useState(0);
  const [session, setSession] = useState<AdminSession | null>(null);

  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogAttempt, setCatalogAttempt] = useState(0);

  const [orders, setOrders] = useState<Order[] | null>(null);
  const [ordersStatus, setOrdersStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [ordersAttempt, setOrdersAttempt] = useState(0);

  const [tab, setTab] = useState<AdminTab>("orders");
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [newOrderCount, setNewOrderCount] = useState(0);

  const handleUnauthorized = useCallback(() => {
    clearAdminSession();
    setSession(null);
    router.replace("/admin/login?expired=1");
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      const stored = loadAdminSession();
      if (!stored) {
        router.replace("/admin/login");
        return;
      }
      fetchAdminMe(stored.token)
        .then((user) => {
          if (cancelled) return;
          const verified: AdminSession = { ...stored, user };
          saveAdminSession(verified);
          setSession(verified);
          setAuthError(null);
          setAuthState("ready");
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          if (error instanceof ApiError && error.status === 401) {
            handleUnauthorized();
            return;
          }
          setAuthError(
            error instanceof ApiError
              ? error.message
              : "Unable to verify your admin session right now. Please try again.",
          );
          setAuthState("error");
        });
    });
    return () => {
      cancelled = true;
    };
  }, [authAttempt, handleUnauthorized, router]);

  useEffect(() => {
    if (authState !== "ready" || !session) return;
    const token = session.token;
    const controller = new AbortController();
    let cancelled = false;
    queueMicrotask(() => {
      fetchAdminCatalog(token, controller.signal)
        .then((nextCatalog) => {
          if (cancelled) return;
          setCatalog(nextCatalog);
          setCatalogError(null);
          setCatalogStatus("ready");
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
          if (error instanceof ApiError && error.status === 401) {
            handleUnauthorized();
            return;
          }
          setCatalogError(
            error instanceof ApiError
              ? error.message
              : "Unable to load the admin catalog right now. Please try again.",
          );
          setCatalogStatus("error");
        });
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [authState, session, catalogAttempt, handleUnauthorized]);

  useEffect(() => {
    if (authState !== "ready" || !session || catalogStatus !== "ready") return;
    const token = session.token;
    let cancelled = false;
    let inFlight = false;
    const knownIds: { current: Set<string> | null } = { current: null };

    async function loadOrders() {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const nextOrders = await fetchAdminOrders(token);
        if (cancelled) return;
        const previous = knownIds.current;
        if (previous) {
          const newOrders = nextOrders.filter(
            (order) => !previous.has(order.id),
          );
          if (newOrders.length > 0) {
            for (const order of nextOrders) previous.add(order.id);
            const firstNewOrder = newOrders[0];
            setAlertMessage(
              newOrders.length === 1 && firstNewOrder
                ? `New order ${firstNewOrder.orderNumber} just arrived.`
                : `${newOrders.length} new orders just arrived.`,
            );
            setNewOrderCount((count) => count + newOrders.length);
          }
        } else {
          knownIds.current = new Set(nextOrders.map((order) => order.id));
        }
        setOrders(nextOrders);
        setOrdersError(null);
        setOrdersStatus("ready");
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        setOrdersError(
          error instanceof ApiError
            ? error.message
            : "Unable to load orders right now. Please try again.",
        );
        setOrdersStatus((current) => (current === "ready" ? "ready" : "error"));
      } finally {
        inFlight = false;
      }
    }

    queueMicrotask(() => {
      void loadOrders();
    });
    const interval = window.setInterval(() => {
      void loadOrders();
    }, ORDERS_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [authState, session, catalogStatus, ordersAttempt, handleUnauthorized]);

  const updateCatalog: AdminCatalogUpdater = useCallback((updater) => {
    setCatalog((current) => (current ? updater(current) : current));
  }, []);

  const handleOrderUpdated = useCallback((updated: Order) => {
    setOrders((current) =>
      current
        ? current.map((order) => (order.id === updated.id ? updated : order))
        : current,
    );
  }, []);

  const handleSignOut = useCallback(() => {
    clearAdminSession();
    setSession(null);
    router.replace("/admin/login?signedout=1");
  }, [router]);

  const handleSelectTab = useCallback((nextTab: AdminTab) => {
    setTab(nextTab);
    if (nextTab === "orders") {
      setNewOrderCount(0);
    }
  }, []);

  if (authState === "checking" || (authState === "ready" && !session)) {
    return <FullPageLoading message="Checking your admin session..." />;
  }

  if (authState === "error") {
    return (
      <FullPageError
        title="We couldn't verify your admin session"
        message={
          authError ??
          "Please check your connection and try again, or sign in again."
        }
        onRetry={() => {
          setAuthState("checking");
          setAuthError(null);
          setAuthAttempt((value) => value + 1);
        }}
        onSignIn={() => {
          clearAdminSession();
          router.replace("/admin/login");
        }}
      />
    );
  }

  if (!session) {
    return <FullPageLoading message="Checking your admin session..." />;
  }

  if (catalogStatus === "error" || !catalog) {
    if (catalogStatus === "error") {
      return (
        <FullPageError
          title="We couldn't load the admin dashboard"
          message={
            catalogError ??
            "The catalog could not be loaded right now. Please try again."
          }
          onRetry={() => {
            setCatalogStatus("loading");
            setCatalogError(null);
            setCatalogAttempt((value) => value + 1);
          }}
          onSignIn={handleSignOut}
        />
      );
    }
    return <FullPageLoading message="Loading the admin dashboard..." />;
  }

  const formatPrice = (amount: number) =>
    formatWithCurrency(amount, catalog.store.currency);

  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="flex min-h-11 items-center gap-2"
              aria-label="FastBite admin home"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-sm font-black text-accent-foreground">
                FB
              </span>
              <span>
                <span className="block text-base font-extrabold leading-tight tracking-tight text-text">
                  FastBite
                </span>
                <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
                  Admin
                </span>
              </span>
            </Link>
            <span
              className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-bold ${
                catalog.store.isOpen
                  ? "bg-success-soft text-success"
                  : "bg-danger-soft text-danger"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  catalog.store.isOpen ? "bg-success" : "bg-danger"
                }`}
              />
              {catalog.store.isOpen ? "Store open" : "Store closed"}
            </span>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="min-w-0 break-words text-xs text-muted">
              Signed in as{" "}
              <span className="font-bold text-text">{session.user.name}</span>{" "}
              ({session.user.email})
            </span>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-4 text-xs font-bold text-text transition hover:bg-surface-muted"
            >
              View store
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-4 text-xs font-bold text-text transition hover:bg-surface-muted"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-content flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {alertMessage ? (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-success/30 bg-success-soft p-4 shadow-card"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success text-base font-black text-accent-foreground"
              >
                !
              </span>
              <div>
                <p className="text-sm font-extrabold text-text">
                  New order alert
                </p>
                <p className="text-sm text-text">{alertMessage}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab("orders");
                  setNewOrderCount(0);
                  setAlertMessage(null);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-4 text-xs font-bold text-accent-foreground transition hover:bg-accent-strong"
              >
                View orders
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlertMessage(null);
                  setNewOrderCount(0);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-4 text-xs font-bold text-text transition hover:bg-surface-muted"
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}

        <div
          role="tablist"
          aria-label="Admin sections"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
        >
          {TABS.map((entry) => {
            const selected = tab === entry.value;
            return (
              <button
                key={entry.value}
                type="button"
                role="tab"
                id={`admin-tab-${entry.value}`}
                aria-selected={selected}
                aria-controls={`admin-panel-${entry.value}`}
                onClick={() => handleSelectTab(entry.value)}
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border px-4 text-sm font-bold transition ${
                  selected
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-surface text-text hover:bg-surface-muted"
                }`}
              >
                {entry.label}
                {entry.value === "orders" && newOrderCount > 0 ? (
                  <span
                    aria-label={`${newOrderCount} new ${
                      newOrderCount === 1 ? "order" : "orders"
                    }`}
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground"
                  >
                    {newOrderCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`admin-panel-${tab}`}
          aria-labelledby={`admin-tab-${tab}`}
          className="pt-5"
        >
          {tab === "orders" ? (
            <OrdersTab
              orders={orders}
              status={ordersStatus}
              error={ordersError}
              token={session.token}
              formatPrice={formatPrice}
              onRetry={() => {
                if (!orders) setOrdersStatus("loading");
                setOrdersError(null);
                setOrdersAttempt((value) => value + 1);
              }}
              onOrderUpdated={handleOrderUpdated}
              onUnauthorized={handleUnauthorized}
            />
          ) : null}
          {tab === "menu" ? (
            <MenuItemsTab
              categories={catalog.categories}
              menuItems={catalog.menuItems}
              optionGroups={catalog.optionGroups}
              options={catalog.options}
              token={session.token}
              formatPrice={formatPrice}
              updateCatalog={updateCatalog}
              onUnauthorized={handleUnauthorized}
            />
          ) : null}
          {tab === "areas" ? (
            <DeliveryAreasTab
              areas={catalog.deliveryAreas}
              token={session.token}
              formatPrice={formatPrice}
              updateCatalog={updateCatalog}
              onUnauthorized={handleUnauthorized}
            />
          ) : null}
          {tab === "store" ? (
            <StoreSettingsTab
              store={catalog.store}
              token={session.token}
              formatPrice={formatPrice}
              updateCatalog={updateCatalog}
              onUnauthorized={handleUnauthorized}
            />
          ) : null}
        </div>
      </main>
    </>
  );
}
