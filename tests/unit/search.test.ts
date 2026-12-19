import { describe, expect, it } from 'vitest';
import { normalize, searchProducts } from '../../src/lib/search';
import type { Categoria, Produto } from '../../src/lib/types';

const base = { preco: 10, imagem: 'x.webp', imagemAlt: 'x', disponivel: true };
const produtos: Produto[] = [
  { ...base, id: 'classico', categoria: 'burgers', nome: 'Clássico 27', descricao: 'Blend bovino, cheddar e pão brioche', ingredientes: ['picles'] },
  { ...base, id: 'veg', categoria: 'burgers', nome: 'Cogumelo & Brie', descricao: 'Hambúrguer de cogumelos', selos: ['vegetariano'] },
  { ...base, id: 'fritas', categoria: 'porcoes', nome: 'Fritas Rústicas', descricao: 'Batatas com alecrim' },
  { ...base, id: 'limonada', categoria: 'bebidas', nome: 'Limonada Suíça', descricao: 'Limão batido com leite condensado' },
];
const categorias: Categoria[] = [
  { id: 'burgers', nome: 'Hambúrgueres' },
  { id: 'porcoes', nome: 'Porções' },
  { id: 'bebidas', nome: 'Bebidas' },
];
const ids = (q: string) => searchProducts(produtos, q, categorias).map((p) => p.id);

describe('normalize', () => {
  it('remove acentos, caixa e espaços extras', () => {
    expect(normalize('  Pão   BRIOCHE ')).toBe('pao brioche');
    expect(normalize('Suíça')).toBe('suica');
  });
});

describe('searchProducts', () => {
  it('encontra pelo nome sem diferenciar acentos/maiúsculas', () => {
    expect(ids('classico')).toEqual(['classico']);
    expect(ids('SUICA')).toEqual(['limonada']);
  });
  it('encontra pela descrição', () => expect(ids('brioche')).toEqual(['classico']));
  it('encontra pelos ingredientes', () => expect(ids('picles')).toEqual(['classico']));
  it('encontra pelo selo', () => expect(ids('vegetariano')).toEqual(['veg']));
  it('encontra pelo nome da categoria', () => expect(ids('porcoes')).toEqual(['fritas']));
  it('exige todos os termos', () => {
    expect(ids('hamburguer cogumelos')).toEqual(['veg']);
    expect(ids('cogumelo limao')).toEqual([]);
  });
  it('mantém a ordem do cardápio', () => expect(ids('a')).toEqual(['classico', 'veg', 'fritas', 'limonada']));
  it('consulta vazia não retorna nada', () => {
    expect(ids('')).toEqual([]);
    expect(ids('   ')).toEqual([]);
  });
  it('sem resultados retorna lista vazia', () => expect(ids('pizza')).toEqual([]));
});
