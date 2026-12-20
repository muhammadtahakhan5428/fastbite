import { apiFetch } from "@/lib/api";
import type { ContactMessage, ContactPayload } from "@/types";

export function submitContact(payload: ContactPayload): Promise<ContactMessage> {
  return apiFetch<ContactMessage>("/api/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
