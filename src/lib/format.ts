import type { StoreConfig } from "@/types";

export function formatPrice(
  amount: number,
  currency: StoreConfig["currency"],
): string {
  const value = new Intl.NumberFormat(currency.locale, {
    minimumFractionDigits: currency.fractionDigits,
    maximumFractionDigits: currency.fractionDigits,
  }).format(amount);
  return `${currency.symbol} ${value}`;
}
