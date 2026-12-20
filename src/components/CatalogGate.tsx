"use client";

import { useCatalog } from "@/context/CatalogContext";

export default function CatalogGate({ children }: { children: React.ReactNode }) {
  const { status, error, isFallback, refresh, catalog } = useCatalog();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <div
          aria-hidden="true"
          className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-accent"
        />
        <p role="status" className="text-sm font-semibold text-muted">
          Loading the FastBite menu&hellip;
        </p>
      </div>
    );
  }

  if (status === "error" || !catalog) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-2xl font-black text-danger">
          !
        </div>
        <h1 className="text-2xl font-black tracking-tight text-text">
          We couldn&apos;t load the menu
        </h1>
        <p className="max-w-md text-sm text-muted">
          {error ??
            "The FastBite service is unavailable right now. Please try again in a moment."}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      {isFallback ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-border bg-surface-muted px-4 py-2 text-center text-xs font-semibold text-muted"
        >
          <span>
            Live menu unavailable&mdash;showing local demo data for development.
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-bold text-accent underline underline-offset-2 hover:text-accent-strong"
          >
            Retry
          </button>
        </div>
      ) : null}
      {children}
    </>
  );
}
