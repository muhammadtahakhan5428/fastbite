"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import CheckoutForm from "@/components/CheckoutForm";
import { useCart } from "@/context/CartContext";
import { useCatalogData } from "@/context/CatalogContext";
import { useFormatPrice } from "@/hooks/useFormatPrice";

type CheckoutStep = "cart" | "checkout" | "confirmed";

export default function CartDrawer() {
  const {
    isCartOpen,
    closeCart,
    items,
    itemCount,
    subtotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { store } = useCatalogData();
  const formatPrice = useFormatPrice();
  const [step, setStep] = useState<CheckoutStep>("cart");
  const [confirmed, setConfirmed] = useState<{
    number: string;
    total: number;
  } | null>(null);

  useEffect(() => {
    if (!isCartOpen) {
      setStep("cart");
      setConfirmed(null);
    }
  }, [isCartOpen]);

  useEffect(() => {
    if (!isCartOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeCart();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  function handlePlaced(orderNumber: string, total: number) {
    setConfirmed({ number: orderNumber, total });
    setStep("confirmed");
    clearCart();
  }

  return (
    <div
      className="fixed inset-0 z-[var(--z-index-drawer)] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
    >
      <button
        type="button"
        aria-label="Close cart"
        onClick={closeCart}
        className="absolute inset-0 cursor-default bg-text/50 backdrop-blur-[2px]"
      />

      <aside className="relative flex h-full w-full max-w-md flex-col bg-surface shadow-drawer">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div>
            <h2
              id="cart-title"
              className="text-lg font-extrabold tracking-tight text-text"
            >
              {step === "cart"
                ? "Your cart"
                : step === "checkout"
                  ? "Checkout"
                  : "Order confirmed"}
            </h2>
            {step === "cart" ? (
              <p className="text-xs text-muted">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-xl font-bold text-muted transition hover:bg-surface-muted hover:text-text"
          >
            &times;
          </button>
        </div>

        {step === "cart" && items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted text-2xl">
              &#128717;
            </div>
            <p className="text-lg font-extrabold text-text">
              Your cart is empty
            </p>
            <p className="text-sm text-muted">
              Add something tasty from the menu and it will show up here.
            </p>
            <a
              href="#menu"
              onClick={closeCart}
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
            >
              Browse menu
            </a>
          </div>
        ) : null}

        {step === "cart" && items.length > 0 ? (
          <>
            <ul className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {items.map((line) => {
                const optionLabels = line.selectedOptions
                  .map((option) => option.label)
                  .join(", ");
                return (
                  <li
                    key={line.key}
                    className="flex gap-3 rounded-card border border-border bg-background/50 p-3"
                  >
                    <Image
                      src={line.imageUrl}
                      alt={line.name}
                      width={96}
                      height={96}
                      unoptimized
                      className="h-20 w-20 shrink-0 rounded-control bg-surface-muted object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-extrabold text-text">
                          {line.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeItem(line.key)}
                          aria-label={`Remove ${line.name}`}
                          className="-mr-1 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-bold text-muted transition hover:bg-danger-soft hover:text-danger"
                        >
                          &times;
                        </button>
                      </div>
                      {optionLabels ? (
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">
                          {optionLabels}
                        </p>
                      ) : null}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(line.key, line.quantity - 1)
                            }
                            aria-label={`Decrease quantity for ${line.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-base font-bold text-text transition hover:bg-surface-muted"
                          >
                            &minus;
                          </button>
                          <span
                            className="min-w-7 text-center text-sm font-bold text-text"
                            aria-live="polite"
                          >
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(line.key, line.quantity + 1)
                            }
                            aria-label={`Increase quantity for ${line.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-base font-bold text-text transition hover:bg-surface-muted"
                          >
                            +
                          </button>
                        </div>
                        <p className="whitespace-nowrap text-sm font-black text-text">
                          {formatPrice(line.unitPrice * line.quantity)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-border bg-surface p-4 sm:p-5">
              <div className="mb-1 flex items-center justify-between text-base">
                <span className="font-semibold text-muted">Subtotal</span>
                <span className="font-black text-text">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="mb-3 text-xs text-muted">
                Cash on delivery or pickup. No online payment required.
              </p>
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
              >
                Continue to checkout
              </button>
            </div>
          </>
        ) : null}

        {step === "checkout" ? (
          <CheckoutForm
            subtotal={subtotal}
            onBack={() => setStep("cart")}
            onPlaced={handlePlaced}
          />
        ) : null}

        {step === "confirmed" && confirmed ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-2xl font-black text-success">
              &#10003;
            </div>
            <p className="text-xl font-black text-text">Order confirmed!</p>
            <p className="text-sm text-muted">
              Your order{" "}
              <span className="font-bold text-text">{confirmed.number}</span> has
              been received. Estimated time: {store.estimatedTimeMin}&ndash;
              {store.estimatedTimeMax} minutes.
            </p>
            <p className="text-base font-black text-text">
              Total: {formatPrice(confirmed.total)}
            </p>
            <p className="text-sm text-muted">
              Pay with cash when your order arrives or at pickup.
            </p>
            <button
              type="button"
              onClick={closeCart}
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
            >
              Back to menu
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
