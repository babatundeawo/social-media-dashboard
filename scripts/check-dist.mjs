// Post-build sanity check. Fails the build with a readable message if the published site would be broken:
// missing files, manifest icons that do not exist, or assets that do not match the configured base path.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const problems = [];
const fail = (m) => problems.push(m);

if (!existsSync(join(dist, 'index.html'))) {
  console.error('Build check failed: dist/index.html is missing.');
  process.exit(1);
}

const html = readFileSync(join(dist, 'index.html'), 'utf8');
const manifestName = existsSync(join(dist, 'manifest.webmanifest')) ? 'manifest.webmanifest' : null;
if (!manifestName) fail('manifest.webmanifest was not generated.');
if (!existsSync(join(dist, 'sw.js'))) fail('Service worker (sw.js) was not generated.');
if (!/rel="manifest"/.test(html)) fail('index.html does not link the web app manifest.');
if (!/Content-Security-Policy/.test(html)) fail('The Content Security Policy meta tag is missing from index.html.');

// Work out the base path the build used from the first script tag.
const base = (html.match(/<script[^>]+src="([^"]*?)assets\//) || [])[1] ?? '/';

function localPath(url) {
  if (!url || /^(https?:|data:|mailto:|#)/.test(url)) return null;
  const clean = url.split('#')[0].split('?')[0];
  if (!clean.startsWith(base)) return `NOBASE:${clean}`;
  return clean.slice(base.length);
}

for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const rel = localPath(m[1]);
  if (rel === null) continue;
  if (rel.startsWith('NOBASE:')) fail(`index.html references ${rel.slice(7)} outside the base path "${base}".`);
  else if (rel && !existsSync(join(dist, rel))) fail(`index.html references a missing file: ${m[1]}`);
}

if (manifestName) {
  const manifest = JSON.parse(readFileSync(join(dist, manifestName), 'utf8'));
  if (manifest.start_url !== base) fail(`Manifest start_url "${manifest.start_url}" does not match the base path "${base}".`);
  if (manifest.scope !== base) fail(`Manifest scope "${manifest.scope}" does not match the base path "${base}".`);
  const need = [192, 512];
  for (const size of need) {
    if (!manifest.icons?.some((i) => i.sizes === `${size}x${size}` && i.purpose !== 'maskable')) fail(`Manifest has no ${size}x${size} icon.`);
  }
  if (!manifest.icons?.some((i) => i.purpose === 'maskable')) fail('Manifest has no maskable icon.');
  for (const i of [...(manifest.icons || []), ...(manifest.screenshots || [])]) {
    const rel = i.src.startsWith(base) ? i.src.slice(base.length) : i.src;
    if (!existsSync(join(dist, rel))) fail(`Manifest references a missing file: ${i.src}`);
  }
}

for (const f of ['404.html', 'robots.txt', 'sitemap.xml', 'og-image.png', 'apple-touch-icon.png']) {
  if (!existsSync(join(dist, f))) fail(`Expected file missing from the build: ${f}`);
}

let bytes = 0;
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) bytes += statSync(p).size;
  }
})(join(dist, 'assets'));

if (problems.length) {
  console.error('\nBuild check failed:\n' + problems.map((p) => ` - ${p}`).join('\n') + '\n');
  process.exit(1);
}
console.log(`Build check passed. Base path "${base}". JavaScript total ${(bytes / 1024).toFixed(0)} KB (before compression).`);
