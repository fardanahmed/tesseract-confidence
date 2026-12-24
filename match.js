/** Numbers from 0 to 1 that come out the same every time (mulberry32). */
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The words of Tesseract's TSV output: level 5 rows with text. */
export const wordsOf = (tsv) =>
  tsv.trim().split('\n').map((line) => line.split('\t')).filter((c) => c[0] === '5' && c[11]?.trim())
    .map((c) => ({ x: +c[6], y: +c[7], w: +c[8], h: +c[9], conf: +c[10], text: c[11].trim() }));

/**
 * What Tesseract gave for each word on the page. A piece belongs to a word when its middle is inside the word's box.
 * Several pieces are joined, and the lowest confidence counts. A word without a piece was not found.
 */
export function match(boxes, found) {
  const out = boxes.map((b) => ({ truth: b.text, pieces: [] }));
  const extra = [];
  for (const f of found) {
    const x = f.x + f.w / 2;
    const y = f.y + f.h / 2;
    const i = boxes.findIndex((b) => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y && y <= b.y + b.h);
    if (i < 0) extra.push({ read: f.text, conf: f.conf });
    else out[i].pieces.push(f);
  }
  const words = out.map(({ truth, pieces }) => {
    if (!pieces.length) return { truth, read: null, conf: null };
    pieces.sort((a, b) => a.x - b.x);
    const read = pieces.map((p) => p.text).join('').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    return { truth, read, conf: Math.min(...pieces.map((p) => p.conf)) };
  });
  return { words, extra };
}

/** If a person checks every word under `line`: the share they look at, and the mistakes that still get through. */
export function checking(words, line) {
  const found = words.filter((w) => w.read !== null);
  const under = found.filter((w) => w.conf < line);
  const over = found.filter((w) => w.conf >= line);
  const wrong = over.filter((w) => w.read !== w.truth);
  return { look: under.length / found.length, missed: wrong.length, of: found.filter((w) => w.read !== w.truth).length, rightOverLine: over.length ? 1 - wrong.length / over.length : null };
}

/** The made-up values of text.js, each with the rule any program could check without seeing the page. */
export const FORMS = {
  date: (s) => { const m = /^(\d\d)\/(\d\d)\/\d{4}$/.exec(s); return !!m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12; },
  time: (s) => { const m = /^(\d\d):(\d\d)$/.exec(s); return !!m && +m[1] < 24 && +m[2] < 60; },
  amount: (s) => /^\d{1,3}(,\d{3})*\.\d\d$/.test(s),
  code: (s) => /^[A-Z]{2}-\d{5}$/.test(s),
  count: (s) => /^\d+$/.test(s),
};
export const formOf = (s) => Object.keys(FORMS).find((k) => FORMS[k](s));
