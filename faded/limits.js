// Where does the blur stop helping? The same page with weaker and stronger, finer and coarser grain: node limits.js <python>
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createWorker, OEM } from 'tesseract.js';
import { match, wordsOf } from '../match.js';

const NAME = 'faded print story 0';
const python = process.argv[2] ?? 'python';
mkdirSync('pages', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const tab = await browser.newPage({ viewport: { width: 1654, height: 2339 } });
await tab.goto(pathToFileURL(`../pages/${NAME}.html`).href);
await tab.evaluate(() => document.fonts.ready);
const boxes = await tab.$$eval('span', (all) => all.map((s) => { const b = s.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, text: s.textContent }; }));
writeFileSync('pages/no grain.png', await tab.screenshot({ fullPage: true }));
await browser.close();

const jobs = JSON.parse(execFileSync(python, ['limits.py'], { encoding: 'utf8' }));
const rows = [];
async function work() {
  const tesseract = await createWorker('eng', OEM.LSTM_ONLY, { langPath: '..', gzip: false, cachePath: '..' });
  for (let job; (job = jobs.shift()); ) {
    const { data } = await tesseract.recognize(`pages/${job.file}`, {}, { tsv: true, text: false });
    const { words, extra } = match(boxes, wordsOf(data.tsv));
    const row = { grain: job.grain, size: job.size, fix: job.fix, words: words.length, right: words.filter((w) => w.read === w.truth).length, extra: extra.length };
    rows.push(row);
    console.log(JSON.stringify(row));
  }
  await tesseract.terminate();
}
await Promise.all([work(), work(), work()]);
rows.sort((a, b) => a.size - b.size || a.grain - b.grain || a.fix.localeCompare(b.fix));
writeFileSync('limits.json', `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
