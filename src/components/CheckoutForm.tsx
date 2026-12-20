"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useCatalogData } from "@/context/CatalogContext";
import { useFormatPrice } from "@/hooks/useFormatPrice";
import { ApiError } from "@/lib/api";
import { validatePromoCode } from "@/services/catalog";
import { createOrder } from "@/services/orders";
import type { Order, OrderLineCreate, OrderType } from "@/types";

interface CheckoutFormProps {
  lines: OrderLineCreate[];
  subtotal: number;
  onBack: () => void;
  onPlaced: (order: Order) => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  deliveryArea?: string;
  address?: string;
}

export default function CheckoutForm({
  lines,
  subtotal,
  onBack,
  onPlaced,
}: CheckoutFormProps) {
  const { store, deliveryAreas } = useCatalogData();
  const formatPrice = useFormatPrice();
  const activeAreas = useMemo(
    () => deliveryAreas.filter((area) => area.isActive),
    [deliveryAreas],
  );

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("DELIVERY");
  const [deliveryAreaId, setDeliveryAreaId] = useState(
    activeAreas[0]?.id ?? "",
  );
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [promoNotice, setPromoNotice] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoChecking, setPromoChecking] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const storeClosed = !store.isOpen;
  const selectedArea = activeAreas.find((area) => area.id === deliveryAreaId);
  const deliveryFee =
    orderType === "DELIVERY" ? (selectedArea?.deliveryFee ?? 0) : 0;
  const discount = appliedPromo?.discount ?? 0;
  const previewTotal = Math.max(0, subtotal + deliveryFee - discount);

  function handlePromoInputChange(value: string) {
    setPromoInput(value);
    if (appliedPromo) {
      setAppliedPromo(null);
      setPromoNotice(null);
    }
    setPromoError(null);
  }

  async function handleApplyPromo() {
    const code = promoInput.trim();
    if (!code) {
      setAppliedPromo(null);
      setPromoNotice(null);
      setPromoError("Enter a promo code.");
      return;
    }
    setPromoChecking(true);
    setPromoError(null);
    setPromoNotice(null);
    try {
      const result = await validatePromoCode(code, subtotal);
      if (result.valid) {
        setAppliedPromo({ code: result.code, discount: result.discount });
        setPromoInput(result.code);
        setPromoNotice(result.message || "Promo code applied.");
      } else {
        setAppliedPromo(null);
        setPromoError(result.message || "That promo code is not valid.");
      }
    } catch (error) {
      setAppliedPromo(null);
      setPromoError(
        error instanceof ApiError
          ? error.message
          : "Could not validate the promo code. Please try again.",
      );
    } finally {
      setPromoChecking(false);
    }
  }

  function handleRemovePromo() {
    setAppliedPromo(null);
    setPromoNotice(null);
    setPromoError(null);
    setPromoInput("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || storeClosed) return;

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

    if (orderType === "DELIVERY") {
      if (!deliveryAreaId || !selectedArea) {
        nextErrors.deliveryArea = "Choose your delivery area.";
      }
      if (cleanAddress.length < 5) {
        nextErrors.address = "Please enter your delivery address.";
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (lines.length === 0) {
      setSubmitError("Your cart is empty. Add something from the menu first.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await createOrder({
        customerName: cleanName,
        customerPhone: cleanPhone,
        orderType,
        deliveryAreaId:
          orderType === "DELIVERY" ? (selectedArea?.id ?? null) : null,
        address: orderType === "DELIVERY" ? cleanAddress : null,
        notes: notes.trim(),
        promoCode: appliedPromo?.code ?? null,
        items: lines,
      });
      onPlaced(order);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : "We couldn't place your order right now. Please try again.",
      );
      setSubmitting(false);
    }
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
            disabled={submitting}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill border border-border px-3 text-xs font-bold text-muted transition hover:bg-surface-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
          >
            Back to cart
          </button>
        </div>

        {storeClosed ? (
          <p
            role="alert"
            className="rounded-card border border-border bg-danger-soft p-3 text-sm font-semibold text-danger"
          >
            We&apos;re currently closed and not accepting orders. Please come
            back during opening hours ({store.branch.hours}).
          </p>
        ) : null}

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
              <>
                <div>
                  <label
                    htmlFor="checkout-area"
                    className="mb-1.5 block text-sm font-bold text-text"
                  >
                    Delivery area
                  </label>
                  <select
                    id="checkout-area"
                    name="deliveryAreaId"
                    value={deliveryAreaId}
                    onChange={(event) => setDeliveryAreaId(event.target.value)}
                    aria-invalid={Boolean(errors.deliveryArea)}
                    aria-describedby={
                      errors.deliveryArea ? "checkout-area-error" : undefined
                    }
                    className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                  >
                    <option value="" disabled>
                      Select your area
                    </option>
                    {activeAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.areaName} (+{formatPrice(area.deliveryFee)})
                      </option>
                    ))}
                  </select>
                  {errors.deliveryArea ? (
                    <p
                      id="checkout-area-error"
                      className="mt-1 text-xs font-semibold text-danger"
                    >
                      {errors.deliveryArea}
                    </p>
                  ) : null}
                </div>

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
              </>
            ) : (
              <p className="rounded-card bg-surface-muted p-3 text-sm text-muted">
                Pickup your order from {store.branch.name}. We&apos;ll have it
                ready for you.
              </p>
            )}

            <div>
              <label
                htmlFor="checkout-notes"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Order notes <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea
                id="checkout-notes"
                name="notes"
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={500}
                placeholder="Anything the kitchen or rider should know?"
                className="w-full resize-none rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text placeholder:text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-promo"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Promo code <span className="font-normal text-muted">(optional)</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="checkout-promo"
                  name="promoCode"
                  type="text"
                  value={promoInput}
                  onChange={(event) => handlePromoInputChange(event.target.value)}
                  placeholder="e.g. SAVE10"
                  aria-invalid={Boolean(promoError)}
                  aria-describedby={
                    promoError
                      ? "checkout-promo-error"
                      : promoNotice
                        ? "checkout-promo-notice"
                        : undefined
                  }
                  className="min-h-11 min-w-0 flex-1 rounded-control border border-border bg-surface px-3 text-sm uppercase text-text placeholder:normal-case placeholder:text-muted/70 focus:border-accent focus:outline-none"
                />
                {appliedPromo ? (
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill border border-border px-4 text-xs font-bold text-muted transition hover:bg-surface-muted hover:text-text"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleApplyPromo()}
                    disabled={promoChecking}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-pill border border-border px-4 text-xs font-bold text-text transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {promoChecking ? "Checking..." : "Apply"}
                  </button>
                )}
              </div>
              {promoError ? (
                <p
                  id="checkout-promo-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {promoError}
                </p>
              ) : null}
              {promoNotice && appliedPromo ? (
                <p
                  id="checkout-promo-notice"
                  className="mt-1 text-xs font-semibold text-success"
                >
                  {promoNotice}
                </p>
              ) : null}
            </div>
          </div>
        </form>
      </div>

      <div className="border-t border-border bg-surface p-4 sm:p-5">
        <div className="mb-3 space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted">Subtotal</span>
            <span className="font-semibold text-text">
              {formatPrice(subtotal)}
            </span>
          </div>
          {orderType === "DELIVERY" ? (
            <div className="flex items-center justify-between">
              <span className="text-muted">Delivery fee</span>
              <span className="font-semibold text-text">
                {selectedArea ? formatPrice(deliveryFee) : "Select area"}
              </span>
            </div>
          ) : null}
          {appliedPromo && discount > 0 ? (
            <div className="flex items-center justify-between text-success">
              <span>Discount ({appliedPromo.code})</span>
              <span className="font-semibold">-{formatPrice(discount)}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between border-t border-border pt-1.5">
            <span className="font-bold text-text">Order total</span>
            <span className="text-base font-black text-text">
              {formatPrice(previewTotal)}
            </span>
          </div>
        </div>

        {submitError ? (
          <p
            role="alert"
            className="mb-3 rounded-card border border-border bg-danger-soft p-3 text-xs font-semibold text-danger"
          >
            {submitError}
          </p>
        ) : null}

        <button
          type="submit"
          form="guest-checkout-form"
          disabled={submitting || storeClosed}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
        >
          {storeClosed
            ? "Store is closed"
            : submitting
              ? "Placing order..."
              : `Place Order · ${formatPrice(previewTotal)}`}
        </button>
      </div>
    </div>
  );
}
