import type { Selo } from './types';

/** Rótulo exibido para cada selo (também usado pela busca: "vegetariano", "picante"…). */
export const SELO_LABEL: Record<Selo, string> = {
  'mais-pedido': 'Mais pedido',
  vegetariano: 'Vegetariano',
  vegano: 'Vegano',
  picante: 'Picante',
  novo: 'Novidade',
  'sem-gluten': 'Sem glúten',
};
