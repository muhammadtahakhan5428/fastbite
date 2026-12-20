"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { MenuItem, SelectedOption } from "@/types";

const STORAGE_KEY = "fastbite:cart:v1";

export interface CartItem {
  key: string;
  itemId: string;
  name: string;
  imageUrl: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  selectedOptions: SelectedOption[];
}

interface StoredCart {
  version: 1;
  items: CartItem[];
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  hydrated: boolean;
  addItem: (
    item: MenuItem,
    selectedOptions: SelectedOption[],
    quantity: number,
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function clampQuantity(quantity: number): number {
  return Math.min(99, Math.max(1, Math.trunc(quantity) || 1));
}

function isSelectedOption(value: unknown): value is SelectedOption {
  if (typeof value !== "object" || value === null) return false;
  const option = value as Record<string, unknown>;
  return (
    typeof option.groupId === "string" &&
    typeof option.groupName === "string" &&
    typeof option.optionId === "string" &&
    typeof option.label === "string" &&
    typeof option.priceModifier === "number"
  );
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.key === "string" &&
    typeof item.itemId === "string" &&
    typeof item.name === "string" &&
    typeof item.imageUrl === "string" &&
    typeof item.basePrice === "number" &&
    typeof item.unitPrice === "number" &&
    typeof item.quantity === "number" &&
    Array.isArray(item.selectedOptions) &&
    item.selectedOptions.every(isSelectedOption)
  );
}

function loadStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return [];
    const stored = parsed as Partial<StoredCart>;
    if (stored.version !== 1 || !Array.isArray(stored.items)) return [];
    return stored.items
      .filter(isCartItem)
      .map((item) => ({ ...item, quantity: clampQuantity(item.quantity) }));
  } catch {
    return [];
  }
}

function lineKey(itemId: string, selectedOptions: SelectedOption[]): string {
  const optionIds = selectedOptions
    .map((option) => option.optionId)
    .sort()
    .join(",");
  return `${itemId}::${optionIds}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setItems(loadStoredCart());
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      const payload: StoredCart = { version: 1, items };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage can be unavailable (private mode/quota); the in-memory cart still works.
    }
  }, [items, hydrated]);

  const addItem = useCallback(
    (
      item: MenuItem,
      selectedOptions: SelectedOption[],
      quantity: number,
    ) => {
      if (!item.isAvailable) return;
      const safeQuantity = clampQuantity(quantity);
      const sortedOptions = [...selectedOptions].sort((a, b) =>
        a.optionId.localeCompare(b.optionId),
      );
      const key = lineKey(item.id, sortedOptions);
      const unitPrice =
        item.basePrice +
        sortedOptions.reduce((sum, option) => sum + option.priceModifier, 0);

      setItems((current) => {
        const existing = current.find((line) => line.key === key);
        if (existing) {
          return current.map((line) =>
            line.key === key
              ? { ...line, quantity: clampQuantity(line.quantity + safeQuantity) }
              : line,
          );
        }
        return [
          ...current,
          {
            key,
            itemId: item.id,
            name: item.name,
            imageUrl: item.imageUrl,
            basePrice: item.basePrice,
            unitPrice,
            quantity: safeQuantity,
            selectedOptions: sortedOptions,
          },
        ];
      });
    },
    [],
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) =>
            line.key === key
              ? { ...line, quantity: clampQuantity(quantity) }
              : line,
          ),
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((line) => line.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const { itemCount, subtotal } = useMemo(
    () => ({
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: items.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0,
      ),
    }),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      isCartOpen,
      hydrated,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      openCart,
      closeCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      isCartOpen,
      hydrated,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      openCart,
      closeCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside a CartProvider.");
  }
  return context;
}
