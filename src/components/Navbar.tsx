"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const { itemCount, openCart } = useCart();

  return (
    <header className="sticky top-0 z-[var(--z-index-header)] border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 text-xl font-extrabold tracking-tight text-text"
          aria-label="FastBite home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-sm font-black text-accent-foreground">
            FB
          </span>
          FastBite
        </Link>

        <nav
          className="hidden items-center gap-1 text-sm font-semibold text-muted sm:flex"
          aria-label="Primary"
        >
          <Link
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 transition-colors hover:bg-surface-muted hover:text-text"
            href="/#menu"
          >
            Menu
          </Link>
          <Link
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 transition-colors hover:bg-surface-muted hover:text-text"
            href="/#deal"
          >
            Today&apos;s deal
          </Link>
          <Link
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 transition-colors hover:bg-surface-muted hover:text-text"
            href="/contact"
          >
            Contact
          </Link>
        </nav>

        <button
          type="button"
          onClick={openCart}
          className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-border bg-surface px-4 text-sm font-semibold text-text shadow-sm transition hover:border-accent/50 hover:text-accent"
          aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <circle cx="9" cy="20" r="1" />
            <circle cx="19" cy="20" r="1" />
            <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 1-.8L21 8H6" />
          </svg>
          <span className="hidden sm:inline">Cart</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">
            {itemCount}
          </span>
        </button>
      </div>
    </header>
  );
}
