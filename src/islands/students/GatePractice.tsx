/**
 * GATE CSE practice for one subject (D-057). Topic bar, two views (one question at a time, or the whole topic),
 * answer checking (MCQ radio, MSQ checkboxes, NAT number box), Show answer, and an "Unsolved / Solved" flag per
 * question. Solved flags are saved to the account after the user enrolls in the subject (/api/me/gate); a correct
 * check marks the question solved automatically. Data: src/data/gate/<slug>.json (scripts/gate-import.mjs).
 */
import { useEffect, useMemo, useState } from 'preact/hooks';

export type GateKey = { k: 'one' | 'many'; v: string[] } | { k: 'num'; v: number; tol: number } | { k: 'text'; v: string } | null;
export type GateQ = { n: number; type: string; topic: string; text: string; options: { l: string; t: string }[]; answer: string | null; note: string | null; key: GateKey };
type Props = { slug: string; name: string; questions: GateQ[] };
type Account = { state: 'loading' } | { state: 'signed-out' } | { state: 'in'; enrolled: boolean; solved: Set<number> };

const NO_ANSWER = 'Questions without an answer yet';
const post = (body: unknown) => fetch('/api/me/gate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');

function isCorrect(key: NonNullable<GateKey>, picked: string[], typed: string): boolean {
  if (key.k === 'one' || key.k === 'many') return picked.length === key.v.length && picked.every((l) => key.v.includes(l));
  if (key.k === 'num') {
    const x = Number(typed.trim());
    return typed.trim() !== '' && Number.isFinite(x) && Math.abs(x - key.v) <= key.tol + 1e-9;
  }
  return norm(typed) === norm(key.v);
}

