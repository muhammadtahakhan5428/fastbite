import type { OrderType } from "./cart";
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

export interface OrderLineCreate {
  menuItemId: string;
  optionIds: string[];
  quantity: number;
  specialInstructions?: string;
}

export interface OrderCreatePayload {
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAreaId?: string | null;
  address?: string | null;
  notes?: string;
  promoCode?: string | null;
  items: OrderLineCreate[];
}
