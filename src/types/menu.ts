export interface Category {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isDeal: boolean;
}

export interface ItemOptionGroup {
  id: string;
  menuItemId: string;
  name: string;
  isRequired: boolean;
  allowMultiple: boolean;
}

export interface ItemOption {
  id: string;
  groupId: string;
  label: string;
  priceModifier: number;
}

export interface PromoCode {
  code: string;
  discountType: "PERCENT" | "FIXED";
  value: number;
  minSubtotal: number;
  expiresAt: string;
  isActive: boolean;
}
