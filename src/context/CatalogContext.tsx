"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fallbackCatalog } from "@/data";
import { ApiError, isApiUnavailable } from "@/lib/api";
import { fetchCatalog } from "@/services/catalog";
import type {
  CatalogData,
  ItemOption,
  ItemOptionGroup,
  MenuItem,
} from "@/types";

export type CatalogStatus = "loading" | "ready" | "error";

interface CatalogContextValue {
  catalog: CatalogData | null;
  status: CatalogStatus;
  error: string | null;
  isFallback: boolean;
  refresh: () => Promise<void>;
  getOptionGroupsForItem: (menuItemId: string) => ItemOptionGroup[];
  getOptionsForGroup: (groupId: string) => ItemOption[];
  featuredDeal: MenuItem | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [status, setStatus] = useState<CatalogStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const requestSeq = useRef(0);

  const loadCatalog = useCallback(async () => {
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;

    try {
      const nextCatalog = await fetchCatalog();
      if (seq !== requestSeq.current) return;
      setCatalog(nextCatalog);
      setIsFallback(false);
      setError(null);
      setStatus("ready");
    } catch (err) {
      if (seq !== requestSeq.current) return;
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to load the menu right now. Please try again.";

      if (process.env.NODE_ENV === "development" && isApiUnavailable(err)) {
        setCatalog(fallbackCatalog);
        setIsFallback(true);
        setError(message);
        setStatus("ready");
        return;
      }

      setError(message);
      setStatus("error");
    }
  }, []);

  const refresh = useCallback(async () => {
    setStatus("loading");
    setError(null);
    await loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadCatalog();
    });
    return () => {
      requestSeq.current += 1;
    };
  }, [loadCatalog]);

  const optionGroupsByItem = useMemo(() => {
    const map = new Map<string, ItemOptionGroup[]>();
    for (const group of catalog?.optionGroups ?? []) {
      const existing = map.get(group.menuItemId);
      if (existing) existing.push(group);
      else map.set(group.menuItemId, [group]);
    }
    return map;
  }, [catalog]);

  const optionsByGroup = useMemo(() => {
    const map = new Map<string, ItemOption[]>();
    for (const option of catalog?.options ?? []) {
      const existing = map.get(option.groupId);
      if (existing) existing.push(option);
      else map.set(option.groupId, [option]);
    }
    return map;
  }, [catalog]);

  const getOptionGroupsForItem = useCallback(
    (menuItemId: string) => optionGroupsByItem.get(menuItemId) ?? [],
    [optionGroupsByItem],
  );

  const getOptionsForGroup = useCallback(
    (groupId: string) => optionsByGroup.get(groupId) ?? [],
    [optionsByGroup],
  );

  const featuredDeal = useMemo(() => {
    const items = catalog?.menuItems ?? [];
    return (
      items.find((item) => item.isDeal && item.isFeatured) ??
      items.find((item) => item.isDeal)
    );
  }, [catalog]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      catalog,
      status,
      error,
      isFallback,
      refresh,
      getOptionGroupsForItem,
      getOptionsForGroup,
      featuredDeal,
    }),
    [
      catalog,
      status,
      error,
      isFallback,
      refresh,
      getOptionGroupsForItem,
      getOptionsForGroup,
      featuredDeal,
    ],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used inside a CatalogProvider.");
  }
  return context;
}

export function useCatalogData(): CatalogData {
  const { catalog } = useCatalog();
  if (!catalog) {
    throw new Error("Catalog data is not ready yet.");
  }
  return catalog;
}
