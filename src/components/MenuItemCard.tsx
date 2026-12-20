"use client";

import Image from "next/image";
import { useFormatPrice } from "@/hooks/useFormatPrice";
import type { MenuItem } from "@/types";

interface MenuItemCardProps {
  item: MenuItem;
  customizable: boolean;
  onCustomize: (item: MenuItem) => void;
  onAdd: (item: MenuItem) => void;
}

export default function MenuItemCard({
  item,
  customizable,
  onCustomize,
  onAdd,
}: MenuItemCardProps) {
  const formatPrice = useFormatPrice();

  return (
    <article className="group flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
        <Image
          src={item.imageUrl}
          alt={item.name}
          width={640}
          height={480}
          unoptimized
          className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
            item.isAvailable ? "" : "opacity-55 grayscale"
          }`}
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {item.isDeal ? (
            <span className="rounded-pill bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-foreground">
              Deal
            </span>
          ) : null}
          {item.isFeatured ? (
            <span className="rounded-pill bg-surface/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-text shadow-sm">
              Popular
            </span>
          ) : null}
        </div>
        {!item.isAvailable ? (
          <span className="absolute right-3 top-3 rounded-pill bg-text px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-foreground">
            Out of Stock
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-base font-extrabold tracking-tight text-text">
          {item.name}
        </h3>
        <p className="line-clamp-2 text-sm text-muted">{item.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="text-lg font-black text-text">
            {formatPrice(item.basePrice)}
          </p>
          {!item.isAvailable ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded-pill border border-border bg-surface-muted px-4 text-sm font-bold text-muted"
            >
              Out of Stock
            </button>
          ) : customizable ? (
            <button
              type="button"
              onClick={() => onCustomize(item)}
              className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-4 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
            >
              Customize
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-4 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
            >
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
