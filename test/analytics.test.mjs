import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTERS,
  addDays,
  buildNotifications,
  buildReport,
  downsample,
  filterPosts,
  goalPercent,
  levelOf,
  postRate,
  pulseScore,
  summarize,
  topHashtags,
  weekStart,
} from '../src/lib/analytics.js';
import { generateDemo } from '../src/lib/demo.js';

const END = '2026-06-30';
const ds = generateDemo({ seed: 7, end: END, days: 200 });

test('demo data is deterministic', () => {
  const again = generateDemo({ seed: 7, end: END, days: 200 });
  assert.equal(JSON.stringify(ds.posts.slice(0, 5)), JSON.stringify(again.posts.slice(0, 5)));
  assert.equal(ds.daily.length, 4 * 200);
});

test('date helpers', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(weekStart('2026-12-09'), '2026-12-07'); // Wednesday -> Monday
  assert.equal(weekStart('2026-12-06'), '2026-11-30'); // Sunday -> previous Monday
});

test('summary totals add up and respect the range', () => {
  const s = summarize(ds, { ...DEFAULT_FILTERS, preset: '30d' });
  assert.equal(s.range.to, END);
  assert.equal(s.days, 30);
  const manual = ds.daily
    .filter((r) => r.date >= s.range.from && r.date <= s.range.to)
    .reduce((t, r) => t + r.likes, 0);
  assert.equal(s.totals.likes, manual);
  assert.ok(s.totals.followers > 0);
  assert.ok(s.totals.followerChange > 0);
  assert.ok(s.series.length <= 30 && s.series.length > 0);
});

test('platform filter narrows results', () => {
  const all = summarize(ds, DEFAULT_FILTERS);
  const ig = summarize(ds, { ...DEFAULT_FILTERS, platform: 'Instagram' });
  assert.ok(ig.totals.reach < all.totals.reach);
  assert.ok(ig.totals.followers < all.totals.followers);
  assert.equal(ig.byPlatform.length, 1);
});

test('engagement rate is interactions divided by reach', () => {
  const s = summarize(ds, DEFAULT_FILTERS);
  const expected = ((s.totals.likes + s.totals.comments + s.totals.shares) / s.totals.reach) * 100;
  assert.ok(Math.abs(s.totals.engagementRate - expected) < 1e-9);
});

test('levels and post filters', () => {
  assert.equal(levelOf(1), 'low');
  assert.equal(levelOf(4), 'medium');
  assert.equal(levelOf(9), 'high');
  const range = { from: '2026-01-01', to: END };
  const high = filterPosts(ds.posts, { ...DEFAULT_FILTERS, level: 'high' }, range);
  assert.ok(high.every((p) => postRate(p) >= 6));
  const videos = filterPosts(ds.posts, { ...DEFAULT_FILTERS, type: 'Video' }, range);
  assert.ok(videos.length > 0 && videos.every((p) => p.type === 'Video'));
  const search = filterPosts(ds.posts, { ...DEFAULT_FILTERS, query: 'dashboard' }, range);
  assert.ok(search.every((p) => `${p.caption} ${p.hashtags.join(' ')}`.toLowerCase().includes('dashboard')));
});

test('reports bucket correctly', () => {
  const s = summarize(ds, { ...DEFAULT_FILTERS, preset: '90d' });
  const weekly = buildReport(s.series, 'weekly');
  const monthly = buildReport(s.series, 'monthly');
  const daily = buildReport(s.series, 'daily');
  assert.equal(daily.length, s.series.length);
  assert.ok(weekly.length < daily.length && monthly.length < weekly.length);
  const totalReach = s.series.reduce((t, r) => t + r.reach, 0);
  assert.equal(
    weekly.reduce((t, r) => t + r.reach, 0),
    totalReach,
  );
});

test('downsample keeps totals and caps the point count', () => {
  const big = Array.from({ length: 1000 }, (_, i) => ({ date: addDays('2024-01-01', i), followers: i, likes: 2, comments: 1, shares: 1, reach: 10, impressions: 12, engagement: 4 }));
  const small = downsample(big, 100);
  assert.ok(small.length <= 100);
  assert.equal(small.reduce((t, r) => t + r.likes, 0), 2000);
});

test('hashtags, pulse score, goals and notifications', () => {
  const tags = topHashtags(ds.posts);
  assert.ok(tags.length > 0 && tags[0].avgRate >= tags[tags.length - 1].avgRate);
  const p = pulseScore(summarize(ds, DEFAULT_FILTERS));
  assert.ok(p.score >= 0 && p.score <= 100);
  assert.equal(p.parts.reduce((t, x) => t + x.points, 0), p.score);
  assert.equal(goalPercent(50, 100), 50);
  assert.equal(goalPercent(500, 100), 100);
  assert.equal(goalPercent(5, 0), 0);
  const n = buildNotifications(ds);
  assert.ok(n.some((x) => x.kind === 'report'));
  assert.equal(new Set(n.map((x) => x.id)).size, n.length);
});

test('empty dataset never throws', () => {
  const empty = { accounts: [], daily: [], posts: [] };
  const s = summarize(empty, DEFAULT_FILTERS);
  assert.equal(s.totals.followers, 0);
  assert.deepEqual(s.series, []);
  assert.deepEqual(buildNotifications(empty), []);
});
