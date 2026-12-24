// Lets Tesseract read every picture made by fix.py and counts the words: node read.js
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createWorker, OEM } from 'tesseract.js';
import { match, wordsOf } from '../match.js';

const jobs = JSON.parse(readFileSync('pages/jobs.json', 'utf8'));
// Tesseract can also make its own black and white in another way (Sauvola): the untouched page, one setting changed.
jobs.push(...jobs.filter((j) => j.fix === 'nothing').map((j) => ({ ...j, fix: "Tesseract's setting thresholding_method=2", sauvola: true })));

// Where each word stands on the page, from the page itself.
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const tab = await browser.newPage({ viewport: { width: 1654, height: 2339 } });
const places = {};
for (const { way, kind, page } of jobs) {
  const name = `${way} ${kind} ${page}`;
  if (places[name]) continue;
  await tab.goto(pathToFileURL(`../pages/${name}.html`).href);
  await tab.evaluate(() => document.fonts.ready);
  places[name] = await tab.$$eval('span', (all) => all.map((s) => { const b = s.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, text: s.textContent }; }));
}
await browser.close();

const rows = [];
async function work() {
  const tesseract = await createWorker('eng', OEM.LSTM_ONLY, { langPath: '..', gzip: false, cachePath: '..' });
  for (let job; (job = jobs.shift()); ) {
    await tesseract.setParameters({ thresholding_method: job.sauvola ? '2' : '0' });
    const from = Date.now();
    const { data } = await tesseract.recognize(`pages/${job.file}`, {}, { tsv: true, text: false });
    const seconds = (Date.now() - from) / 1000;
    const k = job.scale;
    const boxes = places[`${job.way} ${job.kind} ${job.page}`].map((b) => ({ ...b, x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k }));
    const { words, extra } = match(boxes, wordsOf(data.tsv));
    const found = words.filter((w) => w.read !== null);
    const row = { fix: job.fix, way: job.way, kind: job.kind, page: job.page, words: words.length, right: words.filter((w) => w.read === w.truth).length, notFound: words.length - found.length, extra: extra.length, sureAndWrong: found.filter((w) => w.conf >= 90 && w.read !== w.truth).length, seconds };
    rows.push(row);
    console.log(`${row.right} of ${row.words}`, `${seconds.toFixed(0)} s`, job.way, job.kind, job.page, '|', job.fix);
  }
  await tesseract.terminate();
}
const order = [...new Set(jobs.map((j) => j.fix))];
await Promise.all([work(), work(), work()]);
rows.sort((a, b) => order.indexOf(a.fix) - order.indexOf(b.fix) || a.way.localeCompare(b.way) || a.kind.localeCompare(b.kind) || a.page - b.page);
writeFileSync('results.json', `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);

const percent = (list) => `${((100 * list.reduce((n, r) => n + r.right, 0)) / list.reduce((n, r) => n + r.words, 0)).toFixed(1)} %`;
const sum = (list, k) => list.reduce((n, r) => n + r[k], 0);
console.log('\n| Before reading | Faded | Phone picture | Clean | Faded: not found | Faded: read where nothing is |\n| --- | --- | --- | --- | --- | --- |');
for (const fix of order) {
  const [faded, phone, clean] = ['faded print', 'phone picture', 'clean print'].map((w) => rows.filter((r) => r.fix === fix && r.way === w));
  console.log(`| ${fix} | ${percent(faded)} | ${percent(phone)} | ${percent(clean)} | ${sum(faded, 'notFound')} | ${sum(faded, 'extra')} |`);
}
