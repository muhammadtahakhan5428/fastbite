"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { loadAdminSession, saveAdminSession } from "@/lib/adminSession";
import { loginAdmin } from "@/services/admin";

interface FieldErrors {
  email?: string;
  password?: string;
}

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("expired") === "1") {
        setNotice("Your admin session expired or is no longer valid. Sign in again to continue.");
      } else if (params.get("signedout") === "1") {
        setNotice("You have been signed out.");
      }
      if (loadAdminSession()) {
        router.replace("/admin");
      }
    });
  }, [router]);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      next.email = "Enter your admin email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      next.email = "Enter a valid email address.";
    }
    if (!password) {
      next.password = "Enter your password.";
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await loginAdmin({
        email: email.trim(),
        password,
      });
      saveAdminSession({
        token: result.accessToken,
        expiresAt: Date.now() + result.expiresIn * 1000,
        user: result.user,
      });
      router.replace("/admin");
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(
          error.status === 401
            ? "Invalid email or password."
            : error.message,
        );
      } else {
        setFormError("Unable to sign in right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-surface-muted px-4 py-10 sm:px-6">
      <div className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-lg font-extrabold tracking-tight text-text"
          aria-label="FastBite home"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-sm font-black text-accent-foreground">
            FB
          </span>
          FastBite
        </Link>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Staff access
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-text">
          Admin sign in
        </h1>
        <p className="mt-2 text-sm text-muted">
          Sign in to manage live orders, the menu, delivery areas, and store
          status.
        </p>

        {notice ? (
          <p
            role="status"
            className="mt-4 rounded-card border border-border bg-warning-soft p-3 text-xs font-semibold text-warning"
          >
            {notice}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-sm font-bold text-text"
            >
              Email address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={255}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "admin-email-error" : undefined}
              className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            />
            {errors.email ? (
              <p
                id="admin-email-error"
                className="mt-1 text-xs font-semibold text-danger"
              >
                {errors.email}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-sm font-bold text-text"
            >
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              maxLength={200}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "admin-password-error" : undefined
              }
              className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            />
            {errors.password ? (
              <p
                id="admin-password-error"
                className="mt-1 text-xs font-semibold text-danger"
              >
                {errors.password}
              </p>
            ) : null}
          </div>

          {formError ? (
            <p
              role="alert"
              className="rounded-card border border-danger/30 bg-danger-soft p-3 text-xs font-semibold text-danger"
            >
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 flex justify-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-control px-2 text-xs font-semibold text-accent hover:underline"
          >
            Back to the FastBite store
          </Link>
        </div>
      </div>
    </main>
  );
}
