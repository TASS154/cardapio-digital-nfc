import type { Categoria, Produto } from './types';

/** Minúsculas, sem acentos e com espaços normalizados: "Pão Brioche" → "pao brioche". */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function haystack(p: Produto, categorias: Map<string, string>): string {
  return normalize(
    [p.nome, p.descricao, p.detalhes ?? '', (p.ingredientes ?? []).join(' '), categorias.get(p.categoria) ?? ''].join(' '),
  );
}

/**
 * Busca produtos por nome, descrição, ingredientes ou nome da categoria.
 * Ignora acentos e maiúsculas; todos os termos digitados precisam aparecer (E lógico).
 * Mantém a ordem original do cardápio. Consulta vazia retorna lista vazia.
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
