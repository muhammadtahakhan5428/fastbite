"use client";

import Link from "next/link";
import { useCatalogData } from "@/context/CatalogContext";

export default function Footer() {
  const { store } = useCatalogData();

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-content flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-base font-extrabold tracking-tight text-text">
            FastBite
          </p>
          <p className="mt-1">{store.branch.name}</p>
          <p>{store.branch.address}</p>
        </div>
        <div className="sm:text-right">
          <p>{store.branch.hours}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1 sm:justify-end">
            Call us:{" "}
            <a
              href={`tel:${store.branch.phone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline"
            >
              {store.branch.phone}
            </a>
          </p>
          <p className="mt-1">Cash on delivery or pickup.</p>
          <p className="mt-1 flex sm:justify-end">
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline"
            >
              Contact us
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
