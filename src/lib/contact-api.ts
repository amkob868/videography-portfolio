/**
 * Client for the contact form API (API Gateway -> Lambda -> SES).
 * The API URL is public configuration, injected at build time via VITE_CONTACT_API_URL.
 * No credentials are used or stored in the frontend.
 */
import type { BudgetRange, ProjectType } from '@/data/contact';

export interface ContactPayload {
  name: string;
  email: string;
  company: string;
  projectType: ProjectType | '';
  budget: BudgetRange | '';
  message: string;
  /** Honeypot. Real users never fill this; bots do. Must be sent empty. */
  website: string;
}

export type ContactResult =
  | { ok: true }
  | { ok: false; reason: 'unconfigured' | 'validation' | 'network' | 'server'; message: string };

const API_URL = (import.meta.env.VITE_CONTACT_API_URL as string | undefined)?.replace(/\/+$/, '');

export const contactApiConfigured = Boolean(API_URL);

export async function submitContact(payload: ContactPayload): Promise<ContactResult> {
  if (!API_URL) {
    return {
      ok: false,
      reason: 'unconfigured',
      message: 'The contact form is not connected yet. Please check back soon.',
    };
  }

  try {
    const res = await fetch(`${API_URL}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) return { ok: true };

    let message = 'Something went wrong sending your message.';
    try {
      const data = (await res.json()) as { message?: string };
      if (typeof data.message === 'string') message = data.message;
    } catch {
      /* non-JSON error body; keep the generic message */
    }
    return { ok: false, reason: res.status === 400 ? 'validation' : 'server', message };
  } catch {
    return {
      ok: false,
      reason: 'network',
      message: 'Could not reach the server. Check your connection and try again.',
    };
  }
}
