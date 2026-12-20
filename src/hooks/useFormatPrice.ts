"use client";

import { useCallback } from "react";
import { useCatalog } from "@/context/CatalogContext";
import { fallbackCatalog } from "@/data";
import { formatPrice as formatWithCurrency } from "@/lib/format";

export function useFormatPrice(): (amount: number) => string {
  const { catalog } = useCatalog();
  const currency = catalog?.store.currency ?? fallbackCatalog.store.currency;
  return useCallback(
    (amount: number) => formatWithCurrency(amount, currency),
    [currency],
  );
}
