/**
 * POST /api/admin/certificates : issue, revoke and delete intern and campus ambassador certificates
 * (admin only, via middleware; audited). Actions: issue { certificate }, revoke { code, revoked }, delete { code }.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { audit } from '../../../lib/audit';
import { CODE_RE, deleteCertificate, issueCertificate, setRevoked } from '../../../lib/certificates';

export const prerender = false;
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store' } });
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const Cert = z.object({
  kind: z.enum(['intern', 'ambassador']),
  name: z.string().trim().min(2, 'Enter the full name.').max(80),
  college: opt(140),
  role: z.string().trim().min(2, 'Enter the role, e.g. AI Intern.').max(60),
  period: z.string().trim().min(3, 'Enter the period, e.g. June – August 2026.').max(60),
  details: opt(160),
  issuedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the issue date.'),
});
const Code = z.string().regex(CODE_RE, 'Unknown certificate code.');
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('issue'), certificate: Cert }),
  z.object({ action: z.literal('revoke'), code: Code, revoked: z.boolean() }),
  z.object({ action: z.literal('delete'), code: Code }),
]);

export const POST: APIRoute = async ({ request, locals }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' }, 400);
  const b = parsed.data;
  let code: string;
  let message: string;
  if (b.action === 'issue') {
    code = await issueCertificate(b.certificate);
    message = `Certificate ${code} issued.`;
  } else if (b.action === 'revoke') {
    await setRevoked(b.code, b.revoked);
    code = b.code;
    message = b.revoked ? 'Certificate revoked. Its page now says it is not valid.' : 'Certificate is valid again.';
  } else {
    await deleteCertificate(b.code);
    code = b.code;
    message = 'Certificate deleted.';
  }
  await audit(locals.user!.id, `certificate:${b.action}`, code, null);
  return json({ message, code });
};
