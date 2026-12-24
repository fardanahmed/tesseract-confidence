import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checking, FORMS, formOf, match, random, wordsOf } from './match.js';

const boxes = [{ x: 0, y: 0, w: 50, h: 20, text: 'one' }, { x: 60, y: 0, w: 50, h: 20, text: 'two' }, { x: 120, y: 0, w: 50, h: 20, text: 'three' }];

test('pieces of one word are joined from left to right, with the lowest confidence', () => {
  const { words, extra } = match(boxes, [
    { x: 30, y: 2, w: 20, h: 15, conf: 40, text: 'e' },
    { x: 2, y: 2, w: 25, h: 15, conf: 90, text: 'on' },
    { x: 62, y: 2, w: 40, h: 15, conf: 95, text: 'tvvo' },
    { x: 300, y: 300, w: 5, h: 5, conf: 20, text: '.' },
  ]);
  assert.deepEqual(words, [{ truth: 'one', read: 'one', conf: 40 }, { truth: 'two', read: 'tvvo', conf: 95 }, { truth: 'three', read: null, conf: null }]);
  assert.deepEqual(extra, [{ read: '.', conf: 20 }]);
});

test('a word that was not found has no confidence, and checking cannot count it', () => {
  const words = [{ truth: 'a', read: 'a', conf: 90 }, { truth: 'b', read: 'x', conf: 95 }, { truth: 'c', read: 'y', conf: 30 }, { truth: 'd', read: 'd', conf: 40 }, { truth: 'e', read: null, conf: null }];
  assert.deepEqual(checking(words, 80), { look: 0.5, missed: 1, of: 2, rightOverLine: 0.5 });
  assert.equal(checking(words, 101).rightOverLine, null);
});

test('only word rows with text are taken from the TSV', () => {
  const row = (...c) => c.join('\t');
  const tsv = [row(1, 1, 0, 0, 0, 0, 0, 0, 100, 100, -1, ''), row(5, 1, 1, 1, 1, 1, 10, 20, 30, 40, 96.5, 'Hello'), row(5, 1, 1, 1, 1, 2, 1, 1, 1, 1, 95, ' ')].join('\n');
  assert.deepEqual(wordsOf(tsv), [{ x: 10, y: 20, w: 30, h: 40, conf: 96.5, text: 'Hello' }]);
});

test('the same start gives the same numbers', () => {
  const [a, b] = [random(7), random(7)];
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('every made-up value has a form, and a misread one that cannot exist does not fit it', () => {
  const values = JSON.parse(readFileSync(new URL('text.json', import.meta.url), 'utf8')).values.flat();
  assert.deepEqual(values.filter((v) => !formOf(v)), []);
  assert.deepEqual(['24/09/2021', '10:41', '1,791.93', 'CZ-97993', '3588'].map(formOf), ['date', 'time', 'amount', 'code', 'count']);
  assert.equal(FORMS.time('10:4]'), false);
  assert.equal(FORMS.date('41/09/2021'), false);
  assert.equal(FORMS.time('16:24'), true); // 14:24 read as 16:24: a time that exists, so only a person can see it
});
