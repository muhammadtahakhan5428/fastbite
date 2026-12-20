import categoriesData from "./categories.json";
import deliveryAreasData from "./delivery-areas.json";
import menuItemsData from "./menu-items.json";
import optionGroupsData from "./option-groups.json";
import optionsData from "./options.json";
import reviewsData from "./reviews.json";
import storeData from "./store.json";
import type {
  CatalogData,
  Category,
  DeliveryArea,
  ItemOption,
  ItemOptionGroup,
  MenuItem,
  Review,
  StoreConfig,
} from "@/types";

export const categories = categoriesData as Category[];
export const menuItems = menuItemsData as MenuItem[];
export const optionGroups = optionGroupsData as ItemOptionGroup[];
export const options = optionsData as ItemOption[];
export const storeConfig = storeData as StoreConfig;
export const deliveryAreas = deliveryAreasData as DeliveryArea[];
export const reviews = reviewsData as Review[];

/**
 * Local catalog used only as a development fallback when the FastAPI backend
 * cannot be reached. Production catalog data comes from Neon Postgres via
 * `/api/catalog`.
 */
export const fallbackCatalog: CatalogData = {
  categories,
  menuItems,
  optionGroups,
  options,
  store: storeConfig,
  deliveryAreas,
  reviews,
};

export const getOptionGroupsForItem = (menuItemId: string): ItemOptionGroup[] =>
  optionGroups.filter((group) => group.menuItemId === menuItemId);

export const getOptionsForGroup = (groupId: string): ItemOption[] =>
  options.filter((option) => option.groupId === groupId);

export const featuredDeal: MenuItem | undefined =
  menuItems.find((item) => item.isDeal && item.isFeatured) ??
  menuItems.find((item) => item.isDeal);
