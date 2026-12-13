/**
 * Certificates for interns and campus ambassadors (D-055, ownership D-056).
 *
 * - The admin issues them on /admin/certificates with the owner's registered email.
 * - Public: /verify/<code>/ shows only the approved fields (publicView): status, ID, name, role, duration,
 *   issuer and issue date. No email, no institution, no certificate image or PDF.
 * - Owner: /me/certificates/<code>/ renders the full certificate, only when the signed-in account's VERIFIED
 *   email matches the certificate's email (checked on the server on every request, see canOpen). The PDF is made
 *   by the owner's own browser from that page, so no PDF file is ever stored or given a URL.
 */
import { desc, eq, sql } from 'drizzle-orm';
import { certificates, db, user as userTable } from './db';

export type Certificate = typeof certificates.$inferSelect;
export type CertificateInput = Pick<Certificate, 'kind' | 'name' | 'college' | 'role' | 'details' | 'issuedOn'> & {
  email: string;
  startOn: string;
  endOn: string;
};
type Viewer = { id: string; email: string; emailVerified?: boolean | null; role?: string | null } | null | undefined;

/** Codes look like TAI-INT-26-7KQ4X9 / TAI-CA-26-7KQ4X9: 6 random characters (32^6 ≈ 1 billion), never sequential. */
export const CODE_RE = /^TAI-(INT|CA)-\d{2}-[2-9A-HJ-NP-Z]{6}$/;
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const verifyPath = (code: string) => `/verify/${code}/`;
export const ownerPath = (code: string) => `/me/certificates/${code}/`;
export const normaliseCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '');
export const normaliseEmail = (raw: string) => raw.trim().toLowerCase();

/** Suggested specific roles for the admin form (plain "Intern" is refused for internships). */
export const INTERN_ROLES = ['Machine Learning Intern', 'AI Research Intern', 'Web Development Intern', 'Content Writing Intern', 'Software Development Intern', 'Data Science Intern', 'UI/UX Design Intern'];

function newCode(kind: Certificate['kind'], issuedOn: string): string {
  // Rejection sampling: 256 is a multiple of 32, so `b % 32` is uniform.
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const tail = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return `TAI-${kind === 'intern' ? 'INT' : 'CA'}-${issuedOn.slice(2, 4)}-${tail}`;
}

/** "2026-12-13" → "13 December 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[(m ?? 1) - 1]} ${y}`;
}

/** "20 November 2026 to 20 December 2026" (older rows without dates keep their stored text). */
export function duration(c: Pick<Certificate, 'startOn' | 'endOn' | 'period'>): string {
  return c.startOn && c.endOn ? `${longDate(c.startOn)} to ${longDate(c.endOn)}` : c.period;
}

/** "a Machine Learning Intern" / "an AI Research Intern". */
export function withArticle(role: string): string {
  return `${/^[aeiou]/i.test(role) || /^(AI|ML|UI|UX|SEO|HR|R&D)\b/.test(role) ? 'an' : 'a'} ${role}`;
}

export function certificateTitle(kind: Certificate['kind']): string {
  return kind === 'intern' ? 'Certificate of Internship' : 'Certificate of Recognition';
}

/** The only fields the public verification page may show. */
export function publicView(c: Certificate) {
  return {
    status: c.revoked ? ('revoked' as const) : ('valid' as const),
    code: c.code,
    title: certificateTitle(c.kind),
    name: c.name,
    role: c.role,
    duration: duration(c),
    issuer: 'TrutiAI',
    issuedOn: longDate(c.issuedOn),
  };
}

async function userIdForEmail(email: string): Promise<string | null> {
  const u = await db().query.user.findFirst({ where: eq(sql`lower(${userTable.email})`, email), columns: { id: true } });
  return u?.id ?? null;
}

export async function listCertificates(): Promise<Certificate[]> {
  return db().select().from(certificates).orderBy(desc(certificates.createdAt)).limit(500);
}

export async function getCertificate(code: string): Promise<Certificate | null> {
  if (!CODE_RE.test(code)) return null;
  return (await db().query.certificates.findFirst({ where: eq(certificates.code, code) })) ?? null;
}

function rowValues(c: CertificateInput) {
  const email = normaliseEmail(c.email);
  return { ...c, email, period: `${longDate(c.startOn)} to ${longDate(c.endOn)}` };
}

export async function issueCertificate(c: CertificateInput): Promise<string> {
  const values = rowValues(c);
  const userId = await userIdForEmail(values.email);
  for (let i = 0; i < 5; i++) {
    const code = newCode(c.kind, c.issuedOn);
    const r = await db().insert(certificates).values({ ...values, userId, code }).onConflictDoNothing().returning({ code: certificates.code });
    if (r.length) return code;
  }
  throw new Error('Could not create a unique code. Try again.');
}

/** Admin edit. Changing the email re-links the owner from scratch (only the admin can do this). */
export async function updateCertificate(code: string, c: CertificateInput): Promise<void> {
  const values = rowValues(c);
  const userId = await userIdForEmail(values.email);
  const r = await db().update(certificates).set({ ...values, userId }).where(eq(certificates.code, code)).returning({ code: certificates.code });
  if (!r.length) throw new Error('Certificate not found.');
}

export async function setRevoked(code: string, revoked: boolean): Promise<void> {
  await db().update(certificates).set({ revoked }).where(eq(certificates.code, code));
}

export async function deleteCertificate(code: string): Promise<void> {
  await db().delete(certificates).where(eq(certificates.code, code));
}

/**
 * Server-side ownership check. True only for a signed-in account whose email is verified (Google sign-in) and
 * equals the certificate's registered email. Binds the account id on the first match. The code in the URL is
 * never trusted on its own: a different account gets false whatever code it asks for.
 */
export async function canOpen(c: Certificate, viewer: Viewer): Promise<boolean> {
  if (!viewer || !viewer.emailVerified || !c.email) return false;
  if (normaliseEmail(viewer.email) !== c.email) return false;
  if (c.userId !== viewer.id) await db().update(certificates).set({ userId: viewer.id }).where(eq(certificates.code, c.code));
  return true;
}

/** The signed-in owner's certificates (verified email only). */
export async function myCertificates(viewer: Viewer): Promise<Certificate[]> {
  if (!viewer || !viewer.emailVerified) return [];
  const email = normaliseEmail(viewer.email);
  return db().select().from(certificates)
    .where(eq(certificates.email, email))
    .orderBy(desc(certificates.issuedOn));
}

/**
 * Rate limit for public verification (Workers Rate Limiting binding VERIFY_LIMITER, free plan; 30 lookups a
 * minute per IP). Returns true when the request may go ahead; without the binding (local) it always allows.
 */
export async function verifyAllowed(request: Request): Promise<boolean> {
  try {
    const { env } = await import('cloudflare:workers');
    const limiter = (env as unknown as { VERIFY_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> } }).VERIFY_LIMITER;
    if (!limiter) return true;
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    return (await limiter.limit({ key: `verify:${ip}` })).success;
  } catch {
    return true;
  }
}
