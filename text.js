// Writes text.json: four pages of a story and four pages of values like those on forms.
// node text.js <pg1661.txt from gutenberg.org>
import { readFileSync, writeFileSync } from 'node:fs';
import { random } from './match.js';

const book = readFileSync(process.argv[2], 'utf8').replace(/\r/g, '');
const start = book.lastIndexOf('To Sherlock Holmes she is always');
const words = book.slice(start).split(/\s+/).map((w) => w.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/_/g, '')).filter((w) => /^[\x21-\x7e]+$/.test(w));
const story = [0, 1, 2, 3].map((i) => words.slice(i * 500, (i + 1) * 500));

const next = random(1);
const whole = (from, to) => from + Math.floor(next() * (to - from + 1));
const two = (n) => String(n).padStart(2, '0');
const letters = (n) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[whole(0, 23)]).join('');
const kinds = [
  () => `${two(whole(1, 28))}/${two(whole(1, 12))}/20${two(whole(20, 27))}`, // a date
  () => `${two(whole(0, 23))}:${two(whole(0, 59))}`, // a time
  () => (whole(100, 999999) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }), // an amount
  () => `${letters(2)}-${whole(10000, 99999)}`, // a number with letters
  () => String(whole(1, 9999)), // a count
];
const values = [0, 1, 2, 3].map(() => Array.from({ length: 300 }, (_, i) => kinds[i % 5]()));
writeFileSync('text.json', JSON.stringify({ story, values }, null, 0));
console.log(story[0].slice(0, 12).join(' '), '|', values[0].slice(0, 5).join(' '));
