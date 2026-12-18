import categoriesData from "./categories.json";
import menuItemsData from "./menu-items.json";
import optionGroupsData from "./option-groups.json";
import optionsData from "./options.json";
import storeData from "./store.json";
import type {
  Category,
  ItemOption,
  ItemOptionGroup,
  MenuItem,
  StoreConfig,
} from "@/types";

export const categories = categoriesData as Category[];
export const menuItems = menuItemsData as MenuItem[];
export const optionGroups = optionGroupsData as ItemOptionGroup[];
export const options = optionsData as ItemOption[];
export const storeConfig = storeData as StoreConfig;

export function getOptionGroupsForItem(menuItemId: string): ItemOptionGroup[] {
  return optionGroups.filter((group) => group.menuItemId === menuItemId);
}

export function getOptionsForGroup(groupId: string): ItemOption[] {
  return options.filter((option) => option.groupId === groupId);
}

export const featuredDeal: MenuItem | undefined =
  menuItems.find((item) => item.isDeal && item.isFeatured) ??
  menuItems.find((item) => item.isDeal);
