import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_TEMPLATE, POST_TEMPLATE, parseCSV, readImport, toCSV, hashId } from '../src/lib/csv.js';

test('parser handles quotes, commas and newlines inside fields', () => {
  const rows = parseCSV('a,b\n"x, y","line1\nline2"\n"he said ""hi""",2\n');
  assert.deepEqual(rows[1], ['x, y', 'line1\nline2']);
  assert.deepEqual(rows[2], ['he said "hi"', '2']);
});

test('posts template imports cleanly', () => {
  const r = readImport(POST_TEMPLATE);
  assert.equal(r.kind, 'posts');
  assert.equal(r.errors.length, 0);
  assert.equal(r.items.length, 2);
  assert.deepEqual(r.items[0].hashtags, ['launch', 'team']);
  assert.equal(r.items[0].likes, 320);
});

test('daily template imports cleanly', () => {
  const r = readImport(DAILY_TEMPLATE);
  assert.equal(r.kind, 'daily');
  assert.equal(r.errors.length, 0);
  assert.equal(r.items[0].id, 'Instagram_2026-01-15');
  assert.equal(r.items[0].followers, 12040);
});

test('bad rows are reported, good rows still import', () => {
  const csv = 'platform,date,followers,likes\nInstagram,2026-01-01,100,5\nMyspace,2026-01-02,100,5\nX,31/12/2026,100,5\nX,2026-01-03,abc,5\n';
  const r = readImport(csv);
  assert.equal(r.items.length, 1);
  assert.equal(r.errors.length, 3);
});

test('impossible dates are rejected', () => {
  const r = readImport('platform,date,followers\nX,2026-02-31,10\n');
  assert.equal(r.items.length, 0);
});

test('unknown files are refused with a helpful message', () => {
  const r = readImport('name,age\nAda,30\n');
  assert.equal(r.kind, null);
  assert.ok(r.errors[0].includes('template'));
});

test('hash ids are stable', () => {
  assert.equal(hashId('a'), hashId('a'));
  assert.notEqual(hashId('a'), hashId('b'));
});

test('export neutralises spreadsheet formulas and escapes quotes', () => {
  const csv = toCSV(
    [
      { label: 'caption', get: (r) => r.caption },
      { label: 'n', get: (r) => r.n },
    ],
    [{ caption: '=HYPERLINK("http://x")', n: 1 }, { caption: 'plain, with comma', n: 2 }],
  );
  const lines = csv.split('\n');
  assert.ok(lines[1].startsWith('"\'=HYPERLINK'));
  assert.equal(lines[2], '"plain, with comma",2');
});
