/**
 * GATE CSE practice storage (D-057): enrolment per subject and the questions an enrolled user marked solved.
 * The questions themselves are static (src/data/gate, built by scripts/gate-import.mjs).
 */
import { and, eq, sql } from 'drizzle-orm';
import { db, gateEnrollments, gateProgress } from './db';
import subjects from '../data/gate/index.json';

export class GateError extends Error {}
const SUBJECT = new Map(subjects.map((s) => [s.slug, s.count]));

function check(subject: string, q?: number) {
  const count = SUBJECT.get(subject);
  if (!count) throw new GateError('Unknown subject.');
  if (q !== undefined && (!Number.isInteger(q) || q < 1 || q > count)) throw new GateError('Unknown question.');
}

export async function isEnrolled(userId: string, subject: string) {
  return !!(await db().query.gateEnrollments.findFirst({ where: and(eq(gateEnrollments.userId, userId), eq(gateEnrollments.subject, subject)) }));
}

export async function enroll(userId: string, subject: string) {
  check(subject);
  await db().insert(gateEnrollments).values({ userId, subject }).onConflictDoNothing();
}

export async function subjectState(userId: string, subject: string) {
  check(subject);
  const enrolled = await isEnrolled(userId, subject);
  if (!enrolled) return { enrolled, solved: [] as number[] };
  const rows = await db().select({ q: gateProgress.q }).from(gateProgress).where(and(eq(gateProgress.userId, userId), eq(gateProgress.subject, subject)));
  return { enrolled, solved: rows.map((r) => r.q) };
}

/** Solved count for every subject the user enrolled in. */
export async function summary(userId: string) {
  const d = db();
  const en = await d.select({ subject: gateEnrollments.subject }).from(gateEnrollments).where(eq(gateEnrollments.userId, userId));
  const counts = await d.select({ subject: gateProgress.subject, n: sql<number>`count(*)` }).from(gateProgress).where(eq(gateProgress.userId, userId)).groupBy(gateProgress.subject);
  const by = new Map(counts.map((c) => [c.subject, Number(c.n)]));
  return en.filter((e) => SUBJECT.has(e.subject)).map((e) => ({ subject: e.subject, solved: by.get(e.subject) ?? 0, total: SUBJECT.get(e.subject)! }));
}

export async function setSolved(userId: string, subject: string, q: number, solved: boolean) {
  check(subject, q);
  if (!(await isEnrolled(userId, subject))) throw new GateError('Enroll in this subject to track solved questions.');
  const where = and(eq(gateProgress.userId, userId), eq(gateProgress.subject, subject), eq(gateProgress.q, q));
  if (solved) await db().insert(gateProgress).values({ userId, subject, q, solvedAt: new Date() }).onConflictDoNothing();
  else await db().delete(gateProgress).where(where);
}
