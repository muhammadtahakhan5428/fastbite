import { storeConfig } from "@/data";

const currency = storeConfig.currency;

export function formatPrice(amount: number): string {
  const value = new Intl.NumberFormat(currency.locale, {
    minimumFractionDigits: currency.fractionDigits,
    maximumFractionDigits: currency.fractionDigits,
  }).format(amount);
  return `${currency.symbol} ${value}`;
}
