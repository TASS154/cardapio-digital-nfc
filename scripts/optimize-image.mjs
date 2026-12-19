#!/usr/bin/env node
/**
 * Otimiza uma foto para o cardápio e grava em public/images/:
 *   <nome>.webp        960×720 (detalhe do produto)
 *   <nome>-thumb.webp  224×224 (miniatura da lista)
 *
 * Uso:
 *   node scripts/optimize-image.mjs caminho/da/foto.jpg nome-do-produto [posicao]
 *   posicao (opcional): centre | top | bottom | left | right | attention (padrão: centre)
 *
 * Para a capa:  node scripts/optimize-image.mjs foto.jpg capa --capa
 */
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images');

export async function optimize(input, name, position = 'centre', { capa = false, thumbPosition } = {}) {
  const img = () => sharp(input).rotate();
  if (capa) {
    await img().resize(1200, 675, { fit: 'cover', position }).webp({ quality: 66, effort: 6 }).toFile(path.join(OUT, `${name}.webp`));
    return;
  }
  await img().resize(960, 720, { fit: 'cover', position }).webp({ quality: 70, effort: 6 }).toFile(path.join(OUT, `${name}.webp`));
  await img()
    .resize(224, 224, { fit: 'cover', position: thumbPosition ?? position })
    .webp({ quality: 72, effort: 6 })
    .toFile(path.join(OUT, `${name}-thumb.webp`));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [input, name, pos] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!input || !name) {
    console.error('Uso: node scripts/optimize-image.mjs <foto> <nome-do-produto> [posicao] [--capa]');
    process.exit(1);
  }
  await optimize(input, name, pos ?? 'centre', { capa: process.argv.includes('--capa') });
  console.log(`OK → public/images/${name}.webp`);
}
