/**
 * Certificates for interns and campus ambassadors (D-055). The admin issues them on /admin/certificates;
 * each has a public code and page, /certificates/<code>/, that shows the certificate, prints it as a PDF
 * and proves it is genuine (or shows it was revoked). /verify/ looks a code up.
 */
import { desc, eq } from 'drizzle-orm';
import { certificates, db } from './db';

export type Certificate = typeof certificates.$inferSelect;
export type CertificateInput = Pick<Certificate, 'kind' | 'name' | 'college' | 'role' | 'period' | 'details' | 'issuedOn'>;

/** Codes look like TAI-INT-26-7KQ4X9 / TAI-CA-26-7KQ4X9. No 0/O/1/I so they are easy to read out. */
export const CODE_RE = /^TAI-(INT|CA)-\d{2}-[2-9A-HJ-NP-Z]{6}$/;
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const certificatePath = (code: string) => `/certificates/${code}/`;
export const normaliseCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, '');

function newCode(kind: Certificate['kind'], issuedOn: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const tail = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
  return `TAI-${kind === 'intern' ? 'INT' : 'CA'}-${issuedOn.slice(2, 4)}-${tail}`;
}

export async function listCertificates(): Promise<Certificate[]> {
  return db().select().from(certificates).orderBy(desc(certificates.createdAt)).limit(500);
}

export async function getCertificate(code: string): Promise<Certificate | null> {
  if (!CODE_RE.test(code)) return null;
  return (await db().query.certificates.findFirst({ where: eq(certificates.code, code) })) ?? null;
}

export async function issueCertificate(c: CertificateInput): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const code = newCode(c.kind, c.issuedOn);
    const r = await db().insert(certificates).values({ ...c, code }).onConflictDoNothing().returning({ code: certificates.code });
    if (r.length) return code;
  }
  throw new Error('Could not create a unique code. Try again.');
}

export async function setRevoked(code: string, revoked: boolean): Promise<void> {
  await db().update(certificates).set({ revoked }).where(eq(certificates.code, code));
}

export async function deleteCertificate(code: string): Promise<void> {
  await db().delete(certificates).where(eq(certificates.code, code));
}

/** "2026-12-13" → "13 December 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[(m ?? 1) - 1]} ${y}`;
}
