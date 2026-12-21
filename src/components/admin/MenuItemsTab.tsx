"use client";

import { useMemo, useState, type FormEvent } from "react";
import OptionGroupsModal from "@/components/admin/OptionGroupsModal";
import { ApiError } from "@/lib/api";
import {
  createAdminMenuItem,
  deleteAdminMenuItem,
  updateAdminMenuItem,
} from "@/services/admin";
import type {
  AdminCatalogUpdater,
  AdminMenuItemPayload,
  Category,
  ItemOption,
  ItemOptionGroup,
  MenuItem,
} from "@/types";

const INPUT_CLASS =
  "min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none";
const PRIMARY_BUTTON_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-5 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY_BUTTON_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-4 text-sm font-bold text-text transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50";
const DANGER_BUTTON_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-pill border border-danger/40 bg-surface px-4 text-sm font-bold text-danger transition hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50";
const DANGER_SOLID_BUTTON_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-pill bg-danger px-4 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50";

type EditorState =
  | { mode: "create" }
  | { mode: "edit"; itemId: string }
  | null;

interface MenuItemFieldErrors {
  name?: string;
  description?: string;
  categoryId?: string;
  basePrice?: string;
  imageUrl?: string;
}

interface MenuItemsTabProps {
  categories: Category[];
  menuItems: MenuItem[];
  optionGroups: ItemOptionGroup[];
  options: ItemOption[];
  token: string;
  formatPrice: (amount: number) => string;
  updateCatalog: AdminCatalogUpdater;
  onUnauthorized: () => void;
}

