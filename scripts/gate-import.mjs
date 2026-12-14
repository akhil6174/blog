// Builds src/data/gate/<slug>.json from the GATE question Markdown files and answer JSON files.
// Usage: node scripts/gate-import.mjs <questionsDir> <answersDir>
import fs from 'node:fs'; import path from 'node:path';
const [qDir, aDir] = process.argv.slice(2);
const SUBJECTS = [
  ['operating-systems', 'Operating Systems', '1_Operating_Systems.md', '1_Operating_Systems.json'],
  ['dbms', 'Databases (DBMS)', '2_DBMS.md', '2_DBMS.json'],
  ['theory-of-computation', 'Theory of Computation', '3_Theory_of_Computation.md', '3_Theory_of_Computation_answers.json'],
  ['compiler-design', 'Compiler Design', '4_Compiler_Design.md', 'compiler_design_answers.json'],
  ['computer-networks', 'Computer Networks', '5_Computer_Networks.md', 'computer_networks_answers.json'],
  ['digital-logic', 'Digital Logic', '6_Digital_Logic.md', 'digital_logic_answers.json'],
  ['engineering-maths', 'Engineering Mathematics', '7_Engineering_Maths.md', 'engineering_maths_answers.json'],
  ['programming-data-structures', 'Programming & Data Structures', '8_Programming_Data_Structures.md', 'programming_data_structures_answers.json'],
  ['algorithms', 'Algorithms', '9_Algorithms.md', 'algorithms_answers.json'],
  ['computer-organization', 'Computer Organization & Architecture', '10_Computer_Organization.md', '10_Computer_Organization_answers.json'],
];
const fmt = (v) => v === null || v === undefined || v === '' ? null : Array.isArray(v) ? v.join(', ') : String(v);
const index = [];
for (const [slug, name, qf, af] of SUBJECTS) {
  const lines = fs.readFileSync(path.join(qDir, qf), 'utf8').split(/\r?\n/);
  const qs = []; let topic = ''; let cur = null;
  for (const l of lines) {
    const h = l.match(/^##\s+(.*)$/); if (h) { topic = h[1].replace(/\s*\(\d+\)\s*$/, ''); cur = null; continue; }
    if (/^#|^---/.test(l)) { cur = null; continue; }
    const m = l.match(/^(\d+)\.\s+(?:\((MCQ|MSQ|NAT)\)\s*)?(.*)$/);
    if (m) { cur = { n: +m[1], type: m[2] ?? '', topic, text: m[3] }; qs.push(cur); continue; }
    if (cur && l.trim()) cur.text += '\n' + l;
  }
  const ans = new Map();
  for (const a of JSON.parse(fs.readFileSync(path.join(aDir, af), 'utf8'))) {
    const n = a.question_number ?? a.id ?? a.question;
    ans.set(+n, { answer: fmt(a.answer), note: fmt(a.explanation ?? a.note) });
  }
  const out = qs.map((q) => ({ ...q, ...(ans.get(q.n) ?? { answer: null, note: null }) }));
  out.sort((a, b) => (a.answer === null) - (b.answer === null) || a.n - b.n);
  fs.writeFileSync(`src/data/gate/${slug}.json`, JSON.stringify(out));
  const missing = out.filter((q) => q.answer === null).length;
  index.push({ slug, name, count: out.length, missing, topics: [...new Set(out.map((q) => q.topic))].length });
  console.log(slug, out.length, 'missing', missing);
}
fs.writeFileSync('src/data/gate/index.json', JSON.stringify(index, null, 1));
