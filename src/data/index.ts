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

const categories = categoriesData as Category[];
const menuItems = menuItemsData as MenuItem[];
const optionGroups = optionGroupsData as ItemOptionGroup[];
const options = optionsData as ItemOption[];
const storeConfig = storeData as StoreConfig;
const deliveryAreas = deliveryAreasData as DeliveryArea[];
const reviews = reviewsData as Review[];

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
