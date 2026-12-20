"use client";

import { useState, type FormEvent } from "react";
import { useFormatPrice } from "@/hooks/useFormatPrice";

type OrderType = "DELIVERY" | "PICKUP";

interface CheckoutFormProps {
  subtotal: number;
  onBack: () => void;
  onPlaced: (orderNumber: string, total: number) => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  address?: string;
}

export default function CheckoutForm({
  subtotal,
  onBack,
  onPlaced,
}: CheckoutFormProps) {
  const formatPrice = useFormatPrice();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("DELIVERY");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/[\s-]/g, "");
    const cleanAddress = address.trim();

    if (!cleanName) nextErrors.name = "Please enter your name.";
    else if (cleanName.length > 80) {
      nextErrors.name = "Name must be 80 characters or fewer.";
    }

    if (!/^\d{10,15}$/.test(cleanPhone)) {
      nextErrors.phone = "Enter a valid phone number with 10 to 15 digits.";
    }

    if (orderType === "DELIVERY" && cleanAddress.length < 5) {
      nextErrors.address = "Please enter your delivery address.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const now = new Date();
    const datePart = [
      String(now.getFullYear()).slice(-2),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("");
    const suffix = Math.random()
      .toString(36)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .padEnd(4, "X")
      .slice(0, 4);
    onPlaced(`FB-${datePart}-${suffix}`, subtotal);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-text">
              Guest checkout
            </h2>
            <p className="text-sm text-muted">
              No account needed. Pay cash on delivery or pickup.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill border border-border px-3 text-xs font-bold text-muted transition hover:bg-surface-muted hover:text-text"
          >
            Back to cart
          </button>
        </div>

        <form id="guest-checkout-form" onSubmit={handleSubmit} noValidate>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="checkout-name"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Full name
              </label>
              <input
                id="checkout-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Ayesha Khan"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "checkout-name-error" : undefined}
                className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
              {errors.name ? (
                <p
                  id="checkout-name-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Phone number
              </label>
              <input
                id="checkout-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="03001234567"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone ? "checkout-phone-error" : undefined
                }
                className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
              {errors.phone ? (
                <p
                  id="checkout-phone-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {errors.phone}
                </p>
              ) : null}
            </div>

            <fieldset>
              <legend className="mb-1.5 text-sm font-bold text-text">
                How would you like your order?
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(["DELIVERY", "PICKUP"] as const).map((type) => {
                  const selected = orderType === type;
                  return (
                    <label
                      key={type}
                      className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border px-3 text-sm font-bold transition ${
                        selected
                          ? "border-accent bg-accent/5 text-accent"
                          : "border-border bg-surface text-muted hover:bg-surface-muted"
                      }`}
                    >
                      <input
                        type="radio"
                        name="orderType"
                        value={type}
                        checked={selected}
                        onChange={() => setOrderType(type)}
                        className="h-4 w-4 accent-accent"
                      />
                      {type === "DELIVERY" ? "Delivery" : "Pickup"}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {orderType === "DELIVERY" ? (
              <div>
                <label
                  htmlFor="checkout-address"
                  className="mb-1.5 block text-sm font-bold text-text"
                >
                  Delivery address
                </label>
                <textarea
                  id="checkout-address"
                  name="address"
                  rows={3}
                  autoComplete="street-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="House, street, area, city"
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={
                    errors.address ? "checkout-address-error" : undefined
                  }
                  className="w-full resize-none rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
                {errors.address ? (
                  <p
                    id="checkout-address-error"
                    className="mt-1 text-xs font-semibold text-danger"
                  >
                    {errors.address}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="rounded-card bg-surface-muted p-3 text-sm text-muted">
                Pickup your order from FastBite Gulberg. We&apos;ll have it
                ready for you.
              </p>
            )}
          </div>
        </form>
      </div>

      <div className="border-t border-border bg-surface p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-muted">Order total</span>
          <span className="font-black text-text">{formatPrice(subtotal)}</span>
        </div>
        <button
          type="submit"
          form="guest-checkout-form"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
        >
          Place Order &middot; {formatPrice(subtotal)}
        </button>
      </div>
    </div>
  );
}
