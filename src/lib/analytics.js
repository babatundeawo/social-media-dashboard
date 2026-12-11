// Pure analytics helpers. No React, no browser APIs, so they can be unit tested with `node --test`.

export const PLATFORMS = ['Instagram', 'Facebook', 'X', 'TikTok', 'LinkedIn', 'YouTube', 'Other'];
export const POST_TYPES = ['Image', 'Video', 'Carousel', 'Text'];
export const LEVELS = ['low', 'medium', 'high'];
export const PRESETS = [
  { id: '7d', label: '7 days', days: 7 },
  { id: '30d', label: '30 days', days: 30 },
  { id: '90d', label: '90 days', days: 90 },
  { id: '12m', label: '12 months', days: 365 },
  { id: 'custom', label: 'Custom', days: 0 },
];

/* ---------- dates (ISO yyyy-mm-dd strings, always UTC) ---------- */

export const toISO = (d) => d.toISOString().slice(0, 10);
export const parseISO = (s) => new Date(`${s}T00:00:00Z`);
export const addDays = (iso, n) => toISO(new Date(parseISO(iso).getTime() + n * 86400000));
export const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const todayISO = () => toISO(new Date());

export function* eachDay(from, to) {
  for (let d = from; d <= to; d = addDays(d, 1)) yield d;
}

export function weekStart(iso) {
  const day = parseISO(iso).getUTCDay(); // 0 = Sunday
  return addDays(iso, -((day + 6) % 7)); // Monday
}

/* ---------- per-post metrics ---------- */

export const interactions = (p) => (p.likes || 0) + (p.comments || 0) + (p.shares || 0);
export const postRate = (p) => (p.reach > 0 ? (interactions(p) / p.reach) * 100 : 0);
export const levelOf = (rate) => (rate < 3 ? 'low' : rate < 6 ? 'medium' : 'high');

/* ---------- dataset helpers ---------- */

export const emptyDataset = () => ({ accounts: [], daily: [], posts: [] });
export const isEmpty = (ds) => !ds || (!ds.accounts.length && !ds.daily.length && !ds.posts.length);

export function dataBounds(ds) {
  const dates = [...ds.daily.map((r) => r.date), ...ds.posts.map((p) => p.date)].sort();
  if (!dates.length) {
    const t = todayISO();
    return { min: t, max: t };
  }
  return { min: dates[0], max: dates[dates.length - 1] };
}

export function resolveRange(filters, ds) {
  const { max, min } = dataBounds(ds);
  if (filters.preset === 'custom' && filters.from && filters.to && filters.from <= filters.to) {
    return { from: filters.from, to: filters.to };
  }
  const preset = PRESETS.find((p) => p.id === filters.preset) || PRESETS[1];
  const days = preset.days || 30;
  const from = addDays(max, -(days - 1));
  return { from: from < min ? min : from, to: max };
}

export const DEFAULT_FILTERS = {
  preset: '30d',
  from: '',
  to: '',
  platform: 'all',
  type: 'all',
  level: 'all',
  query: '',
};

/* ---------- filtering ---------- */

