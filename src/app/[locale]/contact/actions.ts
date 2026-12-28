"use server";

import { createClient } from "@/lib/supabase/server";

export type ContactFormState = { status: "idle" | "success" | "error"; message?: string };

export const idleContactFormState: ContactFormState = { status: "idle" };

/** Public-facing -- reachable by anonymous visitors. Uses the request's
 * anon-session Supabase client (never the service role key); RLS's
 * `contact_submissions_public_insert` policy is what actually authorizes
 * this write (anon/authenticated INSERT-only, no read access). */
export async function submitContactForm(_prevState: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  // Honeypot: a visually hidden field real visitors never fill in. Bots
  // that auto-fill every input get a normal-looking "success" and nothing
  // is stored.
  if (String(formData.get("company") ?? "").trim()) {
    return { status: "success" };
  }

  if (!name || !email || !message) {
    return { status: "error", message: "missing_fields" };
  }

  // Same limits the form inputs declare (maxLength / type="email"),
  // enforced again here since a Server Action can be called directly.
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!validEmail || name.length > 120 || email.length > 254 || phone.length > 40 || message.length > 5000) {
    return { status: "error", message: "missing_fields" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("contact_submissions").insert({
    name,
    email,
    phone: phone || null,
    message,
    status: "new",
  });

  if (error) return { status: "error", message: "submit_failed" };
  return { status: "success" };
}
