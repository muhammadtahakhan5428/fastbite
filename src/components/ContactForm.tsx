"use client";

import { useState, type FormEvent } from "react";
import { useCatalogData } from "@/context/CatalogContext";
import { ApiError } from "@/lib/api";
import { submitContact } from "@/services/contact";

type ContactField = "name" | "email" | "phone" | "subject" | "message";
type FieldErrors = Partial<Record<ContactField, string>>;

const CONTACT_FIELDS: ContactField[] = [
  "name",
  "email",
  "phone",
  "subject",
  "message",
];

function extractFieldErrors(details: unknown): FieldErrors {
  const fieldErrors: FieldErrors = {};
  if (!Array.isArray(details)) return fieldErrors;
  for (const entry of details) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as { loc?: unknown; msg?: unknown };
    if (!Array.isArray(record.loc) || typeof record.msg !== "string") continue;
    const last = record.loc[record.loc.length - 1];
    if (typeof last !== "string") continue;
    if (!CONTACT_FIELDS.includes(last as ContactField)) continue;
    const field = last as ContactField;
    if (!fieldErrors[field]) fieldErrors[field] = record.msg;
  }
  return fieldErrors;
}

export default function ContactForm() {
  const { store } = useCatalogData();
  const branch = store.branch;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) next.name = "Please enter your name.";
    else if (cleanName.length > 120) {
      next.name = "Name must be 120 characters or fewer.";
    }

    if (!cleanEmail) next.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      next.email = "Enter a valid email address.";
    }

    if (phone.trim().length > 32) {
      next.phone = "Phone number must be 32 characters or fewer.";
    }
    if (subject.trim().length > 160) {
      next.subject = "Subject must be 160 characters or fewer.";
    }

    if (!cleanMessage) next.message = "Please enter a message.";
    else if (cleanMessage.length < 10) {
      next.message = "Message must be at least 10 characters.";
    } else if (cleanMessage.length > 5000) {
      next.message = "Message must be 5000 characters or fewer.";
    }

    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitContact({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim() || undefined,
        message: message.trim(),
      });
      setSubmitted(true);
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
      setErrors({});
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors = extractFieldErrors(error.details);
        if (Object.keys(fieldErrors).length > 0) {
          setErrors(fieldErrors);
        }
        setSubmitError(error.message);
      } else {
        setSubmitError(
          "We couldn't send your message right now. Please try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-center shadow-card sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-2xl font-black text-success">
          &#10003;
        </div>
        <h2 className="mt-4 text-xl font-black tracking-tight text-text">
          Message sent!
        </h2>
        <p role="status" className="mt-2 text-sm text-muted">
          Thanks for reaching out. We&apos;ve received your message and will get
          back to you soon.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
      <aside className="rounded-card border border-border bg-surface p-5 text-sm shadow-card sm:p-6">
        <h2 className="text-lg font-extrabold tracking-tight text-text">
          {branch.name}
        </h2>
        <p className="mt-2 text-muted">{branch.address}</p>
        <p className="mt-3 text-muted">{branch.hours}</p>
        <p className="mt-3">
          <span className="font-semibold text-text">Phone: </span>
          <a
            href={`tel:${branch.phone.replace(/\s+/g, "")}`}
            className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline"
          >
            {branch.phone}
          </a>
        </p>
        <p className="mt-1">
          <span className="font-semibold text-text">WhatsApp: </span>
          <a
            href={`https://wa.me/${branch.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline"
          >
            {branch.whatsapp}
          </a>
        </p>
        <p className="mt-4 rounded-card bg-surface-muted p-3 text-xs text-muted">
          For order issues, include your order number so we can help faster.
        </p>
      </aside>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-name"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Full name
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={120}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "contact-name-error" : undefined}
                className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
              />
              {errors.name ? (
                <p
                  id="contact-name-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Email address
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? "contact-email-error" : undefined
                }
                className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
              />
              {errors.email ? (
                <p
                  id="contact-email-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {errors.email}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-phone"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Phone{" "}
                <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="contact-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={32}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone ? "contact-phone-error" : undefined
                }
                className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
              />
              {errors.phone ? (
                <p
                  id="contact-phone-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {errors.phone}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="mb-1.5 block text-sm font-bold text-text"
              >
                Subject{" "}
                <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="contact-subject"
                name="subject"
                type="text"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={160}
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={
                  errors.subject ? "contact-subject-error" : undefined
                }
                className="min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
              />
              {errors.subject ? (
                <p
                  id="contact-subject-error"
                  className="mt-1 text-xs font-semibold text-danger"
                >
                  {errors.subject}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="mb-1.5 block text-sm font-bold text-text"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={5000}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={
                errors.message ? "contact-message-error" : undefined
              }
              className="w-full resize-y rounded-control border border-border bg-surface px-3 py-2.5 text-sm text-text focus:border-accent focus:outline-none"
            />
            {errors.message ? (
              <p
                id="contact-message-error"
                className="mt-1 text-xs font-semibold text-danger"
              >
                {errors.message}
              </p>
            ) : null}
          </div>
        </div>

        {submitError ? (
          <p
            role="alert"
            className="mt-4 rounded-card border border-border bg-danger-soft p-3 text-xs font-semibold text-danger"
          >
            {submitError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-accent px-6 text-sm font-bold text-accent-foreground transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {submitting ? "Sending..." : "Send message"}
        </button>
      </form>
    </div>
  );
}
