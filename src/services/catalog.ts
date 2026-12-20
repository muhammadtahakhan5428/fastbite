import { apiFetch } from "@/lib/api";
import type { CatalogData, PromoValidationResponse } from "@/types";

export function fetchCatalog(signal?: AbortSignal): Promise<CatalogData> {
  return apiFetch<CatalogData>("/api/catalog", {
    signal,
    cache: "no-store",
  });
}

export function validatePromoCode(
  code: string,
  subtotal: number,
  signal?: AbortSignal,
): Promise<PromoValidationResponse> {
  return apiFetch<PromoValidationResponse>("/api/promos/validate", {
    method: "POST",
    body: JSON.stringify({ code, subtotal }),
    signal,
  });
}
