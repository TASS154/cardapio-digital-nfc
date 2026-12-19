#!/usr/bin/env node
/** Gera os ícones PNG (PWA / tela inicial do iPhone) a partir de public/images/logo.svg. */
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const pub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const svg = readFileSync(path.join(pub, 'images', 'logo.svg'));
const out = path.join(pub, 'icons');
mkdirSync(out, { recursive: true });

const BG = { r: 22, g: 17, b: 13, alpha: 1 };
async function icon(size, file, padding = 0) {
  const inner = Math.round(size * (1 - padding * 2));
  const logo = await sharp(svg, { density: 300 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: logo, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(out, file));
  console.log('OK', file);
}

await icon(180, 'apple-touch-icon.png', 0.06);
await icon(192, 'icon-192.png', 0.04);
await icon(512, 'icon-512.png', 0.04);
await icon(512, 'icon-maskable-512.png', 0.16);