export function filterPosts(posts, filters, range) {
  const q = (filters.query || '').trim().toLowerCase();
  return posts.filter((p) => {
    if (range && (p.date < range.from || p.date > range.to)) return false;
    if (filters.platform !== 'all' && p.platform !== filters.platform) return false;
    if (filters.type !== 'all' && p.type !== filters.type) return false;
    if (filters.level !== 'all' && levelOf(postRate(p)) !== filters.level) return false;
    if (q && !(`${p.caption} ${(p.hashtags || []).join(' ')}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

function filterDaily(daily, platform, range) {
  return daily.filter(
    (r) => (platform === 'all' || r.platform === platform) && r.date >= range.from && r.date <= range.to,
  );
}

/* ---------- summary ---------- */

function sumMetrics(rows) {
  const t = { likes: 0, comments: 0, shares: 0, reach: 0, impressions: 0 };
  for (const r of rows) {
    t.likes += r.likes || 0;
    t.comments += r.comments || 0;
    t.shares += r.shares || 0;
    t.reach += r.reach || 0;
    t.impressions += r.impressions || 0;
  }
  return t;
}

function latestFollowers(ds, platform, onOrBefore) {
  const rows = ds.daily.filter(
    (r) => r.platform === platform && r.date <= onOrBefore && typeof r.followers === 'number',
  );
  if (!rows.length) return null;
  return rows.reduce((a, b) => (b.date > a.date ? b : a)).followers;
}

function platformsIn(ds, platform) {
  const set = new Set([...ds.accounts.map((a) => a.platform), ...ds.daily.map((r) => r.platform)]);
  return [...set].filter((p) => platform === 'all' || p === platform);
}

function followersAt(ds, platform, date) {
  let total = 0;
  let known = false;
  for (const p of platformsIn(ds, platform)) {
    const v = latestFollowers(ds, p, date);
    if (v != null) {
      total += v;
      known = true;
    }
  }
  return known ? total : null;
}

function periodTotals(ds, filters, range) {
  const daily = filterDaily(ds.daily, filters.platform, range);
  const posts = filterPosts(ds.posts, filters, range);
  const hasDaily = daily.length > 0;
  const m = hasDaily ? sumMetrics(daily) : sumMetrics(posts);
  const inter = m.likes + m.comments + m.shares;
  return {
    ...m,
    posts: posts.length,
    interactions: inter,
    engagementRate: m.reach > 0 ? (inter / m.reach) * 100 : 0,
    hasDaily,
  };
}

const pct = (cur, prev) => (prev > 0 ? ((cur - prev) / prev) * 100 : null);

export function summarize(ds, filters) {
  const range = resolveRange(filters, ds);
  const days = diffDays(range.from, range.to) + 1;
  const prevRange = { from: addDays(range.from, -days), to: addDays(range.from, -1) };

  const cur = periodTotals(ds, filters, range);
  const prev = periodTotals(ds, filters, prevRange);

  let followers = followersAt(ds, filters.platform, range.to);
  if (followers == null) {
    followers = ds.accounts
      .filter((a) => filters.platform === 'all' || a.platform === filters.platform)
      .reduce((s, a) => s + (a.followers || 0), 0);
  }
  const startFollowers = followersAt(ds, filters.platform, addDays(range.from, -1));
  const followerChange = startFollowers != null && followers != null ? followers - startFollowers : null;

  return {
    range,
    prevRange,
    days,
    totals: { ...cur, followers, followerChange, startFollowers },
    deltas: {
      likes: pct(cur.likes, prev.likes),
      comments: pct(cur.comments, prev.comments),
      reach: pct(cur.reach, prev.reach),
      posts: pct(cur.posts, prev.posts),
      engagementRate: prev.engagementRate > 0 ? cur.engagementRate - prev.engagementRate : null,
      followers: startFollowers > 0 ? pct(followers, startFollowers) : null,
    },
    series: buildSeries(ds, filters, range),
    byPlatform: byPlatform(ds, filters, range),
  };
}

/* ---------- time series ---------- */

export function buildSeries(ds, filters, range) {
  const daily = filterDaily(ds.daily, filters.platform, range);
  if (!daily.length) return [];
  const platforms = [...new Set(daily.map((r) => r.platform))];
  // Carry followers forward per platform, starting from the last value before the range.
  const last = {};
  for (const p of platforms) last[p] = latestFollowers(ds, p, addDays(range.from, -1));
  const byKey = new Map(daily.map((r) => [`${r.platform}|${r.date}`, r]));
  const out = [];
  for (const date of eachDay(range.from, range.to)) {
    const row = { date, followers: 0, likes: 0, comments: 0, shares: 0, reach: 0, impressions: 0 };
    let any = false;
    for (const p of platforms) {
      const r = byKey.get(`${p}|${date}`);
      if (r) {
        any = true;
        if (typeof r.followers === 'number') last[p] = r.followers;
        row.likes += r.likes || 0;
        row.comments += r.comments || 0;
        row.shares += r.shares || 0;
        row.reach += r.reach || 0;
        row.impressions += r.impressions || 0;
      }
      row.followers += last[p] || 0;
    }
    if (any) {
      row.engagement = row.likes + row.comments + row.shares;
      out.push(row);
    }
  }
  return out;
}

/** Keeps charts fast on large datasets: at most `max` points, additive metrics summed, followers averaged. */
export function downsample(series, max = 120) {
  if (series.length <= max) return series;
  const size = Math.ceil(series.length / max);
  const out = [];
  for (let i = 0; i < series.length; i += size) {
    const chunk = series.slice(i, i + size);
    const row = { date: chunk[0].date, followers: chunk[chunk.length - 1].followers };
    for (const k of ['likes', 'comments', 'shares', 'reach', 'impressions', 'engagement']) {
      row[k] = chunk.reduce((s, r) => s + (r[k] || 0), 0);
    }
    out.push(row);
  }
  return out;
}

/* ---------- platform breakdown ---------- */

export function byPlatform(ds, filters, range) {
  const out = [];
  for (const platform of platformsIn(ds, filters.platform)) {
    const f = { ...filters, platform };
    const t = periodTotals(ds, f, range);
    const followers =
      latestFollowers(ds, platform, range.to) ??
      ds.accounts.filter((a) => a.platform === platform).reduce((s, a) => s + (a.followers || 0), 0);
    out.push({ platform, followers, ...t });
  }
  return out.sort((a, b) => b.followers - a.followers);
}

/* ---------- reports ---------- */

export const REPORT_PERIODS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

function bucketKey(date, period) {
  if (period === 'daily') return date;
  if (period === 'weekly') return weekStart(date);
  if (period === 'monthly') return date.slice(0, 7);
  return date.slice(0, 4);
}

function bucketLabel(key, period) {
  if (period === 'weekly') return `Week of ${key}`;
  return key;
}

export function buildReport(series, period) {
  const groups = new Map();
  for (const r of series) {
    const key = bucketKey(r.date, period);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const rows = [];
  let prevFollowers = null;
  for (const key of [...groups.keys()].sort()) {
    const g = groups.get(key);
    const sum = (k) => g.reduce((s, r) => s + (r[k] || 0), 0);
    const followers = g[g.length - 1].followers;
    const start = prevFollowers ?? g[0].followers;
    const reach = sum('reach');
    const engagement = sum('likes') + sum('comments') + sum('shares');
    rows.push({
      key,
      label: bucketLabel(key, period),
      reach,
      impressions: sum('impressions'),
      engagement,
      engagementRate: reach > 0 ? (engagement / reach) * 100 : 0,
      followers,
      growth: followers - start,
    });
    prevFollowers = followers;
  }
  return rows;
}

/* ---------- hashtags, insights, pulse score ---------- */

export function topHashtags(posts, n = 8) {
  const map = new Map();
  for (const p of posts) {
    for (const raw of p.hashtags || []) {
      const tag = raw.toLowerCase();
      const e = map.get(tag) || { tag, posts: 0, interactions: 0, rateSum: 0 };
      e.posts += 1;
      e.interactions += interactions(p);
      e.rateSum += postRate(p);
      map.set(tag, e);
    }
  }
  return [...map.values()]
    .map((e) => ({ tag: e.tag, posts: e.posts, interactions: e.interactions, avgRate: e.rateSum / e.posts }))
    .sort((a, b) => b.avgRate - a.avgRate || b.posts - a.posts)
    .slice(0, n);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function groupAverage(posts, keyFn, minGroup) {
  const map = new Map();
  for (const p of posts) {
    const k = keyFn(p);
    const e = map.get(k) || { key: k, n: 0, sum: 0 };
    e.n += 1;
    e.sum += postRate(p);
    map.set(k, e);
  }
  return [...map.values()].filter((e) => e.n >= minGroup).map((e) => ({ key: e.key, n: e.n, avg: e.sum / e.n }));
}

export function buildInsights(summary, posts) {
  const out = [];
  const t = summary.totals;
  if (t.followerChange != null) {
    const dir = t.followerChange >= 0 ? 'grew' : 'fell';
    out.push({
      id: 'followers',
      title: `Audience ${dir} by ${Math.abs(t.followerChange).toLocaleString('en')}`,
      body:
        summary.deltas.followers != null
          ? `That is ${Math.abs(summary.deltas.followers).toFixed(1)}% ${t.followerChange >= 0 ? 'up' : 'down'} across the selected ${summary.days} days.`
          : `Across the selected ${summary.days} days.`,
    });
  }
  if (summary.deltas.engagementRate != null) {
    const d = summary.deltas.engagementRate;
    out.push({
      id: 'rate',
      title: `Engagement rate is ${d >= 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(1)} points`,
      body: `Now ${t.engagementRate.toFixed(1)}% compared with the previous ${summary.days} days.`,
    });
  }
  const overall = posts.length ? posts.reduce((s, p) => s + postRate(p), 0) / posts.length : 0;
  const types = groupAverage(posts, (p) => p.type, 3).sort((a, b) => b.avg - a.avg);
  if (types.length >= 2 && overall > 0) {
    const best = types[0];
    out.push({
      id: 'type',
      title: `${best.key} posts perform best`,
      body: `They average a ${best.avg.toFixed(1)}% engagement rate, against ${overall.toFixed(1)}% across all posts (${best.n} posts).`,
    });
  }
  const days = groupAverage(posts, (p) => parseISO(p.date).getUTCDay(), 3).sort((a, b) => b.avg - a.avg);
  if (days.length >= 3) {
    out.push({
      id: 'day',
      title: `${WEEKDAYS[days[0].key]} is your strongest day`,
      body: `Posts published on ${WEEKDAYS[days[0].key]}s average ${days[0].avg.toFixed(1)}% engagement (${days[0].n} posts).`,
    });
  }
  const tags = topHashtags(posts.filter(Boolean), 20).filter((h) => h.posts >= 2);
  if (tags.length) {
    out.push({
      id: 'tag',
      title: `#${tags[0].tag.replace(/^#/, '')} leads your hashtags`,
      body: `Used ${tags[0].posts} times with an average ${tags[0].avgRate.toFixed(1)}% engagement rate.`,
    });
  }
  return out;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/**
 * Pulse score, 0 to 100. Transparent and simple:
 *   40 points  engagement rate        (8% or more scores full marks)
 *   35 points  follower growth        (5% growth or more scores full marks)
 *   25 points  posting consistency    (5 posts per week or more scores full marks)
 */
export function pulseScore(summary) {
  const t = summary.totals;
  const growthPct = t.startFollowers > 0 && t.followerChange != null ? (t.followerChange / t.startFollowers) * 100 : 0;
  const perWeek = t.posts / (summary.days / 7);
  const parts = [
    { id: 'engagement', label: 'Engagement rate', value: t.engagementRate, display: `${t.engagementRate.toFixed(1)}%`, points: Math.round(40 * clamp01(t.engagementRate / 8)), max: 40 },
    { id: 'growth', label: 'Follower growth', value: growthPct, display: `${growthPct.toFixed(1)}%`, points: Math.round(35 * clamp01(growthPct / 5)), max: 35 },
    { id: 'consistency', label: 'Posts per week', value: perWeek, display: perWeek.toFixed(1), points: Math.round(25 * clamp01(perWeek / 5)), max: 25 },
  ];
  return { score: parts.reduce((s, p) => s + p.points, 0), parts };
}

/* ---------- goals ---------- */

export const GOAL_METRICS = [
  { id: 'followers', label: 'Total followers', unit: '' },
  { id: 'engagementRate', label: 'Engagement rate (last 30 days)', unit: '%' },
  { id: 'reach', label: 'Reach (last 30 days)', unit: '' },
  { id: 'posts', label: 'Posts (last 30 days)', unit: '' },
];

export function goalCurrent(goal, ds) {
  const s = summarize(ds, { ...DEFAULT_FILTERS, preset: '30d' });
  if (goal.metric === 'followers') return s.totals.followers;
  if (goal.metric === 'engagementRate') return s.totals.engagementRate;
  if (goal.metric === 'reach') return s.totals.reach;
  return s.totals.posts;
}

export const goalPercent = (current, target) => (target > 0 ? Math.max(0, Math.min(100, (current / target) * 100)) : 0);

/* ---------- notifications (derived from your data, no server involved) ---------- */

export function buildNotifications(ds) {
  const out = [];
  if (isEmpty(ds)) return out;
  const { max } = dataBounds(ds);
  const weekFrom = addDays(max, -6);

  const s = summarize(ds, { ...DEFAULT_FILTERS, preset: '7d' });
  if (s.totals.followerChange != null && s.totals.followerChange > 0) {
    out.push({
      id: `followers-${max}`,
      kind: 'followers',
      title: 'Followers are up',
      body: `You gained ${s.totals.followerChange.toLocaleString('en')} followers in the last 7 days.`,
      date: max,
    });
  }
  const recent = ds.posts.filter((p) => p.date >= addDays(max, -2) && p.comments > 0);
  if (recent.length) {
    const n = recent.reduce((sum, p) => sum + p.comments, 0);
    out.push({
      id: `comments-${max}`,
      kind: 'comments',
      title: 'New comments',
      body: `${n.toLocaleString('en')} comments on ${recent.length} recent post${recent.length === 1 ? '' : 's'}.`,
      date: max,
    });
  }
  out.push({
    id: `report-${weekStart(max)}`,
    kind: 'report',
    title: 'Weekly report is ready',
    body: `Your report for ${weekFrom} to ${max} is ready in Reports.`,
    date: max,
  });
  for (const a of ds.accounts) {
    const rows = ds.daily.filter((r) => r.platform === a.platform);
    const lastDate = rows.length ? rows.reduce((m, r) => (r.date > m ? r.date : m), '') : null;
    if (lastDate && diffDays(lastDate, max) > 14) {
      out.push({
        id: `issue-${a.id}-${max}`,
        kind: 'issue',
        title: `${a.platform} needs attention`,
        body: `No data for ${a.platform}${a.username ? ` (@${a.username})` : ''} since ${lastDate}. Import fresh stats.`,
        date: max,
      });
    }
  }
  return out;
}

/* ---------- formatting ---------- */

export const fmtNumber = (n) => (n == null || Number.isNaN(n) ? '-' : Math.round(n).toLocaleString('en'));
export const fmtCompact = (n) =>
  n == null || Number.isNaN(n) ? '-' : Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
export const fmtPercent = (n, digits = 1) => (n == null || Number.isNaN(n) ? '-' : `${n.toFixed(digits)}%`);
export const fmtDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const fmtShortDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });
