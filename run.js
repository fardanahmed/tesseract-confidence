// Draws every page in four ways, lets Tesseract read it and writes down each word with its confidence: node run.js
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createWorker, OEM } from 'tesseract.js';
import { match, wordsOf } from './match.js';

const font = (path) => pathToFileURL(createRequire(import.meta.url).resolve(path)).href;
const FONTS = `@font-face{font-family:print;src:url(${font('@fontsource/tinos/files/tinos-latin-400-normal.woff2')})}
@font-face{font-family:hand;src:url(${font('@fontsource/kalam/files/kalam-latin-400-normal.woff2')})}`;

// The four ways, chosen before any result was seen. An A4 page at 200 dots per inch, 11 point letters.
const WAYS = {
  'clean print': {},
  'phone picture': { blur: 1.6, noise: 18, quality: 0.4 },
  'faded print': { ink: '#a8a8a8', paper: '#ececec', noise: 18 },
  'handwriting font': { font: 'hand' },
};
const page = (words, way) => `<!doctype html><meta charset=utf-8><style>${FONTS}
body{margin:0;padding:120px;width:1414px;background:${way.paper ?? '#fff'};color:${way.ink ?? '#111'};font:30px/1.6 ${way.font ?? 'print'}}span{white-space:nowrap}</style>
<p>${words.map((w) => `<span>${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ')}</p>`;

/** In the browser: blur, grain and JPEG, like a quick picture with a phone. */
async function wear({ png, blur = 0, noise = 0, quality, seed }) {
  const image = new Image();
  image.src = `data:image/png;base64,${png}`;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
  const c = canvas.getContext('2d');
  c.filter = blur ? `blur(${blur}px)` : 'none';
  c.drawImage(image, 0, 0);
  if (noise) {
    let s = seed;
    const next = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
    const d = c.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < d.data.length; i += 4) {
      const n = (next() + next() + next() - 1.5) * 2 * noise; // about normal, spread = noise
      for (let k = 0; k < 3; k++) d.data[i + k] += n;
    }
    c.putImageData(d, 0, 0);
  }
  return canvas.toDataURL(quality ? 'image/jpeg' : 'image/png', quality).split(',')[1];
}

const text = JSON.parse(readFileSync('text.json', 'utf8'));
const jobs = Object.keys(WAYS).flatMap((way) => ['story', 'values'].flatMap((kind) => text[kind].map((words, i) => ({ way, kind, i, words }))));
mkdirSync('pages', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const rows = [];
const extras = [];

async function work() {
  const tesseract = await createWorker('eng', OEM.LSTM_ONLY);
  const tab = await browser.newPage({ viewport: { width: 1654, height: 2339 } });
  for (let job; (job = jobs.shift()); ) {
    const way = WAYS[job.way];
    await tab.goto('about:blank');
    writeFileSync(`pages/${job.way} ${job.kind} ${job.i}.html`, page(job.words, way));
    await tab.goto(pathToFileURL(`pages/${job.way} ${job.kind} ${job.i}.html`).href);
    await tab.evaluate(() => document.fonts.ready);
    const boxes = await tab.$$eval('span', (all) => all.map((s) => { const b = s.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, text: s.textContent }; }));
    if (boxes.some((b) => b.h > 60)) throw new Error('A word runs over two lines, its box would cover others.');
    let png = (await tab.screenshot({ fullPage: true })).toString('base64');
    if (way.noise) png = await tab.evaluate(wear, { png, ...way, seed: job.i + 1 });
    const file = `pages/${job.way} ${job.kind} ${job.i}.${way.quality ? 'jpg' : 'png'}`;
    writeFileSync(file, Buffer.from(png, 'base64'));
    const { data } = await tesseract.recognize(file, {}, { tsv: true, text: false });
    const { words, extra } = match(boxes, wordsOf(data.tsv));
    rows.push(...words.map((w) => ({ way: job.way, kind: job.kind, page: job.i, ...w })));
    extras.push(...extra.map((e) => ({ way: job.way, kind: job.kind, page: job.i, ...e })));
    console.log(job.way, job.kind, job.i, `${words.filter((w) => w.read === w.truth).length} of ${words.length}`);
  }
  await tesseract.terminate();
}
await Promise.all([work(), work()]);
await browser.close();
const order = (a, b) => Object.keys(WAYS).indexOf(a.way) - Object.keys(WAYS).indexOf(b.way) || a.kind.localeCompare(b.kind) || a.page - b.page;
writeFileSync('results.json', JSON.stringify({ words: rows.sort(order), extra: extras.sort(order) }).replace(/\},\{/g, '},\n{'));
