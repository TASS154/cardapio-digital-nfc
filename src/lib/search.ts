import { SELO_LABEL } from './selos';
import type { Categoria, Produto } from './types';

// Faixa Unicode dos acentos combinantes (U+0300 a U+036F), escrita por código.
const COMBINING_MARKS = new RegExp('[\\u0300-\\u036f]', 'g');

/** Minúsculas, sem acentos e com espaços normalizados: "Pão Brioche" → "pao brioche". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function haystack(p: Produto, categorias: Map<string, string>): string {
  return normalize(
    [
      p.nome,
      p.descricao,
      p.detalhes ?? '',
      (p.ingredientes ?? []).join(' '),
      (p.selos ?? []).map((s) => SELO_LABEL[s]).join(' '),
      categorias.get(p.categoria) ?? '',
    ].join(' '),
  );
}

/**
 * Busca produtos por nome, descrição, ingredientes, selos (ex.: "vegetariano")
 * ou nome da categoria. Ignora acentos e maiúsculas; todos os termos digitados
 * precisam aparecer (E lógico). Mantém a ordem original do cardápio.
 * Consulta vazia retorna lista vazia.
 */
export function searchProducts(produtos: Produto[], query: string, categorias: Categoria[] = []): Produto[] {
  const terms = normalize(query).split(' ').filter(Boolean);
  if (terms.length === 0) return [];
  const catNames = new Map(categorias.map((c) => [c.id, c.nome]));
  return produtos.filter((p) => {
    const text = haystack(p, catNames);
    return terms.every((t) => text.includes(t));
  });
}
