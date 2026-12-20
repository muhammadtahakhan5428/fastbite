"use client";

import { useMemo, useState } from "react";
import CustomizeModal from "@/components/CustomizeModal";
import MenuItemCard from "@/components/MenuItemCard";
import { useCart } from "@/context/CartContext";
import { useCatalogData } from "@/context/CatalogContext";
import type { MenuItem } from "@/types";

export default function MenuBrowser() {
  const [activeCategoryId, setActiveCategoryId] = useState("all");
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const { addItem, openCart } = useCart();
  const { categories, menuItems, optionGroups } = useCatalogData();

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );

  const customizableIds = useMemo(
    () => new Set(optionGroups.map((group) => group.menuItemId)),
    [optionGroups],
  );

  const visibleItems = useMemo(
    () =>
      activeCategoryId === "all"
        ? menuItems
        : menuItems.filter((item) => item.categoryId === activeCategoryId),
    [activeCategoryId, menuItems],
  );

  function handleQuickAdd(item: MenuItem) {
    addItem(item, [], 1);
    openCart();
  }

  return (
    <section
      id="menu"
      className="mx-auto w-full max-w-content scroll-mt-20 px-4 py-12 sm:px-6"
    >
      <div className="mb-6 flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Menu
        </p>
        <h2 className="text-2xl font-black tracking-tight text-text sm:text-3xl">
          What are you craving?
        </h2>
        <p className="max-w-2xl text-sm text-muted sm:text-base">
          Pick a category, customize your favourites, and we&apos;ll get the
          kitchen started.
        </p>
      </div>

      <div className="sticky top-16 z-30 -mx-4 mb-6 border-y border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-pill sm:border sm:px-3">
        <div
          className="flex gap-2 overflow-x-auto pb-0.5"
          aria-label="Filter menu by category"
        >
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            aria-pressed={activeCategoryId === "all"}
            className={`min-h-11 shrink-0 rounded-pill px-4 text-sm font-semibold transition ${
              activeCategoryId === "all"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "bg-surface-muted text-muted hover:bg-border hover:text-text"
            }`}
          >
            All
          </button>
          {sortedCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategoryId(category.id)}
              aria-pressed={activeCategoryId === category.id}
              className={`min-h-11 shrink-0 rounded-pill px-4 text-sm font-semibold transition ${
                activeCategoryId === category.id
                  ? "bg-accent text-accent-foreground shadow-sm"
                  : "bg-surface-muted text-muted hover:bg-border hover:text-text"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-card border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-bold text-text">No items in this category yet.</p>
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
          >
            Show all items
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <MenuItemCard
              key={item.id}
              item={item}
              customizable={customizableIds.has(item.id)}
              onCustomize={setSelectedItem}
              onAdd={handleQuickAdd}
            />
          ))}
        </div>
      )}

      {selectedItem ? (
        <CustomizeModal
          key={selectedItem.id}
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      ) : null}
    </section>
  );
}
