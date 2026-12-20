import type { Category, ItemOption, ItemOptionGroup, MenuItem } from "./menu";
import type { DeliveryArea, Review, StoreConfig } from "./order";

export interface CatalogData {
  categories: Category[];
  menuItems: MenuItem[];
  optionGroups: ItemOptionGroup[];
  options: ItemOption[];
  store: StoreConfig;
  deliveryAreas: DeliveryArea[];
  reviews: Review[];
}

export interface PromoValidationRequest {
  code: string;
  subtotal: number;
}

export interface PromoValidationResponse {
  valid: boolean;
  code: string;
  reason: string | null;
  discount: number;
  message: string;
}
