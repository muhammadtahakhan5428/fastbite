import { apiFetch } from "@/lib/api";
import type {
  CatalogData,
  DeliveryArea,
  ItemOption,
  ItemOptionGroup,
  MenuItem,
  Order,
  OrderStatus,
  StoreConfig,
} from "@/types";
import type {
  AdminDeliveryAreaPayload,
  AdminDeliveryAreaUpdatePayload,
  AdminLoginRequest,
  AdminMenuItemPayload,
  AdminMenuItemUpdatePayload,
  AdminOptionGroupPayload,
  AdminOptionGroupUpdatePayload,
  AdminOptionPayload,
  AdminOptionUpdatePayload,
  AdminTokenResponse,
  AdminUser,
} from "@/types/admin";

function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export function loginAdmin(
  payload: AdminLoginRequest,
): Promise<AdminTokenResponse> {
  return apiFetch<AdminTokenResponse>("/api/admin/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchAdminMe(
  token: string,
  signal?: AbortSignal,
): Promise<AdminUser> {
  return apiFetch<AdminUser>("/api/admin/me", {
    headers: authHeaders(token),
    signal,
    cache: "no-store",
  });
}

export function fetchAdminCatalog(
  token: string,
  signal?: AbortSignal,
): Promise<CatalogData> {
  return apiFetch<CatalogData>("/api/admin/catalog", {
    headers: authHeaders(token),
    signal,
    cache: "no-store",
  });
}

export function fetchAdminOrders(
  token: string,
  signal?: AbortSignal,
): Promise<Order[]> {
  return apiFetch<Order[]>("/api/admin/orders", {
    headers: authHeaders(token),
    signal,
    cache: "no-store",
  });
}

export function fetchAdminOrder(
  token: string,
  orderNumber: string,
): Promise<Order> {
  return apiFetch<Order>(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
    headers: authHeaders(token),
    cache: "no-store",
  });
}

export function updateAdminOrderStatus(
  token: string,
  orderNumber: string,
  status: OrderStatus,
): Promise<Order> {
  return apiFetch<Order>(
    `/api/admin/orders/${encodeURIComponent(orderNumber)}/status`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify({ status }),
    },
  );
}

export function createAdminMenuItem(
  token: string,
  payload: AdminMenuItemPayload,
): Promise<MenuItem> {
  return apiFetch<MenuItem>("/api/admin/menu-items", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function updateAdminMenuItem(
  token: string,
  itemId: string,
  payload: AdminMenuItemUpdatePayload,
): Promise<MenuItem> {
  return apiFetch<MenuItem>(
    `/api/admin/menu-items/${encodeURIComponent(itemId)}`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteAdminMenuItem(
  token: string,
  itemId: string,
): Promise<void> {
  await apiFetch<null>(`/api/admin/menu-items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export function createAdminOptionGroup(
  token: string,
  itemId: string,
  payload: AdminOptionGroupPayload,
): Promise<ItemOptionGroup> {
  return apiFetch<ItemOptionGroup>(
    `/api/admin/menu-items/${encodeURIComponent(itemId)}/option-groups`,
    {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    },
  );
}

export function updateAdminOptionGroup(
  token: string,
  groupId: string,
  payload: AdminOptionGroupUpdatePayload,
): Promise<ItemOptionGroup> {
  return apiFetch<ItemOptionGroup>(
    `/api/admin/option-groups/${encodeURIComponent(groupId)}`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteAdminOptionGroup(
  token: string,
  groupId: string,
): Promise<void> {
  await apiFetch<null>(
    `/api/admin/option-groups/${encodeURIComponent(groupId)}`,
    {
      method: "DELETE",
      headers: authHeaders(token),
    },
  );
}

export function createAdminOption(
  token: string,
  groupId: string,
  payload: AdminOptionPayload,
): Promise<ItemOption> {
  return apiFetch<ItemOption>(
    `/api/admin/option-groups/${encodeURIComponent(groupId)}/options`,
    {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    },
  );
}

export function updateAdminOption(
  token: string,
  optionId: string,
  payload: AdminOptionUpdatePayload,
): Promise<ItemOption> {
  return apiFetch<ItemOption>(
    `/api/admin/options/${encodeURIComponent(optionId)}`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteAdminOption(
  token: string,
  optionId: string,
): Promise<void> {
  await apiFetch<null>(`/api/admin/options/${encodeURIComponent(optionId)}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export function createAdminDeliveryArea(
  token: string,
  payload: AdminDeliveryAreaPayload,
): Promise<DeliveryArea> {
  return apiFetch<DeliveryArea>("/api/admin/delivery-areas", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function updateAdminDeliveryArea(
  token: string,
  areaId: string,
  payload: AdminDeliveryAreaUpdatePayload,
): Promise<DeliveryArea> {
  return apiFetch<DeliveryArea>(
    `/api/admin/delivery-areas/${encodeURIComponent(areaId)}`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteAdminDeliveryArea(
  token: string,
  areaId: string,
): Promise<void> {
  await apiFetch<null>(
    `/api/admin/delivery-areas/${encodeURIComponent(areaId)}`,
    {
      method: "DELETE",
      headers: authHeaders(token),
    },
  );
}

export function updateAdminStore(
  token: string,
  isOpen: boolean,
): Promise<StoreConfig> {
  return apiFetch<StoreConfig>("/api/admin/store", {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify({ isOpen }),
  });
}
