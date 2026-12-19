import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Menu } from '../../src/lib/types';
import { validateMenu } from '../../src/lib/validate';

// Valida o arquivo REAL publicado (public/menu.json). Rode `npm run validate:menu`
// depois de editar o cardápio à mão: o teste falha se algo estiver quebrado.
const root = resolve(import.meta.dirname, '..', '..');
const menu = JSON.parse(readFileSync(resolve(root, 'public', 'menu.json'), 'utf8')) as Menu;

describe('public/menu.json', () => {
  it('passa na validação sem erros', () => {
    const r = validateMenu(menu);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it('tem ao menos 15 produtos e as categorias principais', () => {
    expect(menu.produtos.length).toBeGreaterThanOrEqual(15);
    expect(menu.categorias.map((c) => c.nome)).toEqual(expect.arrayContaining(['Hambúrgueres', 'Combos', 'Porções', 'Bebidas', 'Sobremesas']));
  });

  it('todas as imagens locais existem em public/', () => {
    const e = menu.estabelecimento;
    const paths = [e.logo, e.capa, ...menu.produtos.flatMap((p) => [p.imagem, p.imagemMiniatura ?? p.imagem])];
    const missing = paths.filter((p) => !/^https?:/.test(p) && !existsSync(resolve(root, 'public', p)));
    expect(missing).toEqual([]);
  });

  it('todas as fotos têm crédito com licença livre', () => {
    for (const p of menu.produtos) {
      expect(p.credito, p.id).toBeDefined();
      expect(p.credito!.fonte).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(p.credito!.licenca).toMatch(/^(CC0|CC BY(-SA)? [\d.]+|Domínio público)$/);
    }
  });

  it('tem destaques e ao menos um item indisponível (demonstração)', () => {
    expect(menu.produtos.some((p) => p.destaque)).toBe(true);
    expect(menu.produtos.some((p) => !p.disponivel)).toBe(true);
  });
});

describe('validateMenu (casos de erro)', () => {
  const clone = () => JSON.parse(JSON.stringify(menu)) as Menu;

  it('rejeita algo que não é objeto', () => {
    expect(validateMenu(null).ok).toBe(false);
    expect(validateMenu([]).ok).toBe(false);
  });
  it('acusa categoria inexistente', () => {
    const m = clone();
    m.produtos[0]!.categoria = 'pizzas';
    expect(validateMenu(m).errors.join(' ')).toContain('categoria "pizzas" não existe');
  });
  it('acusa preço inválido (negativo, texto ou mais de 2 casas)', () => {
    for (const preco of [-1, '32,90', 10.999]) {
      const m = clone();
      (m.produtos[0] as unknown as Record<string, unknown>).preco = preco;
      expect(validateMenu(m).ok, String(preco)).toBe(false);
    }
  });
  it('acusa id repetido', () => {
    const m = clone();
    m.produtos[1]!.id = m.produtos[0]!.id;
    expect(validateMenu(m).errors.join(' ')).toContain('Produto repetido');
  });
  it('acusa selo desconhecido e horário inválido', () => {
    const m = clone();
    (m.produtos[0]!.selos as string[]) = ['gourmet'];
    (m.estabelecimento.horarios[2] as unknown) = [['18h', '23:30']];
    const errs = validateMenu(m).errors.join(' ');
    expect(errs).toContain('selo desconhecido');
    expect(errs).toContain('horarios[2][0]');
  });
  it('acusa telefone fora do formato E.164', () => {
    const m = clone();
    m.estabelecimento.whatsapp = '(11) 97027-0027';
    expect(validateMenu(m).ok).toBe(false);
  });
  it('avisa (sem bloquear) categoria vazia', () => {
    const m = clone();
    m.categorias.push({ id: 'lanches-veganos', nome: 'Veganos' });
    const r = validateMenu(m);
    expect(r.ok).toBe(true);
    expect(r.warnings.join(' ')).toContain('lanches-veganos');
  });
});
