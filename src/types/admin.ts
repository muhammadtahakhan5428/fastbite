import type { CatalogData } from "./api";

export type AdminCatalogUpdater = (
  updater: (current: CatalogData) => CatalogData,
) => void;

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AdminUser;
}

export interface AdminSession {
  token: string;
  expiresAt: number;
  user: AdminUser;
}

export type AdminTab = "orders" | "menu" | "areas" | "store";

export interface AdminMenuItemPayload {
  categoryId: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isDeal: boolean;
}

export type AdminMenuItemUpdatePayload = Partial<AdminMenuItemPayload>;

export interface AdminOptionGroupPayload {
  name: string;
  isRequired: boolean;
  allowMultiple: boolean;
}

export type AdminOptionGroupUpdatePayload = Partial<AdminOptionGroupPayload>;

export interface AdminOptionPayload {
  label: string;
  priceModifier: number;
}

export type AdminOptionUpdatePayload = Partial<AdminOptionPayload>;

export interface AdminDeliveryAreaPayload {
  areaName: string;
  deliveryFee: number;
  isActive: boolean;
}

export type AdminDeliveryAreaUpdatePayload =
  Partial<AdminDeliveryAreaPayload>;
