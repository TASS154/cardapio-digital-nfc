import { formatAddress } from '../lib/links';
import { formatDateBR } from '../lib/format';
import { searchProducts } from '../lib/search';
import type { Menu, Produto } from '../lib/types';
import { h, icon, img, prefersReducedMotion } from './dom';
import { infoContent, statusPill } from './info';
import { featureCard, productCard, productDetail } from './product';
import { Sheet } from './sheet';

export interface AppOptions {
  mesa: string | null;
  draft: boolean;
  now?: () => Date;
}

const HIGHLIGHTS_ID = 'destaques';
const sectionId = (catId: string) => `cat-${catId}`;

/** Monta a página do cardápio a partir dos dados. */
export function renderApp(root: HTMLElement, menu: Menu, opts: AppOptions) {
  const now = opts.now ?? (() => new Date());
  const e = menu.estabelecimento;
  const byId = new Map(menu.produtos.map((p) => [p.id, p]));

  // Painéis (bottom sheets)
  const productSheet = new Sheet('painel-produto', 'produto-titulo', 'sheet--product');
  const infoSheet = new Sheet('painel-info', 'info-titulo', 'sheet--info');
  const openProduct = (p: Produto, push = true) => productSheet.open(productDetail(p, e, opts.mesa), `#produto-${p.id}`, { pushHistory: push });
  const openInfo = (push = true) => infoSheet.open(infoContent(menu, now(), opts.mesa), '#informacoes', { pushHistory: push });

  // Cabeçalho (capa, logo, nome, status)
  const infoButton = (cls: string, withText: boolean) => {
    const b = h(
      'button',
      { class: cls, type: 'button', 'aria-haspopup': 'dialog', 'aria-label': withText ? undefined : 'Informações do restaurante', 'data-testid': withText ? 'info-hero' : 'info-toolbar' },
      icon('info'),
      withText ? h('span', {}, 'Informações') : null,
    );
    b.addEventListener('click', () => openInfo());
    return b;
  };

  const hero = h(
    'header',
    { class: 'hero' },
    h('div', { class: 'hero__cover' }, img(e.capa, e.capaAlt, 1200, 675, { eager: true, cls: 'hero__img' })),
    h(
      'div',
      { class: 'hero__bar' },
      opts.mesa ? h('p', { class: 'mesa', 'data-testid': 'mesa' }, icon('pin', 'icon icon--sm'), h('span', { class: 'sr-only' }, 'Você está em: '), opts.mesa) : h('span'),
      infoButton('chip-btn', true),
    ),
    h(
      'div',
      { class: 'hero__brand' },
      img(e.logo, `Logo ${e.nome}`, 88, 88, { eager: true, cls: 'hero__logo' }),
      h('div', { class: 'hero__titles' }, h('h1', { class: 'hero__name' }, e.nome), h('p', { class: 'hero__slogan' }, e.slogan)),
    ),
    h('p', { class: 'hero__desc' }, e.descricao),
    statusPill(menu, now(), () => openInfo()),
  );

  // Barra fixa: busca + categorias
  const input = h('input', {
    id: 'busca',
    class: 'search__input',
    type: 'search',
    placeholder: 'Buscar no cardápio',
    autocomplete: 'off',
    enterkeyhint: 'search',
    'aria-controls': 'resultados',
  });
  const clear = h('button', { class: 'search__clear', type: 'button', 'aria-label': 'Limpar busca', hidden: true }, icon('close', 'icon icon--sm'));
  const form = h(
    'form',
    { class: 'search', role: 'search', 'aria-label': 'Buscar produtos' },
    h('label', { for: 'busca', class: 'sr-only' }, 'Buscar no cardápio'),
    icon('search', 'icon search__icon'),
    input,
    clear,
  );
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    input.blur(); // fecha o teclado no celular
  });

  const highlights = menu.produtos.filter((p) => p.destaque);
  const navItems = [
    ...(highlights.length ? [{ id: HIGHLIGHTS_ID, nome: 'Destaques' }] : []),
    ...menu.categorias.filter((c) => menu.produtos.some((p) => p.categoria === c.id)).map((c) => ({ id: sectionId(c.id), nome: c.nome })),
  ];
  const chips = navItems.map((n) => h('a', { class: 'chip', href: `#${n.id}`, 'data-target': n.id }, n.nome));
  const nav = h('nav', { class: 'cats', 'aria-label': 'Categorias do cardápio' }, h('ul', { class: 'cats__list' }, chips.map((c) => h('li', {}, c))));
  const toolbar = h('div', { class: 'toolbar', id: 'toolbar' }, h('div', { class: 'toolbar__row' }, form, infoButton('icon-btn', false)), nav);

  // Seções do cardápio
  const sections: HTMLElement[] = [];
  if (highlights.length) {
    sections.push(
      h(
        'section',
        { class: 'menu-section menu-section--highlights', id: HIGHLIGHTS_ID, 'aria-labelledby': `${HIGHLIGHTS_ID}-t` },
        h('h2', { class: 'section-title', id: `${HIGHLIGHTS_ID}-t` }, 'Destaques da casa'),
        h('p', { class: 'section-desc' }, 'Os favoritos de quem já provou.'),
        h('ul', { class: 'features', role: 'list' }, highlights.map((p) => featureCard(p, openProduct))),
      ),
    );
  }
  for (const c of menu.categorias) {
    const items = menu.produtos.filter((p) => p.categoria === c.id);
    if (!items.length) continue;
    sections.push(
      h(
        'section',
        { class: 'menu-section', id: sectionId(c.id), 'aria-labelledby': `${sectionId(c.id)}-t` },
        h('h2', { class: 'section-title', id: `${sectionId(c.id)}-t` }, c.nome),
        c.descricao ? h('p', { class: 'section-desc' }, c.descricao) : null,
        h('ul', { class: 'cards', role: 'list' }, items.map((p) => productCard(p, openProduct))),
      ),
    );
  }

  const resultsTitle = h('h2', { class: 'section-title', id: 'resultados-t' });
  const resultsList = h('ul', { class: 'cards', role: 'list' });
  const emptyQuery = h('strong');
  const empty = h(
    'div',
    { class: 'empty', hidden: true, 'data-testid': 'empty' },
    icon('search', 'icon empty__icon'),
    h('p', { class: 'empty__title' }, 'Nada encontrado para “', emptyQuery, '”'),
    h('p', { class: 'empty__hint' }, 'Confira a grafia ou tente termos como “bacon”, “vegetariano” ou “batata”.'),
  );
  const clearFromEmpty = h('button', { class: 'btn btn--ghost', type: 'button' }, 'Limpar busca e ver o cardápio');
  empty.append(clearFromEmpty);
  const results = h('section', { class: 'menu-section results', id: 'resultados', 'aria-labelledby': 'resultados-t', hidden: true }, resultsTitle, resultsList, empty);
  const live = h('p', { class: 'sr-only', 'aria-live': 'polite', 'data-testid': 'live' });

  const main = h('main', { id: 'cardapio', class: 'menu', tabindex: '-1' }, ...sections, results, live);

  const footer = h(
    'footer',
    { class: 'footer' },
    img(e.logo, '', 40, 40, { cls: 'footer__logo' }),
    h('p', { class: 'footer__name' }, e.nome),
    h('p', {}, formatAddress(e.endereco)),
    h('p', { class: 'footer__muted' }, `Preços em reais (R$). Cardápio atualizado em ${formatDateBR(menu.atualizadoEm)}.`),
    (() => {
      const b = h('button', { class: 'btn btn--ghost', type: 'button', 'aria-haspopup': 'dialog' }, icon('info', 'icon icon--sm'), 'Horários, contato e redes');
      b.addEventListener('click', () => openInfo());
      return b;
    })(),
    h('p', { class: 'footer__muted footer__credits' }, 'Fotos: Wikimedia Commons (licenças livres, créditos no detalhe de cada produto). Estabelecimento fictício para demonstração.'),
  );

  const banner = opts.draft
    ? h('div', { class: 'draft-banner', role: 'status' }, 'Pré-visualização do rascunho salvo neste navegador — clientes ainda veem o cardápio publicado.')
    : null;

  root.replaceChildren(...[banner, hero, toolbar, main, footer].filter((n): n is HTMLElement => n !== null));
  root.removeAttribute('aria-busy');

  // ——— Comportamentos ———

  // Altura da barra fixa → scroll-margin das seções (CSS var).
  const syncToolbarHeight = () => document.documentElement.style.setProperty('--toolbar-h', `${toolbar.offsetHeight}px`);
  syncToolbarHeight();
  new ResizeObserver(syncToolbarHeight).observe(toolbar);

  // Estado "grudado" da barra (sombra).
  const sentinel = h('div', { class: 'toolbar-sentinel', 'aria-hidden': 'true' });
  toolbar.before(sentinel);
  new IntersectionObserver(([entry]) => toolbar.classList.toggle('is-stuck', !entry?.isIntersecting)).observe(sentinel);

  let searching = false;
  let activeId = '';
  const setActive = (id: string) => {
    if (id === activeId) return;
    activeId = id;
    for (const chip of chips) {
      const on = chip.dataset.target === id;
      chip.classList.toggle('is-active', on);
      if (on) {
        chip.setAttribute('aria-current', 'true');
        const left = chip.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2;
        nav.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      } else chip.removeAttribute('aria-current');
    }
  };

  let lockUntil = 0;
  const spy = () => {
    if (searching || performance.now() < lockUntil) return;
    const line = toolbar.getBoundingClientRect().bottom + 16;
    let current = sections[0]?.id ?? '';
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s.id;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections.at(-1)?.id ?? current;
    setActive(current);
  };
  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        spy();
      });
    },
    { passive: true },
  );
  spy();

  for (const chip of chips) {
    chip.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (searching) resetSearch();
      const target = document.getElementById(chip.dataset.target ?? '');
      if (!target) return;
      setActive(target.id);
      lockUntil = performance.now() + 900; // evita "piscar" do destaque durante a rolagem suave
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    });
  }

  // Busca (estado declarado no topo dos comportamentos)
  let debounce = 0;
  const runSearch = () => {
    const q = input.value.trim();
    clear.hidden = q.length === 0;
    searching = q.length > 0;
    for (const s of sections) s.hidden = searching;
    results.hidden = !searching;
    nav.classList.toggle('is-dimmed', searching);
    if (!searching) {
      live.textContent = '';
      spy();
      return;
    }
    const found = searchProducts(menu.produtos, q, menu.categorias);
    resultsList.replaceChildren(...found.map((p) => productCard(p, openProduct)));
    resultsTitle.textContent = found.length ? `${found.length} ${found.length === 1 ? 'resultado' : 'resultados'} para “${q}”` : 'Busca';
    resultsTitle.hidden = found.length === 0;
    empty.hidden = found.length > 0;
    emptyQuery.textContent = q;
    live.textContent = found.length ? `${found.length} ${found.length === 1 ? 'produto encontrado' : 'produtos encontrados'}` : `Nada encontrado para ${q}`;
    setActive('');
    const top = main.getBoundingClientRect().top + window.scrollY - toolbar.offsetHeight;
    if (window.scrollY > top) window.scrollTo({ top });
  };
  const resetSearch = () => {
    input.value = '';
    runSearch();
  };
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = window.setTimeout(runSearch, 120);
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && input.value) {
      ev.preventDefault();
      resetSearch();
    }
  });
  clear.addEventListener('click', () => {
    resetSearch();
    input.focus();
  });
  clearFromEmpty.addEventListener('click', () => {
    resetSearch();
    input.focus();
  });

  // Links diretos: #produto-<id> abre o produto; #informacoes abre o menu de informações.
  const openFromHash = () => {
    const hash = decodeURIComponent(location.hash);
    if (hash.startsWith('#produto-')) {
      const p = byId.get(hash.slice('#produto-'.length));
      if (p && !productSheet.isOpen) openProduct(p, false);
    } else if (hash === '#informacoes' && !infoSheet.isOpen) {
      openInfo(false);
    }
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
}

/** Tela de erro com botão para tentar de novo. */
export function renderError(root: HTMLElement, message: string, retry: () => void) {
  const button = h('button', { class: 'btn btn--primary', type: 'button' }, 'Tentar novamente');
  button.addEventListener('click', retry);
  root.replaceChildren(
    h(
      'div',
      { class: 'state state--error', role: 'alert' },
      icon('alert', 'icon state__icon'),
      h('h1', { class: 'state__title' }, 'Não foi possível abrir o cardápio'),
      h('p', { class: 'state__text' }, message),
      h('p', { class: 'state__text' }, 'Verifique a conexão com a internet e tente de novo. Se o problema continuar, chame a nossa equipe.'),
      button,
    ),
  );
  root.removeAttribute('aria-busy');
}
