// CSV parsing, validation and export. Pure functions, unit tested.
import { PLATFORMS, POST_TYPES } from './analytics.js';

export const MAX_ROWS = 2000;
export const POST_COLUMNS = ['platform', 'date', 'type', 'caption', 'likes', 'comments', 'shares', 'reach', 'impressions', 'hashtags'];
export const DAILY_COLUMNS = ['platform', 'date', 'followers', 'following', 'likes', 'comments', 'shares', 'reach', 'impressions'];

export const POST_TEMPLATE = `${POST_COLUMNS.join(',')}\nInstagram,2026-01-15,Image,"Behind the scenes of our launch week",320,41,18,5400,7200,#launch #team\nX,2026-01-16,Text,"Three lessons from shipping every week",95,12,30,3100,4800,#buildinpublic\n`;
export const DAILY_TEMPLATE = `${DAILY_COLUMNS.join(',')}\nInstagram,2026-01-15,12040,310,520,64,22,8100,11200\nInstagram,2026-01-16,12071,310,488,51,19,7600,10300\n`;

/** RFC 4180 style parser: quoted fields, escaped quotes, commas and newlines inside quotes. */
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((v) => v.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v.trim() !== '')) rows.push(row);
  return rows;
}

export function detectKind(headers) {
  const h = headers.map((x) => x.trim().toLowerCase());
  if (h.includes('caption')) return 'posts';
  if (h.includes('followers') && h.includes('date')) return 'daily';
  return null;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function cleanDate(v) {
  const m = DATE_RE.exec((v || '').trim());
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

function cleanInt(v, { required = false } = {}) {
  const s = (v ?? '').toString().replace(/[,\s]/g, '');
  if (s === '') return required ? NaN : 0;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= 1e10 ? Math.round(n) : NaN;
}

function cleanPlatform(v) {
  const s = (v || '').trim().toLowerCase();
  if (s === 'twitter') return 'X';
  return PLATFORMS.find((p) => p.toLowerCase() === s) || null;
}

function cleanType(v) {
  const s = (v || '').trim().toLowerCase();
  if (s === 'reel') return 'Video';
  return POST_TYPES.find((t) => t.toLowerCase() === s) || 'Image';
}

export function extractHashtags(text) {
  const tags = (text || '').match(/#[\p{L}\p{N}_]{1,40}/gu) || [];
  return [...new Set(tags.map((t) => t.slice(1).toLowerCase()))].slice(0, 15);
}

/** Small, stable hash so re-importing the same row overwrites instead of duplicating. */
export function hashId(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function indexHeaders(headerRow) {
  const idx = {};
  headerRow.forEach((h, i) => {
    idx[h.trim().toLowerCase()] = i;
  });
  return idx;
}

export function normalizePosts(rows) {
  const idx = indexHeaders(rows[0]);
  const out = [];
  const errors = [];
  rows.slice(1, MAX_ROWS + 1).forEach((r, n) => {
    const line = n + 2;
    const get = (k) => (idx[k] != null ? r[idx[k]] : '');
    const platform = cleanPlatform(get('platform'));
    const date = cleanDate(get('date'));
    const nums = {};
    for (const k of ['likes', 'comments', 'shares', 'reach', 'impressions']) nums[k] = cleanInt(get(k));
    if (!platform) return errors.push(`Row ${line}: platform "${get('platform')}" is not recognised.`);
    if (!date) return errors.push(`Row ${line}: date must look like 2026-01-31.`);
    if (Object.values(nums).some(Number.isNaN)) return errors.push(`Row ${line}: numbers must be whole numbers, 0 or higher.`);
    const caption = (get('caption') || '').trim().slice(0, 500);
    const tagText = get('hashtags') || '';
    const hashtags = [...new Set([...extractHashtags(tagText), ...extractHashtags(caption)])].slice(0, 15);
    out.push({
      id: `p_${hashId(`${platform}|${date}|${caption}`)}`,
      platform,
      date,
      type: cleanType(get('type')),
      caption,
      hashtags,
      ...nums,
    });
  });
  if (rows.length - 1 > MAX_ROWS) errors.push(`Only the first ${MAX_ROWS} rows were read.`);
  return { items: out, errors };
}

export function normalizeDaily(rows) {
  const idx = indexHeaders(rows[0]);
  const out = [];
  const errors = [];
  rows.slice(1, MAX_ROWS + 1).forEach((r, n) => {
    const line = n + 2;
    const get = (k) => (idx[k] != null ? r[idx[k]] : '');
    const platform = cleanPlatform(get('platform'));
    const date = cleanDate(get('date'));
    const followers = cleanInt(get('followers'), { required: true });
    const following = cleanInt(get('following'));
    const nums = {};
    for (const k of ['likes', 'comments', 'shares', 'reach', 'impressions']) nums[k] = cleanInt(get(k));
    if (!platform) return errors.push(`Row ${line}: platform "${get('platform')}" is not recognised.`);
    if (!date) return errors.push(`Row ${line}: date must look like 2026-01-31.`);
    if (Number.isNaN(followers) || Number.isNaN(following) || Object.values(nums).some(Number.isNaN)) {
      return errors.push(`Row ${line}: numbers must be whole numbers, 0 or higher.`);
    }
    out.push({ id: `${platform}_${date}`, platform, date, followers, following, ...nums });
  });
  if (rows.length - 1 > MAX_ROWS) errors.push(`Only the first ${MAX_ROWS} rows were read.`);
  return { items: out, errors };
}

/** Reads CSV text and returns { kind, items, errors }. */
export function readImport(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return { kind: null, items: [], errors: ['The file has no data rows.'] };
  const kind = detectKind(rows[0]);
  if (!kind) {
    return {
      kind: null,
      items: [],
      errors: ['Could not tell what this file contains. Use the posts or daily stats template (see the download buttons).'],
    };
  }
  const result = kind === 'posts' ? normalizePosts(rows) : normalizeDaily(rows);
  return { kind, ...result };
}

/* ---------- export ---------- */

// Cells starting with = + - @ can run as formulas in spreadsheet apps, so they are neutralised.
function safeCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(columns, rows) {
  const head = columns.map((c) => safeCell(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => safeCell(c.get(r))).join(','));
  return [head, ...body].join('\n');
}
