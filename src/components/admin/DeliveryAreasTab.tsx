"use client";

import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import {
  createAdminDeliveryArea,
  deleteAdminDeliveryArea,
  updateAdminDeliveryArea,
} from "@/services/admin";
import type { AdminCatalogUpdater, DeliveryArea } from "@/types";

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
  | { mode: "edit"; areaId: string }
  | null;

interface AreaFieldErrors {
  areaName?: string;
  deliveryFee?: string;
}

interface DeliveryAreasTabProps {
  areas: DeliveryArea[];
  token: string;
  formatPrice: (amount: number) => string;
  updateCatalog: AdminCatalogUpdater;
  onUnauthorized: () => void;
}

export default function DeliveryAreasTab({
  areas,
  token,
  formatPrice,
  updateCatalog,
  onUnauthorized,
}: DeliveryAreasTabProps) {
  const [editor, setEditor] = useState<EditorState>(null);
  const [areaName, setAreaName] = useState("");
  const [feeInput, setFeeInput] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<AreaFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  function openCreate() {
    setEditor({ mode: "create" });
    setAreaName("");
    setFeeInput("");
    setIsActive(true);
    setFieldErrors({});
    setSubmitError(null);
    setNotice(null);
    setActionError(null);
    setConfirmRemoveId(null);
  }

  function openEdit(area: DeliveryArea) {
    setEditor({ mode: "edit", areaId: area.id });
    setAreaName(area.areaName);
    setFeeInput(String(area.deliveryFee));
    setIsActive(area.isActive);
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

  function validate(): AreaFieldErrors {
    const errors: AreaFieldErrors = {};
    const cleanName = areaName.trim();
    if (!cleanName) {
      errors.areaName = "Area name is required.";
    } else if (cleanName.length > 140) {
      errors.areaName = "Area name must be 140 characters or fewer.";
    }
    const cleanFee = feeInput.trim();
    if (!cleanFee) {
      errors.deliveryFee = "Enter a delivery fee.";
    } else if (!/^\d+$/.test(cleanFee)) {
      errors.deliveryFee =
        "Enter a whole-number delivery fee of 0 or more (for example 150).";
    } else if (!Number.isSafeInteger(Number(cleanFee))) {
      errors.deliveryFee = "This delivery fee is too large.";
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

    setSaving(true);
    try {
      if (editor.mode === "create") {
        const created = await createAdminDeliveryArea(token, {
          areaName: areaName.trim(),
          deliveryFee: Number(feeInput.trim()),
          isActive,
        });
        updateCatalog((current) => ({
          ...current,
          deliveryAreas: [...current.deliveryAreas, created],
        }));
        setNotice(`"${created.areaName}" was added.`);
      } else {
        const updated = await updateAdminDeliveryArea(token, editor.areaId, {
          areaName: areaName.trim(),
          deliveryFee: Number(feeInput.trim()),
          isActive,
        });
        updateCatalog((current) => ({
          ...current,
          deliveryAreas: current.deliveryAreas.map((area) =>
            area.id === updated.id ? updated : area,
          ),
        }));
        setNotice(`"${updated.areaName}" was updated.`);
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
          : "Unable to save this delivery area right now. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(area: DeliveryArea) {
    if (togglingId) return;
    setTogglingId(area.id);
    setActionError(null);
    setNotice(null);
    try {
      const updated = await updateAdminDeliveryArea(token, area.id, {
        isActive: !area.isActive,
      });
      updateCatalog((current) => ({
        ...current,
        deliveryAreas: current.deliveryAreas.map((entry) =>
          entry.id === updated.id ? updated : entry,
        ),
      }));
      if (editor?.mode === "edit" && editor.areaId === updated.id) {
        setIsActive(updated.isActive);
      }
      setNotice(
        `"${updated.areaName}" is now ${
          updated.isActive ? "active" : "inactive"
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
          : "Unable to update this delivery area right now. Please try again.",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function handleRemove(area: DeliveryArea) {
    if (removingId) return;
    setRemovingId(area.id);
    setActionError(null);
    setNotice(null);
    try {
      await deleteAdminDeliveryArea(token, area.id);
      updateCatalog((current) => ({
        ...current,
        deliveryAreas: current.deliveryAreas.filter(
          (entry) => entry.id !== area.id,
        ),
      }));
      if (editor?.mode === "edit" && editor.areaId === area.id) {
        setEditor(null);
      }
      setConfirmRemoveId(null);
      setNotice(`"${area.areaName}" was removed.`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onUnauthorized();
        return;
      }
      setConfirmRemoveId(null);
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to remove this delivery area right now. Please try again.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section aria-labelledby="admin-areas-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="admin-areas-heading"
            className="text-xl font-black tracking-tight text-text"
          >
            Delivery Areas
          </h2>
          <p className="mt-1 text-sm text-muted">
            Configure delivery zones and fees. Only active areas appear in the
            customer checkout selector.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={PRIMARY_BUTTON_CLASS}
        >
          Add area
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
          aria-labelledby="admin-area-form-title"
          className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
        >
          <h3
            id="admin-area-form-title"
            className="text-base font-extrabold text-text"
          >
            {editor.mode === "create" ? "Add delivery area" : "Edit delivery area"}
          </h3>
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-4 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-area-name"
                  className="mb-1.5 block text-sm font-bold text-text"
                >
                  Area name
                </label>
                <input
                  id="admin-area-name"
                  name="areaName"
                  type="text"
                  value={areaName}
                  onChange={(event) => setAreaName(event.target.value)}
                  maxLength={140}
                  aria-invalid={Boolean(fieldErrors.areaName)}
                  aria-describedby={
                    fieldErrors.areaName ? "admin-area-name-error" : undefined
                  }
                  className={INPUT_CLASS}
                />
                {fieldErrors.areaName ? (
                  <p
                    id="admin-area-name-error"
                    className="mt-1 text-xs font-semibold text-danger"
                  >
                    {fieldErrors.areaName}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="admin-area-fee"
                  className="mb-1.5 block text-sm font-bold text-text"
                >
                  Delivery fee (Rs)
                </label>
                <input
                  id="admin-area-fee"
                  name="deliveryFee"
                  type="text"
                  inputMode="numeric"
                  value={feeInput}
                  onChange={(event) => setFeeInput(event.target.value)}
                  maxLength={9}
                  aria-invalid={Boolean(fieldErrors.deliveryFee)}
                  aria-describedby={
                    fieldErrors.deliveryFee
                      ? "admin-area-fee-error"
                      : "admin-area-fee-hint"
                  }
                  className={INPUT_CLASS}
                />
                <p id="admin-area-fee-hint" className="mt-1 text-xs text-muted">
                  Whole number in Rs (0 or more), for example 150.
                </p>
                {fieldErrors.deliveryFee ? (
                  <p
                    id="admin-area-fee-error"
                    className="mt-1 text-xs font-semibold text-danger"
                  >
                    {fieldErrors.deliveryFee}
                  </p>
                ) : null}
              </div>
            </div>

            <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-text">
              <input
                id="admin-area-active"
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-5 w-5 accent-accent"
              />
              Active (available at checkout)
            </label>

            {submitError ? (
              <p
                role="alert"
                className="rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
              >
                {submitError}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className={PRIMARY_BUTTON_CLASS}
              >
                {saving
                  ? "Saving..."
                  : editor.mode === "create"
                    ? "Add area"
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

      {areas.length === 0 ? (
        <div className="rounded-card border border-border bg-surface p-8 text-center shadow-card">
          <h3 className="text-lg font-extrabold text-text">
            No delivery areas yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Add a delivery area with its fee so customers can choose it during
            delivery checkout.
          </p>
          {!editor ? (
            <button
              type="button"
              onClick={openCreate}
              className={`${PRIMARY_BUTTON_CLASS} mt-4`}
            >
              Add your first area
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <p className="text-xs text-muted">
            {areas.length} {areas.length === 1 ? "area" : "areas"} configured
          </p>
          <ul className="space-y-3">
            {areas.map((area) => {
              const isRemoving = removingId === area.id;
              return (
                <li
                  key={area.id}
                  className="rounded-card border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-text">
                          {area.areaName}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-bold ${
                            area.isActive
                              ? "bg-success-soft text-success"
                              : "bg-surface-muted text-muted"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              area.isActive ? "bg-success" : "bg-muted"
                            }`}
                          />
                          {area.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        Delivery fee:{" "}
                        <span className="font-bold text-text">
                          {formatPrice(area.deliveryFee)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggle(area)}
                      disabled={togglingId === area.id}
                      className={SECONDARY_BUTTON_CLASS}
                    >
                      {togglingId === area.id
                        ? "Updating..."
                        : area.isActive
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(area)}
                      className={SECONDARY_BUTTON_CLASS}
                    >
                      Edit
                    </button>
                    {confirmRemoveId === area.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-danger">
                          Remove this area?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRemove(area)}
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
                          setConfirmRemoveId(area.id);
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
        </>
      )}
    </section>
  );
}
