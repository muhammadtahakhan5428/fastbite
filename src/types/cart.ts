import type { MenuItem } from "./menu";

export type OrderType = "DELIVERY" | "PICKUP";

export interface SelectedOption {
  groupId: string;
  groupName: string;
  optionId: string;
  label: string;
  priceModifier: number;
}

export interface PersistedCartLine {
  menuItemId: string;
  optionIds: string[];
  quantity: number;
  specialInstructions: string;
}

export interface PersistedCart {
  version: 1;
  lines: PersistedCartLine[];
  promoCode: string | null;
}

export interface CartLine {
  lineId: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  quantity: number;
  basePrice: number;
  selectedOptions: SelectedOption[];
  unitPrice: number;
  lineTotal: number;
  specialInstructions: string;
  isAvailable: boolean;
}

export interface CartState {
  hydrated: boolean;
  lines: CartLine[];
  promoCode: string | null;
  orderType: OrderType;
  deliveryAreaId: string | null;
}

export type CartAction =
  | { type: "HYDRATE"; payload: PersistedCart | null }
  | {
      type: "ADD_ITEM";
      item: MenuItem;
      selectedOptions: SelectedOption[];
      quantity: number;
      specialInstructions: string;
    }
  | { type: "UPDATE_QUANTITY"; lineId: string; quantity: number }
  | { type: "REMOVE_LINE"; lineId: string }
  | { type: "CLEAR_CART" }
  | { type: "APPLY_PROMO"; code: string | null }
  | { type: "SET_ORDER_TYPE"; orderType: OrderType }
  | { type: "SET_DELIVERY_AREA"; deliveryAreaId: string | null };
