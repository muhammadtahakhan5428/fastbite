import type { OrderType } from "./cart";

export type OrderStatus =
  | "RECEIVED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderItem {
  menuItemId: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  selectedOptions: Array<{
    groupName: string;
    label: string;
    priceModifier: number;
  }>;
  specialInstructions: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAreaId: string | null;
  deliveryAreaName: string | null;
  address: string | null;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  promoCode: string | null;
  total: number;
  status: OrderStatus;
  estimatedTimeMin: number;
  estimatedTimeMax: number;
  createdAt: string;
}

export interface DeliveryArea {
  id: string;
  areaName: string;
  deliveryFee: number;
  isActive: boolean;
}

export interface StoreConfig {
  isOpen: boolean;
  currency: {
    code: string;
    locale: string;
    symbol: string;
    fractionDigits: number;
  };
  estimatedTimeMin: number;
  estimatedTimeMax: number;
  branch: {
    name: string;
    address: string;
    phone: string;
    whatsapp: string;
    hours: string;
    mapEmbedUrl: string;
  };
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
}
