"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useCart } from "@/context/CartContext";
import { useCatalog } from "@/context/CatalogContext";
import { useModalFocus } from "@/hooks/useModalFocus";
import { useFormatPrice } from "@/hooks/useFormatPrice";
import type {
  ItemOption,
  ItemOptionGroup,
  MenuItem,
  SelectedOption,
} from "@/types";

interface CustomizeModalProps {
  item: MenuItem;
  onClose: () => void;
}

export default function CustomizeModal({ item, onClose }: CustomizeModalProps) {
  const { addItem, openCart } = useCart();
  const { getOptionGroupsForItem, getOptionsForGroup } = useCatalog();
  const formatPrice = useFormatPrice();
  const [quantity, setQuantity] = useState(1);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModalFocus(true, panelRef, closeRef, onClose);

  const groups = useMemo(
    () => getOptionGroupsForItem(item.id),
    [getOptionGroupsForItem, item.id],
  );

  const optionsByGroup = useMemo(() => {
    const map: Record<string, ItemOption[]> = {};
    for (const group of groups) {
      map[group.id] = getOptionsForGroup(group.id);
    }
    return map;
  }, [getOptionsForGroup, groups]);

  const [selections, setSelections] = useState<Record<string, string[]>>(() => {
    const defaults: Record<string, string[]> = {};
    for (const group of groups) {
      if (!group.isRequired) continue;
      const firstOption = optionsByGroup[group.id]?.[0];
      if (firstOption) defaults[group.id] = [firstOption.id];
    }
    return defaults;
  });

  const selectedOptions = useMemo<SelectedOption[]>(() => {
    const result: SelectedOption[] = [];
    for (const group of groups) {
      const chosen = selections[group.id] ?? [];
      const groupOptions = optionsByGroup[group.id] ?? [];
      for (const option of groupOptions) {
        if (!chosen.includes(option.id)) continue;
        result.push({
          groupId: group.id,
          groupName: group.name,
          optionId: option.id,
          label: option.label,
          priceModifier: option.priceModifier,
        });
      }
    }
    return result;
  }, [groups, optionsByGroup, selections]);

  const hasMissingRequired = groups.some(
    (group) => group.isRequired && (selections[group.id]?.length ?? 0) === 0,
  );

  const unitPrice =
    item.basePrice +
    selectedOptions.reduce((sum, option) => sum + option.priceModifier, 0);
  const total = unitPrice * quantity;

  function toggleOption(group: ItemOptionGroup, optionId: string) {
    setSelections((current) => {
      const chosen = current[group.id] ?? [];
      if (group.allowMultiple) {
        const next = chosen.includes(optionId)
          ? chosen.filter((id) => id !== optionId)
          : [...chosen, optionId];
        return { ...current, [group.id]: next };
      }
      return {
        ...current,
        [group.id]:
          chosen.includes(optionId) && !group.isRequired ? [] : [optionId],
      };
    });
  }

  function handleAddToCart() {
    if (hasMissingRequired || !item.isAvailable) return;
    addItem(item, selectedOptions, quantity);
    onClose();
    openCart();
  }

  return (
    <div
      className="fixed inset-0 z-[var(--z-index-dialog)] flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
    >
      <button
        type="button"
        aria-label="Close customization"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-text/50 backdrop-blur-[2px]"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-dialog bg-surface shadow-dialog outline-none sm:rounded-dialog"
      >
        <div className="flex items-center gap-3 border-b border-border p-4 sm:p-5">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-control bg-surface-muted">
            <Image
              src={item.imageUrl}
              alt={item.name}
              width={128}
              height={128}
              unoptimized
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="customize-title"
              className="truncate text-lg font-extrabold tracking-tight text-text"
            >
              {item.name}
            </h2>
            <p className="text-sm text-muted">
              Base price {formatPrice(item.basePrice)}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close customization"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-lg font-bold text-muted transition hover:bg-surface-muted hover:text-text"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          <p className="text-sm text-muted">{item.description}</p>

          {groups.length === 0 ? (
            <p className="rounded-card bg-surface-muted p-4 text-sm text-muted">
              This item comes just as it is. Choose your quantity and add it to
              your cart.
            </p>
          ) : null}

          {groups.map((group) => {
            const groupOptions = optionsByGroup[group.id] ?? [];
            const chosen = selections[group.id] ?? [];
            return (
              <fieldset
                key={group.id}
                className="rounded-card border border-border bg-background/60 p-3.5"
              >
                <legend className="flex w-full items-center justify-between gap-2 px-1 text-sm font-bold text-text">
                  <span>{group.name}</span>
                  <span
                    className={`rounded-pill px-2 py-0.5 text-[11px] font-bold ${
                      group.isRequired
                        ? "bg-accent/10 text-accent"
                        : "bg-surface-muted text-muted"
                    }`}
                  >
                    {group.isRequired ? "Required" : "Optional"}
                  </span>
                </legend>
                <div className="mt-2 grid gap-1.5">
                  {groupOptions.map((option) => {
                    const isSelected = chosen.includes(option.id);
                    return (
                      <label
                        key={option.id}
                        className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control border px-3 py-2 text-sm transition ${
                          isSelected
                            ? "border-accent bg-accent/5"
                            : "border-transparent hover:bg-surface-muted"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type={group.allowMultiple ? "checkbox" : "radio"}
                            name={group.id}
                            checked={isSelected}
                            onChange={() => toggleOption(group, option.id)}
                            className="h-4 w-4 accent-accent"
                          />
                          <span className="font-medium text-text">
                            {option.label}
                          </span>
                        </span>
                        <span className="whitespace-nowrap text-xs font-semibold text-muted">
                          {option.priceModifier > 0
                            ? `+${formatPrice(option.priceModifier)}`
                            : "Included"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="border-t border-border bg-surface p-4 sm:p-5">
          {hasMissingRequired ? (
            <p className="mb-2 text-xs font-semibold text-danger">
              Choose all required options to continue.
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                aria-label="Decrease quantity"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-lg font-bold text-text transition hover:bg-surface-muted"
              >
                &minus;
              </button>
              <span
                className="min-w-8 text-center text-sm font-bold text-text"
                aria-live="polite"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.min(99, value + 1))}
                aria-label="Increase quantity"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-lg font-bold text-text transition hover:bg-surface-muted"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={hasMissingRequired || !item.isAvailable}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-pill bg-accent px-4 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add to Cart &middot; {formatPrice(total)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
