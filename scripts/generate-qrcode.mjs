#!/usr/bin/env node
/**
 * Gera o QR code do cardápio (alternativa para celulares sem NFC).
 *
 *   npm run qrcode                                  → URL pública padrão
 *   npm run qrcode -- https://meu-dominio.com.br/   → outra URL
 *   npm run qrcode -- https://meu-dominio.com.br/ 12 → QR da mesa 12 (?mesa=12)
 *
 * Saída: public/qrcode.svg (usado na placa imprimível) e docs/qrcode.png.
 * Com número de mesa: public/qr/mesa-<n>.svg
 */
import QRCode from 'qrcode';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const PUBLIC_URL = 'https://tass154.github.io/cardapio-digital-nfc/';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [urlArg, mesa] = process.argv.slice(2);
const base = urlArg ?? PUBLIC_URL;
const url = mesa ? `${base}${base.includes('?') ? '&' : '?'}mesa=${encodeURIComponent(mesa)}` : base;

const opts = { errorCorrectionLevel: 'M', margin: 2, color: { dark: '#16110dff', light: '#ffffffff' } };

if (mesa) {
  mkdirSync(path.join(root, 'public', 'qr'), { recursive: true });
  const file = path.join(root, 'public', 'qr', `mesa-${mesa}.svg`);
  writeFileSync(file, await QRCode.toString(url, { ...opts, type: 'svg' }));
  console.log(`QR da mesa ${mesa} → ${path.relative(root, file)}  (${url})`);
} else {
  writeFileSync(path.join(root, 'public', 'qrcode.svg'), await QRCode.toString(url, { ...opts, type: 'svg' }));
  mkdirSync(path.join(root, 'docs'), { recursive: true });
  await QRCode.toFile(path.join(root, 'docs', 'qrcode.png'), url, { ...opts, width: 600 });
  console.log(`QR code → public/qrcode.svg e docs/qrcode.png  (${url})`);
}
