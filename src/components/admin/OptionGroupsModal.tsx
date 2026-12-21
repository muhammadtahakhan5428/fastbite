"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useModalFocus } from "@/hooks/useModalFocus";
import { ApiError } from "@/lib/api";
import {
  createAdminOption,
  createAdminOptionGroup,
  deleteAdminOption,
  deleteAdminOptionGroup,
  updateAdminOption,
  updateAdminOptionGroup,
} from "@/services/admin";
import type {
  AdminCatalogUpdater,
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

function validateOptionFields(label: string, price: string) {
  const errors: { label?: string; price?: string } = {};
  const cleanLabel = label.trim();
  const cleanPrice = price.trim();
  if (!cleanLabel) {
    errors.label = "Option label is required.";
  } else if (cleanLabel.length > 140) {
    errors.label = "Option label must be 140 characters or fewer.";
  }
  if (!cleanPrice) {
    errors.price = "Enter a price modifier (use 0 for no extra charge).";
  } else if (!/^\d+$/.test(cleanPrice)) {
    errors.price = "Use a whole number of 0 or more.";
  } else if (!Number.isSafeInteger(Number(cleanPrice))) {
    errors.price = "This price modifier is too large.";
  }
  return errors;
}

interface OptionGroupsModalProps {
  item: MenuItem;
  optionGroups: ItemOptionGroup[];
  options: ItemOption[];
  token: string;
  formatPrice: (amount: number) => string;
  updateCatalog: AdminCatalogUpdater;
  onUnauthorized: () => void;
  onClose: () => void;
}

export default function OptionGroupsModal({
  item,
  optionGroups,
  options,
  token,
  formatPrice,
  updateCatalog,
  onUnauthorized,
  onClose,
}: OptionGroupsModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModalFocus(true, panelRef, closeRef, onClose);

  const groups = useMemo(
    () => optionGroups.filter((group) => group.menuItemId === item.id),
    [optionGroups, item.id],
  );
  const optionsByGroup = useMemo(() => {
    const map = new Map<string, ItemOption[]>();
    for (const option of options) {
      const existing = map.get(option.groupId);
      if (existing) existing.push(option);
      else map.set(option.groupId, [option]);
    }
    return map;
  }, [options]);

  const [newName, setNewName] = useState("");
  const [newRequired, setNewRequired] = useState(false);
  const [newMulti, setNewMulti] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [addingGroup, setAddingGroup] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleAddGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addingGroup) return;
    const cleanName = newName.trim();
    if (!cleanName) {
      setNameError("Group name is required.");
      return;
    }
    if (cleanName.length > 120) {
      setNameError("Group name must be 120 characters or fewer.");
      return;
    }
    setNameError(null);
    setSubmitError(null);
    setNotice(null);
    setAddingGroup(true);
    try {
      const created = await createAdminOptionGroup(token, item.id, {
        name: cleanName,
        isRequired: newRequired,
        allowMultiple: newMulti,
      });
      updateCatalog((current) => ({
        ...current,
        optionGroups: [...current.optionGroups, created],
      }));
      setNewName("");
      setNewRequired(false);
      setNewMulti(false);
      setNotice(`Option group "${created.name}" added.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : "Unable to add the option group right now. Please try again.",
      );
    } finally {
      setAddingGroup(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-options-title"
      className="fixed inset-0 z-[var(--z-index-dialog)] flex items-end justify-center sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close option groups"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-text/50 backdrop-blur-[2px]"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-dialog bg-surface shadow-dialog outline-none sm:rounded-dialog"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
              Option groups &amp; options
            </p>
            <h2
              id="admin-options-title"
              className="mt-0.5 break-words text-lg font-extrabold tracking-tight text-text"
            >
              {item.name}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Base price {formatPrice(item.basePrice)} &middot; Required groups
              must be chosen by customers before adding to cart.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close option groups"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-lg font-bold text-muted transition hover:bg-surface-muted hover:text-text"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {notice ? (
            <p
              role="status"
              className="rounded-card border border-success/30 bg-success-soft p-3 text-xs font-semibold text-success"
            >
              {notice}
            </p>
          ) : null}

          {groups.length === 0 ? (
            <p className="rounded-card bg-surface-muted p-4 text-sm text-muted">
              No option groups yet. Add one below so customers can customize
              this item.
            </p>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => (
                <OptionGroupCard
                  key={group.id}
                  group={group}
                  options={optionsByGroup.get(group.id) ?? []}
                  token={token}
                  formatPrice={formatPrice}
                  updateCatalog={updateCatalog}
                  onUnauthorized={onUnauthorized}
                />
              ))}
            </div>
          )}

          <section
            aria-labelledby="admin-new-group-heading"
            className="rounded-card border border-border bg-background/60 p-4"
          >
            <h3
              id="admin-new-group-heading"
              className="text-sm font-extrabold text-text"
            >
              Add option group
            </h3>
            <form
              onSubmit={handleAddGroup}
              noValidate
              className="mt-3 space-y-3"
            >
              <div>
                <label
                  htmlFor="admin-new-group-name"
                  className="mb-1.5 block text-sm font-bold text-text"
                >
                  Group name
                </label>
                <input
                  id="admin-new-group-name"
                  name="groupName"
                  type="text"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  maxLength={120}
                  placeholder="e.g. Size"
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={
                    nameError ? "admin-new-group-name-error" : undefined
                  }
                  className={INPUT_CLASS}
                />
                {nameError ? (
                  <p
                    id="admin-new-group-name-error"
                    className="mt-1 text-xs font-semibold text-danger"
                  >
                    {nameError}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                  <input
                    type="checkbox"
                    checked={newRequired}
                    onChange={(event) => setNewRequired(event.target.checked)}
                    className="h-5 w-5 accent-accent"
                  />
                  Required
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                  <input
                    type="checkbox"
                    checked={newMulti}
                    onChange={(event) => setNewMulti(event.target.checked)}
                    className="h-5 w-5 accent-accent"
                  />
                  Allow multiple selections
                </label>
              </div>
              {submitError ? (
                <p
                  role="alert"
                  className="rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
                >
                  {submitError}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={addingGroup}
                className={PRIMARY_BUTTON_CLASS}
              >
                {addingGroup ? "Adding..." : "Add option group"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

interface OptionGroupCardProps {
  group: ItemOptionGroup;
  options: ItemOption[];
  token: string;
  formatPrice: (amount: number) => string;
  updateCatalog: AdminCatalogUpdater;
  onUnauthorized: () => void;
}

function OptionGroupCard({
  group,
  options,
  token,
  formatPrice,
  updateCatalog,
  onUnauthorized,
}: OptionGroupCardProps) {
  const [editingGroup, setEditingGroup] = useState(false);
  const [groupName, setGroupName] = useState(group.name);
  const [groupRequired, setGroupRequired] = useState(group.isRequired);
  const [groupMulti, setGroupMulti] = useState(group.allowMultiple);
  const [groupNameError, setGroupNameError] = useState<string | null>(null);
  const [groupActionError, setGroupActionError] = useState<string | null>(null);
  const [savingGroup, setSavingGroup] = useState(false);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);

  const [newLabel, setNewLabel] = useState("");
  const [newPrice, setNewPrice] = useState("0");
  const [newErrors, setNewErrors] = useState<{
    label?: string;
    price?: string;
  }>({});
  const [addOptionError, setAddOptionError] = useState<string | null>(null);
  const [addingOption, setAddingOption] = useState(false);

  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editPrice, setEditPrice] = useState("0");
  const [editErrors, setEditErrors] = useState<{
    label?: string;
    price?: string;
  }>({});
  const [editOptionError, setEditOptionError] = useState<string | null>(null);
  const [savingOption, setSavingOption] = useState(false);
  const [confirmRemoveOptionId, setConfirmRemoveOptionId] = useState<
    string | null
  >(null);
  const [removingOptionId, setRemovingOptionId] = useState<string | null>(null);
  const [optionListError, setOptionListError] = useState<string | null>(null);
  const [optionNotice, setOptionNotice] = useState<string | null>(null);

  function startEditGroup() {
    setGroupName(group.name);
    setGroupRequired(group.isRequired);
    setGroupMulti(group.allowMultiple);
    setGroupNameError(null);
    setGroupActionError(null);
    setConfirmDeleteGroup(false);
    setEditingGroup(true);
  }

  async function handleSaveGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingGroup) return;
    const cleanName = groupName.trim();
    if (!cleanName) {
      setGroupNameError("Group name is required.");
      return;
    }
    setGroupNameError(null);
    setGroupActionError(null);
    setSavingGroup(true);
    try {
      const updated = await updateAdminOptionGroup(token, group.id, {
        name: cleanName,
        isRequired: groupRequired,
        allowMultiple: groupMulti,
      });
      updateCatalog((current) => ({
        ...current,
        optionGroups: current.optionGroups.map((entry) =>
          entry.id === updated.id ? updated : entry,
        ),
      }));
      setEditingGroup(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setGroupActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to update this option group right now. Please try again.",
      );
    } finally {
      setSavingGroup(false);
    }
  }

  async function handleDeleteGroup() {
    if (deletingGroup) return;
    setDeletingGroup(true);
    setGroupActionError(null);
    try {
      await deleteAdminOptionGroup(token, group.id);
      updateCatalog((current) => ({
        ...current,
        optionGroups: current.optionGroups.filter(
          (entry) => entry.id !== group.id,
        ),
        options: current.options.filter((option) => option.groupId !== group.id),
      }));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setConfirmDeleteGroup(false);
      setGroupActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to remove this option group right now. Please try again.",
      );
    } finally {
      setDeletingGroup(false);
    }
  }

  async function handleAddOption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addingOption) return;
    const errors = validateOptionFields(newLabel, newPrice);
    setNewErrors(errors);
    setAddOptionError(null);
    setOptionNotice(null);
    if (Object.keys(errors).length > 0) return;
    setAddingOption(true);
    try {
      const created = await createAdminOption(token, group.id, {
        label: newLabel.trim(),
        priceModifier: Number(newPrice.trim()),
      });
      updateCatalog((current) => ({
        ...current,
        options: [...current.options, created],
      }));
      setNewLabel("");
      setNewPrice("0");
      setNewErrors({});
      setOptionNotice(`Option "${created.label}" added.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setAddOptionError(
        error instanceof ApiError
          ? error.message
          : "Unable to add this option right now. Please try again.",
      );
    } finally {
      setAddingOption(false);
    }
  }

  function startEditOption(option: ItemOption) {
    setEditingOptionId(option.id);
    setEditLabel(option.label);
    setEditPrice(String(option.priceModifier));
    setEditErrors({});
    setEditOptionError(null);
    setOptionListError(null);
    setOptionNotice(null);
    setConfirmRemoveOptionId(null);
  }

  async function handleSaveOption(
    event: FormEvent<HTMLFormElement>,
    optionId: string,
  ) {
    event.preventDefault();
    if (savingOption) return;
    const errors = validateOptionFields(editLabel, editPrice);
    setEditErrors(errors);
    setEditOptionError(null);
    if (Object.keys(errors).length > 0) return;
    setSavingOption(true);
    try {
      const updated = await updateAdminOption(token, optionId, {
        label: editLabel.trim(),
        priceModifier: Number(editPrice.trim()),
      });
      updateCatalog((current) => ({
        ...current,
        options: current.options.map((option) =>
          option.id === updated.id ? updated : option,
        ),
      }));
      setEditingOptionId(null);
      setOptionNotice(`Option "${updated.label}" updated.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setEditOptionError(
        error instanceof ApiError
          ? error.message
          : "Unable to update this option right now. Please try again.",
      );
    } finally {
      setSavingOption(false);
    }
  }

  async function handleDeleteOption(option: ItemOption) {
    if (removingOptionId) return;
    setRemovingOptionId(option.id);
    setOptionListError(null);
    setOptionNotice(null);
    try {
      await deleteAdminOption(token, option.id);
      updateCatalog((current) => ({
        ...current,
        options: current.options.filter((entry) => entry.id !== option.id),
      }));
      if (editingOptionId === option.id) setEditingOptionId(null);
      setConfirmRemoveOptionId(null);
      setOptionNotice(`Option "${option.label}" removed.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setConfirmRemoveOptionId(null);
      setOptionListError(
        error instanceof ApiError
          ? error.message
          : "Unable to remove this option right now. Please try again.",
      );
    } finally {
      setRemovingOptionId(null);
    }
  }

  return (
    <article className="rounded-card border border-border bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editingGroup ? (
            <form onSubmit={handleSaveGroup} noValidate className="space-y-3">
              <div>
                <label
                  htmlFor={`admin-group-name-${group.id}`}
                  className="mb-1.5 block text-sm font-bold text-text"
                >
                  Group name
                </label>
                <input
                  id={`admin-group-name-${group.id}`}
                  type="text"
                  value={groupName}
                  onChange={(event) => setGroupName(event.target.value)}
                  maxLength={120}
                  aria-invalid={Boolean(groupNameError)}
                  aria-describedby={
                    groupNameError
                      ? `admin-group-name-error-${group.id}`
                      : undefined
                  }
                  className={INPUT_CLASS}
                />
                {groupNameError ? (
                  <p
                    id={`admin-group-name-error-${group.id}`}
                    className="mt-1 text-xs font-semibold text-danger"
                  >
                    {groupNameError}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                  <input
                    type="checkbox"
                    checked={groupRequired}
                    onChange={(event) =>
                      setGroupRequired(event.target.checked)
                    }
                    className="h-5 w-5 accent-accent"
                  />
                  Required
                </label>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-text">
                  <input
                    type="checkbox"
                    checked={groupMulti}
                    onChange={(event) => setGroupMulti(event.target.checked)}
                    className="h-5 w-5 accent-accent"
                  />
                  Allow multiple selections
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={savingGroup}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  {savingGroup ? "Saving..." : "Save group"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroup(false);
                    setGroupNameError(null);
                  }}
                  disabled={savingGroup}
                  className={SECONDARY_BUTTON_CLASS}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold text-text">
                  {group.name}
                </h3>
                <span
                  className={`rounded-pill px-2.5 py-1 text-[11px] font-bold ${
                    group.isRequired
                      ? "bg-accent/10 text-accent"
                      : "bg-surface-muted text-muted"
                  }`}
                >
                  {group.isRequired ? "Required" : "Optional"}
                </span>
                <span className="rounded-pill bg-surface-muted px-2.5 py-1 text-[11px] font-bold text-muted">
                  {group.allowMultiple ? "Multiple choice" : "Single choice"}
                </span>
              </div>
            </>
          )}
        </div>

        {!editingGroup ? (
          confirmDeleteGroup ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-danger">
                Remove group and its options?
              </span>
              <button
                type="button"
                onClick={() => void handleDeleteGroup()}
                disabled={deletingGroup}
                className={DANGER_SOLID_BUTTON_CLASS}
              >
                {deletingGroup ? "Removing..." : "Confirm remove"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteGroup(false)}
                disabled={deletingGroup}
                className={SECONDARY_BUTTON_CLASS}
              >
                Keep
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={startEditGroup}
                className={SECONDARY_BUTTON_CLASS}
              >
                Edit group
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupActionError(null);
                  setConfirmDeleteGroup(true);
                }}
                className={DANGER_BUTTON_CLASS}
              >
                Remove group
              </button>
            </div>
          )
        ) : null}
      </div>

      {groupActionError ? (
        <p
          role="alert"
          className="mt-3 rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
        >
          {groupActionError}
        </p>
      ) : null}

      <div className="mt-4">
        <h4 className="text-xs font-bold uppercase tracking-wide text-muted">
          Options ({options.length})
        </h4>
        {optionNotice ? (
          <p
            role="status"
            className="mt-2 rounded-control border border-success/30 bg-success-soft p-2.5 text-xs font-semibold text-success"
          >
            {optionNotice}
          </p>
        ) : null}
        {optionListError ? (
          <p
            role="alert"
            className="mt-2 rounded-control border border-danger/30 bg-danger-soft p-2.5 text-xs font-semibold text-danger"
          >
            {optionListError}
          </p>
        ) : null}

        {options.length === 0 ? (
          <p className="mt-2 rounded-control bg-surface-muted p-3 text-sm text-muted">
            No options in this group yet.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border rounded-control border border-border">
            {options.map((option) => (
              <li key={option.id} className="p-3">
                {editingOptionId === option.id ? (
                  <form
                    onSubmit={(event) => void handleSaveOption(event, option.id)}
                    noValidate
                    className="space-y-3"
                  >
                    <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                      <div>
                        <label
                          htmlFor={`admin-option-edit-label-${option.id}`}
                          className="mb-1.5 block text-xs font-bold text-text"
                        >
                          Label
                        </label>
                        <input
                          id={`admin-option-edit-label-${option.id}`}
                          type="text"
                          value={editLabel}
                          onChange={(event) => setEditLabel(event.target.value)}
                          maxLength={140}
                          aria-invalid={Boolean(editErrors.label)}
                          aria-describedby={
                            editErrors.label
                              ? `admin-option-edit-label-error-${option.id}`
                              : undefined
                          }
                          className={INPUT_CLASS}
                        />
                        {editErrors.label ? (
                          <p
                            id={`admin-option-edit-label-error-${option.id}`}
                            className="mt-1 text-xs font-semibold text-danger"
                          >
                            {editErrors.label}
                          </p>
                        ) : null}
                      </div>
                      <div>
                        <label
                          htmlFor={`admin-option-edit-price-${option.id}`}
                          className="mb-1.5 block text-xs font-bold text-text"
                        >
                          Price modifier (Rs)
                        </label>
                        <input
                          id={`admin-option-edit-price-${option.id}`}
                          type="text"
                          inputMode="numeric"
                          value={editPrice}
                          onChange={(event) => setEditPrice(event.target.value)}
                          maxLength={9}
                          aria-invalid={Boolean(editErrors.price)}
                          aria-describedby={
                            editErrors.price
                              ? `admin-option-edit-price-error-${option.id}`
                              : undefined
                          }
                          className={INPUT_CLASS}
                        />
                        {editErrors.price ? (
                          <p
                            id={`admin-option-edit-price-error-${option.id}`}
                            className="mt-1 text-xs font-semibold text-danger"
                          >
                            {editErrors.price}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    {editOptionError ? (
                      <p
                        role="alert"
                        className="rounded-control border border-danger/30 bg-danger-soft p-2.5 text-xs font-semibold text-danger"
                      >
                        {editOptionError}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={savingOption}
                        className={PRIMARY_BUTTON_CLASS}
                      >
                        {savingOption ? "Saving..." : "Save option"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingOptionId(null)}
                        disabled={savingOption}
                        className={SECONDARY_BUTTON_CLASS}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : confirmRemoveOptionId === option.id ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-text">
                      Remove option{" "}
                      <span className="font-bold">{option.label}</span>?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDeleteOption(option)}
                        disabled={removingOptionId === option.id}
                        className={DANGER_SOLID_BUTTON_CLASS}
                      >
                        {removingOptionId === option.id
                          ? "Removing..."
                          : "Confirm remove"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveOptionId(null)}
                        disabled={removingOptionId === option.id}
                        className={SECONDARY_BUTTON_CLASS}
                      >
                        Keep
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-text">
                        {option.label}
                      </p>
                      <p className="text-xs text-muted">
                        {option.priceModifier > 0
                          ? `+${formatPrice(option.priceModifier)}`
                          : "No extra charge"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEditOption(option)}
                        disabled={removingOptionId !== null}
                        className={SECONDARY_BUTTON_CLASS}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRemoveOptionId(option.id);
                          setOptionListError(null);
                          setOptionNotice(null);
                        }}
                        disabled={removingOptionId !== null}
                        className={DANGER_BUTTON_CLASS}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={handleAddOption}
          noValidate
          className="mt-3 space-y-3 rounded-control border border-dashed border-border bg-background/60 p-3"
        >
          <h4 className="text-xs font-bold uppercase tracking-wide text-muted">
            Add option
          </h4>
          <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
            <div>
              <label
                htmlFor={`admin-option-new-label-${group.id}`}
                className="mb-1.5 block text-xs font-bold text-text"
              >
                Option label
              </label>
              <input
                id={`admin-option-new-label-${group.id}`}
                type="text"
                value={newLabel}
                onChange={(event) => setNewLabel(event.target.value)}
                maxLength={140}
                placeholder="e.g. Large"
                aria-invalid={Boolean(newErrors.label)}
                aria-describedby={
                  newErrors.label
                    ? `admin-option-new-label-error-${group.id}`
                    : undefined
                }
                className={INPUT_CLASS}
              />
              {newErrors.label ? (
                <p
                  id={`admin-option-new-label-error-${group.id}`}
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {newErrors.label}
                </p>
              ) : null}
            </div>
            <div>
              <label
                htmlFor={`admin-option-new-price-${group.id}`}
                className="mb-1.5 block text-xs font-bold text-text"
              >
                Price modifier (Rs)
              </label>
              <input
                id={`admin-option-new-price-${group.id}`}
                type="text"
                inputMode="numeric"
                value={newPrice}
                onChange={(event) => setNewPrice(event.target.value)}
                maxLength={9}
                aria-invalid={Boolean(newErrors.price)}
                aria-describedby={
                  newErrors.price
                    ? `admin-option-new-price-error-${group.id}`
                    : undefined
                }
                className={INPUT_CLASS}
              />
              {newErrors.price ? (
                <p
                  id={`admin-option-new-price-error-${group.id}`}
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {newErrors.price}
                </p>
              ) : null}
            </div>
          </div>
          {addOptionError ? (
            <p
              role="alert"
              className="rounded-control border border-danger/30 bg-danger-soft p-2.5 text-xs font-semibold text-danger"
            >
              {addOptionError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={addingOption}
            className={PRIMARY_BUTTON_CLASS}
          >
            {addingOption ? "Adding..." : "Add option"}
          </button>
        </form>
      </div>
    </article>
  );
}