function Question(p: { q: GateQ; solved: boolean; onSolved: (q: number, solved: boolean) => void }) {
  const { q } = p;
  const [picked, setPicked] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<null | boolean>(null);
  const [show, setShow] = useState(false);
  const key = q.key;
  const multi = key ? key.k === 'many' : q.type === 'MSQ';
  const canAnswer = !!key && (q.options.length ? key.k === 'one' || key.k === 'many' : key.k === 'num' || key.k === 'text');

  const toggle = (l: string) => {
    setResult(null);
    setPicked((cur) => (multi ? (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l]) : [l]));
  };
  const check = () => {
    if (!key) return;
    const ok = isCorrect(key, picked, typed);
    setResult(ok);
    if (ok && !p.solved) p.onSolved(q.n, true);
  };
  const ready = q.options.length ? picked.length > 0 : typed.trim() !== '';

  return (
    <article class="rounded-xl border border-line bg-white p-4 md:p-5" data-testid="gate-q" data-n={q.n}>
      <div class="flex items-start justify-between gap-3">
        <p class="font-sans text-xs font-semibold text-muted">Q{q.n}{q.type && ` · ${q.type}`}{q.type === 'MSQ' && ' · one or more correct'}</p>
        <button type="button" onClick={() => p.onSolved(q.n, !p.solved)} aria-pressed={p.solved} data-testid="solved-toggle"
          class={`shrink-0 rounded-full border px-3 py-1 font-sans text-xs font-semibold transition ${p.solved ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-line text-muted hover:border-accent hover:text-accent'}`}>
          {p.solved ? '✓ Solved' : 'Unsolved'}
        </button>
      </div>
      <p class="mt-2 whitespace-pre-wrap break-words font-serif text-[1.05rem]">{q.text}</p>

      {q.options.length > 0 && (
        <div class="mt-3 grid gap-2 font-sans text-sm" role={multi ? 'group' : 'radiogroup'}>
          {q.options.map((o) => {
            const on = picked.includes(o.l);
            const mark = show && key && (key.k === 'one' || key.k === 'many') && key.v.includes(o.l);
            return (
              <label class={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition ${mark ? 'border-emerald-600 bg-emerald-50' : on ? 'border-accent bg-tint' : 'border-line hover:border-accent'}`}>
                <input type={multi ? 'checkbox' : 'radio'} name={`q${q.n}`} checked={on} onChange={() => toggle(o.l)} class="mt-1 accent-[var(--color-accent)]" />
                <span class="break-words"><strong>({o.l})</strong> {o.t}</span>
              </label>
            );
          })}
        </div>
      )}

      {q.options.length === 0 && canAnswer && (
        <label class="mt-3 block font-sans text-sm">
          <span class="sr-only">Your answer</span>
          <input type={key!.k === 'num' ? 'number' : 'text'} step="any" inputMode={key!.k === 'num' ? 'decimal' : 'text'} value={typed}
            onInput={(e) => { setTyped((e.target as HTMLInputElement).value); setResult(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter' && typed.trim()) check(); }}
            placeholder={key!.k === 'num' ? 'Type a number' : 'Type your answer'} data-testid="gate-input"
            class="w-full max-w-xs rounded-lg border border-line px-3 py-2 focus:border-accent focus:outline-none" />
        </label>
      )}

      <div class="mt-3 flex flex-wrap items-center gap-2 font-sans text-sm">
        {canAnswer && (
          <button type="button" onClick={check} disabled={!ready} data-testid="check"
            class="rounded-full bg-accent px-4 py-1.5 font-semibold text-white disabled:opacity-40">Check answer</button>
        )}
        {q.answer !== null && (
          <button type="button" onClick={() => setShow(!show)} data-testid="show"
            class="rounded-full border border-line px-4 py-1.5 font-semibold text-accent hover:border-accent">{show ? 'Hide answer' : 'Show answer'}</button>
        )}
        {result === true && <span class="font-semibold text-emerald-700" data-testid="result">Correct ✓</span>}
        {result === false && <span class="font-semibold text-red-700" data-testid="result">Not quite. Try again or show the answer.</span>}
      </div>

      {show && q.answer !== null && (
        <div class="mt-3 rounded-lg bg-tint px-3 py-2 font-sans text-sm" data-testid="answer">
          <p class="whitespace-pre-wrap break-words"><strong>Answer:</strong> {q.answer}</p>
          {q.note && <p class="mt-1 whitespace-pre-wrap break-words text-muted">{q.note}</p>}
        </div>
      )}
      {q.answer === null && q.note && <p class="mt-3 font-sans text-sm text-muted">{q.note}</p>}
    </article>
  );
}

export default function GatePractice({ slug, name, questions }: Props) {
  const topics = useMemo(() => {
    const list: { name: string; qs: GateQ[] }[] = [];
    for (const q of questions) {
      const t = q.answer === null ? NO_ANSWER : q.topic;
      const found = list.find((x) => x.name === t);
      if (found) found.qs.push(q); else list.push({ name: t, qs: [q] });
    }
    const i = list.findIndex((x) => x.name === NO_ANSWER);
    if (i >= 0) list.push(...list.splice(i, 1));
    return list;
  }, [questions]);

  const [ti, setTi] = useState(0);
  const [mode, setMode] = useState<'one' | 'all'>('one');
  const [qi, setQi] = useState(0);
  const [acct, setAcct] = useState<Account>({ state: 'loading' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`trutiai-gate-${slug}`) ?? '{}');
      if (saved.mode === 'all' || saved.mode === 'one') setMode(saved.mode);
      if (Number.isInteger(saved.ti) && saved.ti < topics.length) setTi(saved.ti);
      if (Number.isInteger(saved.qi)) setQi(saved.qi);
    } catch { /* ignore */ }
    fetch(`/api/me/gate?subject=${slug}`, { credentials: 'same-origin' })
      .then(async (r) => {
        if (r.status === 401) return setAcct({ state: 'signed-out' });
        const d = await r.json();
        setAcct({ state: 'in', enrolled: !!d.enrolled, solved: new Set(d.solved ?? []) });
      })
      .catch(() => setAcct({ state: 'signed-out' }));
  }, [slug]);

  useEffect(() => {
    try { localStorage.setItem(`trutiai-gate-${slug}`, JSON.stringify({ mode, ti, qi })); } catch { /* ignore */ }
  }, [slug, mode, ti, qi]);

  const topic = topics[Math.min(ti, topics.length - 1)];
  const q = topic.qs[Math.min(qi, topic.qs.length - 1)];
  const solved = acct.state === 'in' ? acct.solved : new Set<number>();
  const enrolled = acct.state === 'in' && acct.enrolled;
  const doneIn = (qs: GateQ[]) => qs.filter((x) => solved.has(x.n)).length;

  const signIn = () => { location.href = `/signin/?next=${encodeURIComponent(location.pathname)}`; };
  const doEnroll = async () => {
    if (acct.state !== 'in') return signIn();
    setBusy(true);
    const r = await post({ action: 'enroll', subject: slug });
    setBusy(false);
    if (r.ok) { setAcct({ ...acct, enrolled: true }); setMsg(`Enrolled in ${name}. Your solved questions are now saved.`); }
    else setMsg('Could not enroll. Please try again.');
  };
  const setSolved = async (n: number, value: boolean) => {
    if (acct.state !== 'in' || !acct.enrolled) {
      setMsg(acct.state === 'in' ? 'Enroll in this subject to track solved questions.' : 'Sign in and enroll to track solved questions.');
      return;
    }
    const next = new Set(acct.solved);
    if (value) next.add(n); else next.delete(n);
    setAcct({ ...acct, solved: next });
    const r = await post({ action: 'set', subject: slug, q: n, solved: value });
    if (!r.ok) { setAcct({ ...acct }); setMsg('Could not save. Please try again.'); }
  };
  const pickTopic = (i: number) => { setTi(i); setQi(0); };

  return (
    <div class="font-sans">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4" data-testid="enroll-bar">
        {enrolled ? (
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold"><span data-testid="solved-count">{solved.size}</span> of {questions.length} solved</p>
            <div class="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-emerald-600" style={{ width: `${(solved.size / questions.length) * 100}%` }} /></div>
          </div>
        ) : (
          <p class="text-sm text-muted">Enroll to save which questions you have solved. Correct answers are marked solved automatically.</p>
        )}
        {!enrolled && (
          <button type="button" onClick={doEnroll} disabled={busy || acct.state === 'loading'} data-testid="enroll"
            class="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-50">
            {acct.state === 'signed-out' ? 'Sign in to enroll' : 'Enroll'}
          </button>
        )}
      </div>
      {msg && <p class="mt-2 text-sm text-accent-strong" role="status" data-testid="gate-msg">{msg}</p>}

      <nav class="mt-5 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2" aria-label="Topics" data-testid="topic-bar">
        {topics.map((t, i) => (
          <button type="button" onClick={() => pickTopic(i)} aria-current={i === ti ? 'true' : undefined}
            class={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${i === ti ? 'border-accent bg-accent text-white' : 'border-line bg-white hover:border-accent hover:text-accent'}`}>
            {t.name} <span class={i === ti ? 'text-white/80' : 'text-muted'}>{enrolled ? `${doneIn(t.qs)}/${t.qs.length}` : t.qs.length}</span>
          </button>
        ))}
      </nav>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-xl font-bold">{topic.name}</h2>
        <div class="inline-flex rounded-full border border-line bg-white p-1 text-sm" role="group" aria-label="View">
          <button type="button" onClick={() => setMode('one')} aria-pressed={mode === 'one'} data-testid="mode-one"
            class={`rounded-full px-3 py-1 font-semibold ${mode === 'one' ? 'bg-ink text-white' : 'text-muted'}`}>One by one</button>
          <button type="button" onClick={() => setMode('all')} aria-pressed={mode === 'all'} data-testid="mode-all"
            class={`rounded-full px-3 py-1 font-semibold ${mode === 'all' ? 'bg-ink text-white' : 'text-muted'}`}>All in topic</button>
        </div>
      </div>

      {mode === 'one' ? (
        <div class="mt-4">
          <Question key={q.n} q={q} solved={solved.has(q.n)} onSolved={setSolved} />
          <div class="mt-4 flex items-center justify-between gap-3 text-sm">
            <button type="button" onClick={() => setQi(Math.max(0, qi - 1))} disabled={qi === 0} data-testid="prev"
              class="rounded-full border border-line bg-white px-4 py-2 font-semibold disabled:opacity-40">← Previous</button>
            <span class="text-muted" data-testid="position">{Math.min(qi, topic.qs.length - 1) + 1} of {topic.qs.length}</span>
            {qi < topic.qs.length - 1 ? (
              <button type="button" onClick={() => setQi(qi + 1)} data-testid="next" class="rounded-full bg-accent px-4 py-2 font-semibold text-white">Next →</button>
            ) : ti < topics.length - 1 ? (
              <button type="button" onClick={() => pickTopic(ti + 1)} class="rounded-full bg-accent px-4 py-2 font-semibold text-white">Next topic →</button>
            ) : <span />}
          </div>
        </div>
      ) : (
        <div class="mt-4 space-y-4">
          {topic.qs.map((x) => <Question key={x.n} q={x} solved={solved.has(x.n)} onSolved={setSolved} />)}
        </div>
      )}
    </div>
  );
}
