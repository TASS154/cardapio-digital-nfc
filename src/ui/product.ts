import { formatPrice } from '../lib/format';
import { whatsappUrl } from '../lib/links';
import { SELO_LABEL } from '../lib/selos';
import type { Estabelecimento, Produto, Selo } from '../lib/types';
import { h, icon, img } from './dom';

const SELO_ICON: Record<Selo, string> = {
  'mais-pedido': 'star',
  vegetariano: 'leaf',
  vegano: 'sprout',
  picante: 'flame',
  novo: 'spark',
  'sem-gluten': 'wheat',
};

export function badges(p: Produto, extra = ''): HTMLElement | null {
  const items: HTMLElement[] = (p.selos ?? []).map((s) =>
    h('li', { class: `badge badge--${s}` }, icon(SELO_ICON[s], 'icon icon--sm'), SELO_LABEL[s]),
  );
  if (!p.disponivel) items.unshift(h('li', { class: 'badge badge--indisponivel' }, 'Indisponível'));
  if (items.length === 0) return null;
  return h('ul', { class: `badges ${extra}`.trim(), 'aria-label': 'Selos' }, items);
}

function price(p: Produto): HTMLElement {
  return h(
    'p',
    { class: 'price' },
    p.precoAntigo ? h('s', { class: 'price__old' }, h('span', { class: 'sr-only' }, 'De '), formatPrice(p.precoAntigo)) : null,
    h('span', { class: 'price__now' }, p.precoAntigo ? h('span', { class: 'sr-only' }, 'por ') : null, formatPrice(p.preco)),
  );
}

/**
 * Cartão do produto na lista. O nome é um <button> cuja área de toque cobre o
 * cartão inteiro (::after), mantendo a semântica correta de título + ação.
 */
export function productCard(p: Produto, onOpen: (p: Produto) => void): HTMLLIElement {
  const label = p.disponivel ? p.nome : `${p.nome} (indisponível)`;
  const button = h('button', { class: 'card__hit', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `${label} — ver detalhes` }, p.nome);
  button.addEventListener('click', () => onOpen(p));
  return h(
    'li',
    { class: `card${p.disponivel ? '' : ' is-unavailable'}`, 'data-produto': p.id },
    h(
      'div',
      { class: 'card__body' },
      h('h3', { class: 'card__title' }, button),
      h('p', { class: 'card__desc' }, p.descricao),
      badges(p),
      price(p),
    ),
    h('div', { class: 'card__media' }, img(p.imagemMiniatura ?? p.imagem, p.imagemAlt, 112, 112, { cls: 'card__img' })),
  );
}

/** Cartão grande do carrossel "Destaques da casa". */
export function featureCard(p: Produto, onOpen: (p: Produto) => void): HTMLLIElement {
  const button = h('button', { class: 'card__hit', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `${p.nome} — ver detalhes` }, p.nome);
  button.addEventListener('click', () => onOpen(p));
  return h(
    'li',
    { class: 'feature', 'data-produto': p.id },
    img(p.imagem, p.imagemAlt, 480, 360, { cls: 'feature__img' }),
    h('div', { class: 'feature__body' }, h('h3', { class: 'feature__title' }, button), badges(p), price(p)),
  );
}

/** Conteúdo do painel de detalhe do produto. */
export function productDetail(p: Produto, est: Estabelecimento, mesa: string | null): Node[] {
  const pedido = `Olá! Gostaria de pedir: ${p.nome} (${formatPrice(p.preco)})${mesa ? ` — ${mesa}` : ''}.`;
  const list = (title: string, items?: string[]) =>
    items && items.length
      ? h('section', { class: 'detail__section' }, h('h3', {}, title), h('ul', { class: 'detail__list' }, items.map((i) => h('li', {}, i))))
      : null;

  return [
    h('div', { class: 'detail__media' }, img(p.imagem, p.imagemAlt, 960, 720, { cls: 'detail__img', eager: true })),
    h(
      'div',
      { class: 'detail__content' },
      badges(p, 'badges--lg'),
      h('h2', { id: 'produto-titulo', class: 'detail__title' }, p.nome),
      price(p),
      !p.disponivel
        ? h('p', { class: 'notice notice--warn', role: 'status' }, icon('alert'), 'Este item está indisponível no momento. Pergunte à equipe por uma alternativa.')
        : null,
      h('p', { class: 'detail__desc' }, p.descricao),
      p.detalhes ? h('p', { class: 'detail__more' }, p.detalhes) : null,
      p.serve ? h('p', { class: 'detail__serve' }, icon('users', 'icon icon--sm'), p.serve) : null,
      list('Ingredientes', p.ingredientes),
      list('Contém alergênicos', p.alergenicos),
      p.disponivel
        ? h(
            'a',
            { class: 'btn btn--primary btn--block', href: whatsappUrl(est.whatsapp, pedido), target: '_blank', rel: 'noopener noreferrer' },
            icon('whatsapp'),
            'Pedir pelo WhatsApp',
          )
        : null,
      h('p', { class: 'detail__hint' }, 'Prefere pedir na mesa? É só chamar a nossa equipe.'),
      p.credito
        ? h(
            'p',
            { class: 'credit' },
            'Foto: ',
            h('a', { href: p.credito.fonte, target: '_blank', rel: 'noopener noreferrer' }, p.credito.autor),
            ` · ${p.credito.licenca}`,
          )
        : null,
    ),
  ];
}
