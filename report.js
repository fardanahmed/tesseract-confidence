// The tables of the README from results.json: node report.js
import { readFileSync } from 'node:fs';
import { checking, FORMS, formOf } from './match.js';

const { words, extra } = JSON.parse(readFileSync('results.json', 'utf8'));
const percent = (n) => (n === null || Number.isNaN(n) ? '-' : `${(n * 100).toFixed(1)} %`);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const ways = [...new Set(words.map((w) => w.way))];
const table = (head, rows) => console.log(`| ${head.join(' | ')} |\n|${' --- |'.repeat(head.length)}\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`);

table(['Pages', 'Words', 'Not found', 'Average confidence', 'Right', 'Extra words'], ways.flatMap((way) => ['story', 'values'].map((kind) => {
  const all = words.filter((w) => w.way === way && w.kind === kind);
  const found = all.filter((w) => w.read !== null);
  return [`${way}, ${kind}`, all.length, all.length - found.length, percent(mean(found.map((w) => w.conf)) / 100), percent(mean(found.map((w) => +(w.read === w.truth)))), extra.filter((e) => e.way === way && e.kind === kind).length];
})));

const steps = [0, 30, 50, 60, 70, 80, 85, 90, 93, 95, 96, 101];
table(['Confidence', ...ways, 'all'], steps.slice(0, -1).map((from, i) => {
  const cell = (list) => { const x = list.filter((w) => w.read !== null && w.conf >= from && w.conf < steps[i + 1]); return x.length ? `${percent(mean(x.map((w) => +(w.read === w.truth))))} of ${x.length}` : '-'; };
  return [`${from} to ${Math.min(steps[i + 1], 100)}`, ...ways.map((way) => cell(words.filter((w) => w.way === way))), cell(words)];
}));

table(['A person checks everything under', ...ways], [60, 70, 80, 85, 90, 95].map((line) => [line, ...ways.map((way) => {
  const c = checking(words.filter((w) => w.way === way), line);
  return `looks at ${percent(c.look)}, ${c.missed} of ${c.of} mistakes get through`;
})]));

// Clean print, read right: how high does each kind of word score, and what does a line at 95 send to a person?
const kindOf = (w) => (w.kind === 'story' ? 'story word' : formOf(w.truth));
const clean = words.filter((w) => w.way === 'clean print' && w.read === w.truth);
table(['Clean print, read right', 'Words', 'Middle', 'Highest', 'Under 95'], ['story word', ...Object.keys(FORMS)].map((k) => {
  const c = clean.filter((w) => kindOf(w) === k).map((w) => w.conf).sort((a, b) => a - b);
  return [k, c.length, c[c.length >> 1].toFixed(1), c.at(-1).toFixed(1), percent(c.filter((v) => v < 95).length / c.length)];
}));

const values = words.filter((w) => w.way === 'handwriting font' && w.kind === 'values' && w.read !== null);
const bad = values.filter((w) => w.read !== w.truth);
const fits = (w) => FORMS[formOf(w.truth)](w.read);
console.log(`Handwriting font, values: ${bad.length} of ${values.length} read wrong, ${bad.filter((w) => !fits(w)).length} of them do not fit their form.\n`);
table(['Handwriting font, values', 'Looked at', 'Mistakes left', 'With the form check: looked at', 'Mistakes left'], [80, 85, 90, 95].map((line) => {
  const row = (send) => [percent(values.filter(send).length / values.length), bad.filter((w) => !send(w)).length];
  return [`under ${line}`, ...row((w) => w.conf < line), ...row((w) => w.conf < line || !fits(w))];
}));

const sure = words.filter((w) => w.read !== null && w.read !== w.truth).sort((a, b) => b.conf - a.conf);
console.log('Most sure and wrong:', sure.slice(0, 30).map((w) => `${w.truth} -> ${w.read} (${w.conf.toFixed(1)}, ${w.way})`).join('; '));
console.log('Highest confidence seen:', Math.max(...words.map((w) => w.conf ?? 0)), 'lowest for a right word:', Math.min(...words.filter((w) => w.read === w.truth).map((w) => w.conf)));
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
console.log('Right when only letters and digits count:', ways.map((way) => { const f = words.filter((w) => w.way === way && w.read !== null); return `${way} ${percent(mean(f.map((w) => +(flat(w.read) === flat(w.truth)))))}`; }).join(', '));
