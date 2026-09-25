/**
 * SES receipt-rule Lambda: forwards mail sent to the public address on to the private inbox.
 *
 * SES has already stored the raw message in S3 (BUCKET/PREFIX<messageId>). We rewrite the
 * envelope headers so the forwarded copy passes SPF/DKIM (it is sent *from* our domain) while
 * "Reply-To" still points at the original sender, then send it through SES.
 */
import type { SESEvent } from 'aws-lambda';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const s3 = new S3Client({});
const ses = new SESv2Client({});

const STRIP = new Set([
  'return-path',
  'sender',
  'dkim-signature',
  'reply-to',
  'to',
  'cc',
  'bcc',
  'from',
  'message-id',
]);

/** Split raw RFC 5322 text into header entries (unfolded) and the body. */
function parse(raw: string): { headers: Array<[string, string]>; body: string } {
  const sep = raw.search(/\r?\n\r?\n/);
  const head = sep === -1 ? raw : raw.slice(0, sep);
  const body = sep === -1 ? '' : raw.slice(sep).replace(/^\r?\n\r?\n/, '');
  const lines = head.split(/\r?\n/);
  const headers: Array<[string, string]> = [];
  for (const line of lines) {
    if (/^[ \t]/.test(line) && headers.length) {
      headers[headers.length - 1]![1] += `\r\n${line}`; // folded continuation
    } else {
      const i = line.indexOf(':');
      if (i > 0) headers.push([line.slice(0, i), line.slice(i + 1).trim()]);
    }
  }
  return { headers, body };
}

function displayName(from: string): string {
  const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>/.exec(from);
  const name = m?.[1]?.trim();
  const addr = m?.[2] ?? from.trim();
  return (name && name.length ? name : addr).replace(/[\r\n"]/g, '');
}

export async function handler(event: SESEvent): Promise<void> {
  const bucket = process.env.BUCKET!;
  const prefix = process.env.PREFIX ?? '';
  const fromAddress = process.env.FROM_ADDRESS!;
  const forwardTo = process.env.FORWARD_TO!;

  for (const record of event.Records) {
    const { mail, receipt } = record.ses;
    const id = mail.messageId;
    if (receipt.spamVerdict.status === 'FAIL' || receipt.virusVerdict.status === 'FAIL') {
      console.log(JSON.stringify({ event: 'dropped', reason: 'spam-or-virus', id }));
      continue;
    }

    const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: `${prefix}${id}` }));
    const raw = await obj.Body!.transformToString();
    const { headers, body } = parse(raw);

    const originalFrom = headers.find(([k]) => k.toLowerCase() === 'from')?.[1] ?? mail.source;
    const originalReplyTo = headers.find(([k]) => k.toLowerCase() === 'reply-to')?.[1];
    const kept = headers.filter(([k]) => !STRIP.has(k.toLowerCase()));

    const out = [
      ...kept,
      ['From', `"${displayName(originalFrom)} via Hyperreal Media" <${fromAddress}>`],
      ['Reply-To', originalReplyTo ?? originalFrom],
      ['To', forwardTo],
      ['X-Forwarded-For', originalFrom],
    ]
      .map(([k, v]) => `${k}: ${v}`)
      .join('\r\n');

    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: fromAddress,
        Destination: { ToAddresses: [forwardTo] },
        Content: { Raw: { Data: Buffer.from(`${out}\r\n\r\n${body}`) } },
      }),
    );
    console.log(JSON.stringify({ event: 'forwarded', id, subject: mail.commonHeaders.subject }));
  }
}
