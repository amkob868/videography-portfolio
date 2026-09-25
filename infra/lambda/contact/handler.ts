/**
 * Contact form Lambda: API Gateway (HTTP API v2) -> validate -> Amazon SES.
 *
 * Environment:
 *   CONTACT_TO_EMAIL    destination inbox
 *   CONTACT_FROM_EMAIL  verified SES identity to send from
 *   ALLOWED_ORIGINS     comma-separated browser origins allowed to POST
 *
 * The function never echoes AWS error details or configuration back to the client.
 */
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { BUDGET_RANGES, PROJECT_TYPES } from '../../../src/data/contact.ts';

const ses = new SESv2Client({});

const LIMITS = { name: 100, email: 254, company: 120, message: 3000, body: 20_000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Submission {
  name: string;
  email: string;
  company: string;
  projectType: string;
  budget: string;
  message: string;
}

function json(
  statusCode: number,
  body: Record<string, unknown>,
  origin?: string,
): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
    },
    body: JSON.stringify(body),
  };
}

/** Trim, collapse whitespace, and strip control characters (keeps newlines for `multiline`). */
function normalize(value: unknown, max: number, multiline = false): string {
  if (typeof value !== 'string') return '';
  const stripped = multiline
    ? value.replace(/[^\P{C}\n]/gu, '')
    : value.replace(/\p{C}/gu, '').replace(/\s+/g, ' ');
  return stripped.trim().slice(0, max);
}

function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

function validate(input: Record<string, unknown>): { data?: Submission; errors: string[] } {
  const errors: string[] = [];
  const data: Submission = {
    name: normalize(input.name, LIMITS.name + 1),
    email: normalize(input.email, LIMITS.email + 1).toLowerCase(),
    company: normalize(input.company, LIMITS.company + 1),
    projectType: normalize(input.projectType, 80),
    budget: normalize(input.budget, 80),
    message: normalize(input.message, LIMITS.message + 1, true),
  };

  if (!data.name) errors.push('name is required');
  else if (data.name.length > LIMITS.name)
    errors.push(`name must be at most ${LIMITS.name} characters`);
  if (!data.email || !EMAIL_RE.test(data.email) || data.email.length > LIMITS.email)
    errors.push('a valid email is required');
  if (data.company.length > LIMITS.company)
    errors.push(`company must be at most ${LIMITS.company} characters`);
  if (!(PROJECT_TYPES as readonly string[]).includes(data.projectType))
    errors.push('projectType is not one of the allowed values');
  if (!(BUDGET_RANGES as readonly string[]).includes(data.budget))
    errors.push('budget is not one of the allowed values');
  if (data.message.length < 10) errors.push('message must be at least 10 characters');
  else if (data.message.length > LIMITS.message)
    errors.push(`message must be at most ${LIMITS.message} characters`);

  return errors.length ? { errors } : { data, errors };
}

function buildEmail(s: Submission, meta: { ip?: string; userAgent?: string }) {
  const subject = `New inquiry — ${s.projectType} — ${s.name}`;
  const rows: Array<[string, string]> = [
    ['Name', s.name],
    ['Email', s.email],
    ['Company', s.company || '—'],
    ['Project type', s.projectType],
    ['Budget', s.budget],
  ];
  const text =
    rows.map(([k, v]) => `${k}: ${v}`).join('\n') +
    `\n\nMessage:\n${s.message}\n\n—\nSent from the website contact form` +
    (meta.ip ? ` · ${meta.ip}` : '') +
    (meta.userAgent ? `\n${meta.userAgent}` : '');

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#0b0b0c;color:#f2efe9;font:15px/1.55 -apple-system,Segoe UI,Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto">
    <p style="margin:0 0 4px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7f7a73">New inquiry</p>
    <h1 style="margin:0 0 20px;font:400 28px/1.1 Georgia,serif">${escapeHtml(s.name)}</h1>
    <table style="border-collapse:collapse;width:100%;margin-bottom:20px">
      ${rows
        .map(
          ([k, v]) => `<tr>
        <td style="padding:8px 12px 8px 0;border-top:1px solid #26262a;color:#7f7a73;font-size:11px;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td>
        <td style="padding:8px 0;border-top:1px solid #26262a">${k === 'Email' ? `<a href="mailto:${escapeHtml(v)}" style="color:#e39a72">${escapeHtml(v)}</a>` : escapeHtml(v)}</td>
      </tr>`,
        )
        .join('')}
    </table>
    <p style="margin:0 0 6px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7f7a73">Message</p>
    <p style="margin:0 0 24px;white-space:pre-wrap;padding:16px;background:#131315;border-radius:4px">${escapeHtml(s.message)}</p>
    <p style="margin:0;font-size:12px;color:#7f7a73">Reply to this email to answer ${escapeHtml(s.name)} directly.${meta.ip ? ` · ${escapeHtml(meta.ip)}` : ''}</p>
  </div>
</body></html>`;

  return { subject, text, html };
}

export async function handler(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = event.headers.origin ?? event.headers.Origin;
  const originAllowed = origin !== undefined && allowedOrigins.includes(origin);

  // Browsers always send Origin on cross-site POSTs; reject anything not from the site.
  if (!originAllowed) {
    return json(403, { message: 'Forbidden.' });
  }

  if (!event.body || event.body.length > LIMITS.body) {
    return json(400, { message: 'Request body is missing or too large.' }, origin);
  }

  let input: Record<string, unknown>;
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      throw new Error('not an object');
    input = parsed as Record<string, unknown>;
  } catch {
    return json(400, { message: 'Request body must be a JSON object.' }, origin);
  }

  // Honeypot: real users never see this field. Pretend success so bots learn nothing.
  if (typeof input.website === 'string' && input.website.trim() !== '') {
    console.log(JSON.stringify({ event: 'honeypot', requestId: event.requestContext.requestId }));
    return json(200, { ok: true }, origin);
  }

  const { data, errors } = validate(input);
  if (!data) {
    return json(400, { message: `Please check the form: ${errors.join('; ')}.` }, origin);
  }

  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!to || !from) {
    console.warn(
      JSON.stringify({ event: 'unconfigured', requestId: event.requestContext.requestId }),
    );
    return json(
      503,
      { message: 'The contact form is not set up yet. Please check back soon.' },
      origin,
    );
  }

  const { subject, text, html } = buildEmail(data, {
    ...(event.requestContext.http.sourceIp ? { ip: event.requestContext.http.sourceIp } : {}),
    ...(event.requestContext.http.userAgent
      ? { userAgent: event.requestContext.http.userAgent }
      : {}),
  });

  try {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [to] },
        ReplyToAddresses: [data.email],
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: {
              Text: { Data: text, Charset: 'UTF-8' },
              Html: { Data: html, Charset: 'UTF-8' },
            },
          },
        },
      }),
    );
  } catch (err) {
    // Log the error class for operators; never return AWS details to the browser.
    console.error(
      JSON.stringify({
        event: 'ses_error',
        name: (err as Error).name,
        requestId: event.requestContext.requestId,
      }),
    );
    return json(
      502,
      { message: 'Your message could not be sent right now. Please try again in a moment.' },
      origin,
    );
  }

  console.log(
    JSON.stringify({
      event: 'sent',
      projectType: data.projectType,
      requestId: event.requestContext.requestId,
    }),
  );
  return json(200, { ok: true }, origin);
}
