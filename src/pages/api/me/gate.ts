/**
 * /api/me/gate : GATE CSE practice progress for the signed-in user (src/lib/gate.ts). Signed-out calls get 401.
 * GET ?subject=slug -> { enrolled, solved: number[] }   GET (no subject) -> { subjects: [{ subject, solved, total }] }
 * POST { action: 'enroll', subject } | { action: 'set', subject, q, solved }
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { enroll, GateError, setSolved, subjectState, summary } from '../../../lib/gate';

export const prerender = false;
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store' } });

export const GET: APIRoute = async ({ locals, url }) => {
  if (!locals.user) return json({ error: 'Sign in to track your progress.' }, 401);
  const subject = url.searchParams.get('subject');
  try {
    if (subject) return json(await subjectState(locals.user.id, subject));
    return json({ subjects: await summary(locals.user.id) });
  } catch (e) {
    if (e instanceof GateError) return json({ error: e.message }, 400);
    throw e;
  }
};

const Subject = z.string().min(1).max(60);
const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('enroll'), subject: Subject }),
  z.object({ action: z.literal('set'), subject: Subject, q: z.number().int(), solved: z.boolean() }),
]);

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.user) return json({ error: 'Sign in to track your progress.' }, 401);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: 'Invalid request.' }, 400);
  const b = parsed.data;
  try {
    if (b.action === 'enroll') { await enroll(locals.user.id, b.subject); return json({ ok: true }); }
    await setSolved(locals.user.id, b.subject, b.q, b.solved);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof GateError) return json({ error: e.message }, 400);
    throw e;
  }
};
