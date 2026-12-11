// Renders every PNG icon from public/favicon.svg. Run once if you change the logo: npm run icons
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const svg = readFileSync('public/favicon.svg');
mkdirSync('public/icons', { recursive: true });

const render = (size) => sharp(svg, { density: 384 }).resize(size, size).png().toBuffer();

// Maskable icons need a safe zone: the artwork sits inside the central 80% on a full-bleed background.
async function maskable(size) {
  const inner = Math.round(size * 0.66);
  const art = await sharp(svg, { density: 384 }).resize(inner, inner).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: '#4f46e5' } })
    .composite([{ input: art, gravity: 'center' }])
    .png()
    .toBuffer();
}

writeFileSync('public/icons/icon-192.png', await render(192));
writeFileSync('public/icons/icon-512.png', await render(512));
writeFileSync('public/icons/maskable-512.png', await maskable(512));
writeFileSync('public/icons/favicon-32.png', await render(32));
writeFileSync('public/apple-touch-icon.png', await maskable(180));

// favicon.ico: a PNG payload wrapped in the ICO container.
const png48 = await render(48);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header[6] = 48;
header[7] = 48;
header.writeUInt16LE(1, 12);
header.writeUInt16LE(32, 14);
header.writeUInt32LE(png48.length, 14 + 4);
header.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([header, png48]));
console.log('Icons written.');