export default function MenuItemsTab({
  categories,
  menuItems,
  optionGroups,
  options,
  token,
  formatPrice,
  updateCatalog,
  onUnauthorized,
}: MenuItemsTabProps) {
  const [editor, setEditor] = useState<EditorState>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/food/burger.svg");
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isDeal, setIsDeal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<MenuItemFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [optionsItemId, setOptionsItemId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories) map.set(category.id, category.name);
    return map;
  }, [categories]);

  const groupCountByItem = useMemo(() => {
    const map = new Map<string, number>();
    for (const group of optionGroups) {
      map.set(group.menuItemId, (map.get(group.menuItemId) ?? 0) + 1);
    }
    return map;
  }, [optionGroups]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return menuItems
      .filter((item) => {
        if (categoryFilter !== "ALL" && item.categoryId !== categoryFilter) {
          return false;
        }
        if (!query) return true;
        return (
          item.name.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [menuItems, search, categoryFilter]);

  const optionsItem =
    (optionsItemId &&
      menuItems.find((item) => item.id === optionsItemId)) ||
    null;

  function openCreate() {
    setEditor({ mode: "create" });
    setName("");
    setDescription("");
    setCategoryId(categories[0]?.id ?? "");
    setPriceInput("");
    setImageUrl("/images/food/burger.svg");
    setIsAvailable(true);
    setIsFeatured(false);
    setIsDeal(false);
    setFieldErrors({});
    setSubmitError(null);
    setNotice(null);
    setActionError(null);
    setConfirmRemoveId(null);
  }

  function openEdit(item: MenuItem) {
    setEditor({ mode: "edit", itemId: item.id });
    setName(item.name);
    setDescription(item.description);
    setCategoryId(item.categoryId);
    setPriceInput(String(item.basePrice));
    setImageUrl(item.imageUrl);
    setIsAvailable(item.isAvailable);
    setIsFeatured(item.isFeatured);
    setIsDeal(item.isDeal);
    setFieldErrors({});
    setSubmitError(null);
    setNotice(null);
    setActionError(null);
    setConfirmRemoveId(null);
  }

  function closeEditor() {
    if (saving) return;
    setEditor(null);
    setFieldErrors({});
    setSubmitError(null);
  }

  function validate(): MenuItemFieldErrors {
    const errors: MenuItemFieldErrors = {};
    const cleanName = name.trim();
    if (!cleanName) {
      errors.name = "Item name is required.";
    } else if (cleanName.length > 160) {
      errors.name = "Item name must be 160 characters or fewer.";
    }
    if (description.trim().length > 2000) {
      errors.description = "Description must be 2000 characters or fewer.";
    }
    if (
      !categoryId ||
      !categories.some((category) => category.id === categoryId)
    ) {
      errors.categoryId = "Choose a valid menu category.";
    }
    const cleanPrice = priceInput.trim();
    if (!cleanPrice) {
      errors.basePrice = "Enter a base price.";
    } else if (!/^\d+$/.test(cleanPrice)) {
      errors.basePrice =
        "Enter a whole-number price of 0 or more (for example 650).";
    } else if (!Number.isSafeInteger(Number(cleanPrice))) {
      errors.basePrice = "This base price is too large.";
    }
    const cleanImage = imageUrl.trim();
    if (!cleanImage) {
      errors.imageUrl = "Enter an image URL or path.";
    } else if (cleanImage.length > 500) {
      errors.imageUrl = "Image URL must be 500 characters or fewer.";
    }
    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !editor) return;
    const errors = validate();
    setFieldErrors(errors);
    setSubmitError(null);
    setNotice(null);
    setActionError(null);
    if (Object.keys(errors).length > 0) return;

    const payload: AdminMenuItemPayload = {
      categoryId,
      name: name.trim(),
      description: description.trim(),
      basePrice: Number(priceInput.trim()),
      imageUrl: imageUrl.trim(),
      isAvailable,
      isFeatured,
      isDeal,
    };

    setSaving(true);
    try {
      if (editor.mode === "create") {
        const created = await createAdminMenuItem(token, payload);
        updateCatalog((current) => ({
          ...current,
          menuItems: [...current.menuItems, created],
        }));
        setNotice(`"${created.name}" was added to the menu.`);
      } else {
        const updated = await updateAdminMenuItem(
          token,
          editor.itemId,
          payload,
        );
        updateCatalog((current) => ({
          ...current,
          menuItems: current.menuItems.map((item) =>
            item.id === updated.id ? updated : item,
          ),
        }));
        setNotice(`"${updated.name}" was updated.`);
      }
      setEditor(null);
      setFieldErrors({});
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : "Unable to save this menu item right now. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(item: MenuItem) {
    if (togglingId) return;
    setTogglingId(item.id);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await updateAdminMenuItem(token, item.id, {
        isAvailable: !item.isAvailable,
      });
      updateCatalog((current) => ({
        ...current,
        menuItems: current.menuItems.map((entry) =>
          entry.id === updated.id ? updated : entry,
        ),
      }));
      if (editor?.mode === "edit" && editor.itemId === updated.id) {
        setIsAvailable(updated.isAvailable);
      }
      setNotice(
        `"${updated.name}" is now ${
          updated.isAvailable ? "in stock" : "out of stock"
        }.`,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to update availability right now. Please try again.",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleRemove(item: MenuItem) {
    if (removingId) return;
    setRemovingId(item.id);
    setActionError(null);
    setNotice(null);
    try {
      await deleteAdminMenuItem(token, item.id);
      updateCatalog((current) => {
        const removedGroupIds = new Set(
          current.optionGroups
            .filter((group) => group.menuItemId === item.id)
            .map((group) => group.id),
        );
        return {
          ...current,
          menuItems: current.menuItems.filter(
            (entry) => entry.id !== item.id,
          ),
          optionGroups: current.optionGroups.filter(
            (group) => group.menuItemId !== item.id,
          ),
          options: current.options.filter(
            (option) => !removedGroupIds.has(option.groupId),
          ),
        };
      });
      if (editor?.mode === "edit" && editor.itemId === item.id) {
        setEditor(null);
      }
      if (optionsItemId === item.id) {
        setOptionsItemId(null);
      }
      setConfirmRemoveId(null);
      setNotice(`"${item.name}" was removed from the customer menu.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setConfirmRemoveId(null);
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to remove this menu item right now. Please try again.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  const filtersActive = search.trim().length > 0 || categoryFilter !== "ALL";

  return (
    <section aria-labelledby="admin-menu-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="admin-menu-heading"
            className="text-xl font-black tracking-tight text-text"
          >
            Menu Items
          </h2>
          <p className="mt-1 text-sm text-muted">
            Add dishes, update prices, manage option groups, and mark items in
            or out of stock.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={PRIMARY_BUTTON_CLASS}
        >
          Add item
        </button>
      </div>

      {notice ? (
        <p
          role="status"
          className="rounded-card border border-success/30 bg-success-soft p-3 text-sm font-semibold text-success"
        >
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="rounded-card border border-danger/30 bg-danger-soft p-3 text-sm font-semibold text-danger"
        >
          {actionError}
        </p>
      ) : null}

      {editor ? (
        <section
          aria-labelledby="admin-item-form-title"
          className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
        >
          <h3
            id="admin-item-form-title"
            className="text-base font-extrabold text-text"
          >
            {editor.mode === "create" ? "Add menu item" : "Edit menu item"}
          </h3>
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-4 grid gap-4 sm:grid-cols-2"
          >
            <div>
              <label
                htmlFor="admin-item-name"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Name
              </label>
              <input
                id="admin-item-name"
                name="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={160}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "admin-item-name-error" : undefined
                }
                className={INPUT_CLASS}
              />
              {fieldErrors.name ? (
                <p
                  id="admin-item-name-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="admin-item-category"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Category
              </label>
              <select
                id="admin-item-category"
                name="categoryId"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                aria-invalid={Boolean(fieldErrors.categoryId)}
                aria-describedby={
                  fieldErrors.categoryId
                    ? "admin-item-category-error"
                    : undefined
                }
                className={INPUT_CLASS}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId ? (
                <p
                  id="admin-item-category-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {fieldErrors.categoryId}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="admin-item-description"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Description
              </label>
              <textarea
                id="admin-item-description"
                name="description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={
                  fieldErrors.description
                    ? "admin-item-description-error"
                    : undefined
                }
                className="w-full resize-y rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text focus:border-accent focus:outline-none"
              />
              {fieldErrors.description ? (
                <p
                  id="admin-item-description-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {fieldErrors.description}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="admin-item-price"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Base price (Rs)
              </label>
              <input
                id="admin-item-price"
                name="basePrice"
                type="text"
                inputMode="numeric"
                value={priceInput}
                onChange={(event) => setPriceInput(event.target.value)}
                maxLength={9}
                aria-invalid={Boolean(fieldErrors.basePrice)}
                aria-describedby={
                  fieldErrors.basePrice
                    ? "admin-item-price-error"
                    : "admin-item-price-hint"
                }
                className={INPUT_CLASS}
              />
              <p
                id="admin-item-price-hint"
                className="mt-1 text-xs text-muted"
              >
                Whole number in Rs (0 or more), for example 650.
              </p>
              {fieldErrors.basePrice ? (
                <p
                  id="admin-item-price-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {fieldErrors.basePrice}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="admin-item-image"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Image URL or path
              </label>
              <input
                id="admin-item-image"
                name="imageUrl"
                type="text"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                maxLength={500}
                aria-invalid={Boolean(fieldErrors.imageUrl)}
                aria-describedby={
                  fieldErrors.imageUrl ? "admin-item-image-error" : undefined
                }
                className={INPUT_CLASS}
              />
              {fieldErrors.imageUrl ? (
                <p
                  id="admin-item-image-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {fieldErrors.imageUrl}
                </p>
              ) : null}
            </div>

            <div className="grid gap-2 sm:col-span-2 sm:grid-cols-3">
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                <input
                  id="admin-item-available"
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(event) => setIsAvailable(event.target.checked)}
                  className="h-5 w-5 accent-accent"
                />
                In stock
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                <input
                  id="admin-item-featured"
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(event) => setIsFeatured(event.target.checked)}
                  className="h-5 w-5 accent-accent"
                />
                Featured
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                <input
                  id="admin-item-deal"
                  type="checkbox"
                  checked={isDeal}
                  onChange={(event) => setIsDeal(event.target.checked)}
                  className="h-5 w-5 accent-accent"
                />
                Deal
              </label>
            </div>

            {submitError ? (
              <p
                role="alert"
                className="rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger sm:col-span-2"
              >
                {submitError}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className={PRIMARY_BUTTON_CLASS}
              >
                {saving
                  ? "Saving..."
                  : editor.mode === "create"
                    ? "Add item"
                    : "Save changes"}
              </button>
              <button
                type="button"
                onClick={closeEditor}
                disabled={saving}
                className={SECONDARY_BUTTON_CLASS}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {menuItems.length > 0 ? (
        <>
          <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
            <div>
              <label
                htmlFor="admin-menu-search"
                className="mb-1.5 block text-xs font-bold text-muted"
              >
                Search items
              </label>
              <input
                id="admin-menu-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or description"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="admin-menu-category-filter"
                className="mb-1.5 block text-xs font-bold text-muted"
              >
                Filter by category
              </label>
              <select
                id="admin-menu-category-filter"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className={INPUT_CLASS}
              >
                <option value="ALL">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Showing {filteredItems.length} of {menuItems.length}{" "}
              {menuItems.length === 1 ? "item" : "items"}
            </p>
            {filtersActive ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("ALL");
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-pill border border-border bg-surface px-4 text-xs font-bold text-text transition hover:bg-surface-muted"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      {menuItems.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center shadow-card">
          <h3 className="text-lg font-extrabold text-text">
            No menu items yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Add your first menu item so customers can start ordering.
          </p>
          {!editor ? (
            <button
              type="button"
              onClick={openCreate}
              className={`${PRIMARY_BUTTON_CLASS} mt-4`}
            >
              Add your first item
            </button>
          ) : null}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center shadow-card">
          <h3 className="text-lg font-extrabold text-text">
            No items match your filters
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Try a different search term or category, or clear the filters to
            see every item.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategoryFilter("ALL");
            }}
            className={`${PRIMARY_BUTTON_CLASS} mt-4`}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {filteredItems.map((item) => {
            const groupCount = groupCountByItem.get(item.id) ?? 0;
            const isRemoving = removingId === item.id;
            return (
              <li
                key={item.id}
                className="rounded-card border border-border bg-surface p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-text">
                        {item.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-bold ${
                          item.isAvailable
                            ? "bg-success-soft text-success"
                            : "bg-danger-soft text-danger"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.isAvailable ? "bg-success" : "bg-danger"
                          }`}
                        />
                        {item.isAvailable ? "In stock" : "Out of stock"}
                      </span>
                      {item.isFeatured ? (
                        <span className="rounded-pill bg-surface-muted px-2.5 py-1 text-[11px] font-bold text-muted">
                          Featured
                        </span>
                      ) : null}
                      {item.isDeal ? (
                        <span className="rounded-pill bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
                          Deal
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-muted">
                      {categoryNames.get(item.categoryId) ?? "Uncategorised"}{" "}
                      &middot; {formatPrice(item.basePrice)}
                    </p>
                    {item.description ? (
                      <p className="mt-1.5 text-sm text-muted">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleAvailability(item)}
                    disabled={togglingId === item.id}
                    className={SECONDARY_BUTTON_CLASS}
                  >
                    {togglingId === item.id
                      ? "Updating..."
                      : item.isAvailable
                        ? "Set out of stock"
                        : "Set in stock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOptionsItemId(item.id)}
                    className={SECONDARY_BUTTON_CLASS}
                  >
                    Options ({groupCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className={SECONDARY_BUTTON_CLASS}
                  >
                    Edit
                  </button>
                  {confirmRemoveId === item.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-danger">
                        Remove from menu?
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRemove(item)}
                        disabled={isRemoving}
                        className={DANGER_SOLID_BUTTON_CLASS}
                      >
                        {isRemoving ? "Removing..." : "Confirm remove"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveId(null)}
                        disabled={isRemoving}
                        className={SECONDARY_BUTTON_CLASS}
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setNotice(null);
                        setConfirmRemoveId(item.id);
                      }}
                      className={DANGER_BUTTON_CLASS}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {optionsItem ? (
        <OptionGroupsModal
          item={optionsItem}
          optionGroups={optionGroups}
          options={options}
          token={token}
          formatPrice={formatPrice}
          updateCatalog={updateCatalog}
          onUnauthorized={onUnauthorized}
          onClose={() => setOptionsItemId(null)}
        />
      ) : null}
    </section>
  );
}
