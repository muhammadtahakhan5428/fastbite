"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { updateAdminStore } from "@/services/admin";
import type { AdminCatalogUpdater, StoreConfig } from "@/types";

interface StoreSettingsTabProps {
  store: StoreConfig;
  token: string;
  formatPrice: (amount: number) => string;
  updateCatalog: AdminCatalogUpdater;
  onUnauthorized: () => void;
}

export default function StoreSettingsTab({
  store,
  token,
  formatPrice,
  updateCatalog,
  onUnauthorized,
}: StoreSettingsTabProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleToggle() {
    if (saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateAdminStore(token, !store.isOpen);
      updateCatalog((current) => ({ ...current, store: updated }));
      setNotice(
        updated.isOpen
          ? "Store is now open. Customers can place orders again."
          : "Store is now closed. Customers will see a closed banner and cannot place orders.",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to update store status right now. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const branch = store.branch;

  return (
    <section aria-labelledby="admin-store-heading" className="space-y-4">
      <div>
        <h2
          id="admin-store-heading"
          className="text-xl font-black tracking-tight text-text"
        >
          Store Settings
        </h2>
        <p className="mt-1 text-sm text-muted">
          Control whether customers can place new orders. Delivery areas are
          managed in the Delivery Areas tab.
        </p>
      </div>

      {notice ? (
        <p
          role="status"
          className="rounded-card border border-success/30 bg-success-soft p-3 text-sm font-semibold text-success"
        >
          {notice}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-card border border-danger/30 bg-danger-soft p-3 text-sm font-semibold text-danger"
        >
          {error}
        </p>
      ) : null}

      <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted">
              Current store status
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-sm font-bold ${
                  store.isOpen
                    ? "bg-success-soft text-success"
                    : "bg-danger-soft text-danger"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full ${
                    store.isOpen ? "bg-success" : "bg-danger"
                  }`}
                />
                {store.isOpen ? "Open" : "Closed"}
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm text-muted">
              {store.isOpen
                ? "Customers can browse the menu and place delivery or pickup orders."
                : "Public pages show a closed-store banner and the Place Order action is disabled."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleToggle()}
            disabled={saving}
            className={
              store.isOpen
                ? "inline-flex min-h-11 items-center justify-center rounded-pill border border-danger/40 bg-surface px-5 text-sm font-bold text-danger transition hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50"
                : "inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
            }
          >
            {saving
              ? "Saving..."
              : store.isOpen
                ? "Close store"
                : "Open store"}
          </button>
        </div>
      </div>

      <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
        <h3 className="text-base font-extrabold text-text">
          Branch information
        </h3>
        <p className="mt-1 text-xs text-muted">
          Read-only details configured with the store catalog.
        </p>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">
              Branch
            </dt>
            <dd className="mt-0.5 font-semibold text-text">{branch.name}</dd>
            <dd className="text-muted">{branch.address}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">
              Hours
            </dt>
            <dd className="mt-0.5 font-semibold text-text">{branch.hours}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">
              Phone
            </dt>
            <dd className="mt-0.5 font-semibold text-text">{branch.phone}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">
              WhatsApp
            </dt>
            <dd className="mt-0.5 font-semibold text-text">
              {branch.whatsapp}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">
              Estimated order time
            </dt>
            <dd className="mt-0.5 font-semibold text-text">
              {store.estimatedTimeMin}&ndash;{store.estimatedTimeMax} minutes
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">
              Currency &amp; sample price
            </dt>
            <dd className="mt-0.5 font-semibold text-text">
              {store.currency.code} &middot; 650 shown as{" "}
              {formatPrice(650)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
