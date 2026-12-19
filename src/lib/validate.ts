import { isValidTime } from './hours';
import { SELOS, type Menu } from './types';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const E164_RE = /^\+\d{10,15}$/;
const REDES = ['instagram', 'facebook', 'tiktok', 'youtube', 'x', 'site'];

/**
 * Valida a estrutura do `menu.json`. Erros impedem a exibição do cardápio;
 * avisos apontam problemas que não quebram a página (ex.: categoria vazia).
 * Mensagens em português para aparecerem direto na página de administração.
 */
export function validateMenu(data: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const req = (cond: boolean, msg: string) => {
    if (!cond) errors.push(msg);
    return cond;
  };

  if (!req(isObj(data), 'O arquivo precisa ser um objeto JSON.')) return { ok: false, errors, warnings };
  const d = data as Record<string, unknown>;

  req(typeof d.versao === 'number', '"versao" deve ser um número.');
  req(isStr(d.atualizadoEm) && /^\d{4}-\d{2}-\d{2}/.test(d.atualizadoEm as string), '"atualizadoEm" deve ser uma data AAAA-MM-DD.');

  // Estabelecimento
  const e = d.estabelecimento;
  if (req(isObj(e), '"estabelecimento" é obrigatório.')) {
    const est = e as Record<string, unknown>;
    for (const campo of ['nome', 'descricao', 'logo', 'capa', 'fusoHorario']) {
      req(isStr(est[campo]), `estabelecimento.${campo} é obrigatório.`);
    }
    for (const campo of ['telefone', 'whatsapp']) {
      req(isStr(est[campo]) && E164_RE.test(est[campo] as string), `estabelecimento.${campo} deve estar no formato +55DDDNÚMERO (ex.: +5511987650027).`);
    }
    req(isStr(est.email) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(est.email as string), 'estabelecimento.email inválido.');
    if (isStr(est.fusoHorario)) {
      try {
        new Intl.DateTimeFormat('pt-BR', { timeZone: est.fusoHorario as string });
      } catch {
        errors.push(`Fuso horário desconhecido: ${String(est.fusoHorario)}.`);
      }
    }
    const end = est.endereco;
    if (req(isObj(end), 'estabelecimento.endereco é obrigatório.')) {
      for (const campo of ['logradouro', 'numero', 'bairro', 'cidade', 'uf', 'cep']) {
        req(isStr((end as Record<string, unknown>)[campo]), `endereco.${campo} é obrigatório.`);
      }
    }
    const h = est.horarios;
    if (req(Array.isArray(h) && h.length === 7, 'estabelecimento.horarios deve ter 7 dias (domingo a sábado).')) {
      (h as unknown[]).forEach((dia, i) => {
        if (!req(Array.isArray(dia), `horarios[${i}] deve ser uma lista de intervalos.`)) return;
        (dia as unknown[]).forEach((iv, j) => {
          req(
            Array.isArray(iv) && iv.length === 2 && iv.every((t) => typeof t === 'string' && isValidTime(t)),
            `horarios[${i}][${j}] deve ser ["HH:MM", "HH:MM"].`,
          );
        });
      });
    }
    if (est.redes !== undefined) {
      if (req(Array.isArray(est.redes), 'estabelecimento.redes deve ser uma lista.')) {
        (est.redes as unknown[]).forEach((r, i) => {
          req(isObj(r) && REDES.includes(String(r.tipo)) && isStr(r.valor), `redes[${i}] precisa de "tipo" (${REDES.join(', ')}) e "valor".`);
        });
      }
    }
  }

  // Categorias
  const catIds = new Set<string>();
  if (req(Array.isArray(d.categorias) && d.categorias.length > 0, '"categorias" deve ter ao menos uma categoria.')) {
    (d.categorias as unknown[]).forEach((c, i) => {
      if (!req(isObj(c), `categorias[${i}] inválida.`)) return;
      const cat = c as Record<string, unknown>;
      if (req(isStr(cat.id) && ID_RE.test(cat.id as string), `categorias[${i}].id deve usar letras minúsculas, números e hífen.`)) {
        req(!catIds.has(cat.id as string), `Categoria repetida: "${String(cat.id)}".`);
        catIds.add(cat.id as string);
      }
      req(isStr(cat.nome), `categorias[${i}].nome é obrigatório.`);
    });
  }

  // Produtos
  const prodIds = new Set<string>();
  const usados = new Set<string>();
  if (req(Array.isArray(d.produtos), '"produtos" deve ser uma lista.')) {
    (d.produtos as unknown[]).forEach((p, i) => {
      if (!req(isObj(p), `produtos[${i}] inválido.`)) return;
      const prod = p as Record<string, unknown>;
      const nome = isStr(prod.nome) ? (prod.nome as string) : `produtos[${i}]`;
      if (req(isStr(prod.id) && ID_RE.test(prod.id as string), `${nome}: id deve usar letras minúsculas, números e hífen.`)) {
        req(!prodIds.has(prod.id as string), `Produto repetido: "${String(prod.id)}".`);
        prodIds.add(prod.id as string);
      }
      req(isStr(prod.nome), `produtos[${i}].nome é obrigatório.`);
      req(typeof prod.descricao === 'string', `${nome}: descrição é obrigatória.`);
      if (req(isStr(prod.categoria) && catIds.has(prod.categoria as string), `${nome}: categoria "${String(prod.categoria)}" não existe.`)) {
        usados.add(prod.categoria as string);
      }
      req(
        typeof prod.preco === 'number' && Number.isFinite(prod.preco) && prod.preco >= 0 && Math.round(prod.preco * 100) === +(prod.preco * 100).toFixed(6),
        `${nome}: preço deve ser um número ≥ 0 com até 2 casas decimais (ex.: 32.9).`,
      );
      if (prod.precoAntigo !== undefined) {
        req(typeof prod.precoAntigo === 'number' && prod.precoAntigo > (prod.preco as number), `${nome}: precoAntigo deve ser maior que o preço atual.`);
      }
      req(isStr(prod.imagem), `${nome}: imagem é obrigatória.`);
      req(isStr(prod.imagemAlt), `${nome}: imagemAlt (texto alternativo) é obrigatório para acessibilidade.`);
      req(typeof prod.disponivel === 'boolean', `${nome}: "disponivel" deve ser true ou false.`);
      if (prod.selos !== undefined) {
        if (req(Array.isArray(prod.selos), `${nome}: selos deve ser uma lista.`)) {
          for (const s of prod.selos as unknown[]) {
            req((SELOS as readonly unknown[]).includes(s), `${nome}: selo desconhecido "${String(s)}". Use: ${SELOS.join(', ')}.`);
          }
        }
      }
      for (const campo of ['ingredientes', 'alergenicos']) {
        if (prod[campo] !== undefined) {
          req(Array.isArray(prod[campo]) && (prod[campo] as unknown[]).every(isStr), `${nome}: ${campo} deve ser uma lista de textos.`);
        }
      }
    });
  }
  for (const id of catIds) if (!usados.has(id)) warnings.push(`A categoria "${id}" não tem produtos.`);

  return { ok: errors.length === 0, errors, warnings };
}

/** Valida e devolve tipado, ou lança erro com as mensagens. */
export function parseMenu(data: unknown): Menu {
  const r = validateMenu(data);
  if (!r.ok) throw new Error(`Dados do cardápio inválidos:\n- ${r.errors.join('\n- ')}`);
  return data as Menu;
}
