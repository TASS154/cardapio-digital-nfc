type Attrs = Record<string, string | number | boolean | null | undefined | EventListener>;
type Child = Node | string | null | undefined | false;

/**
 * Cria elementos com segurança: textos sempre entram como textContent,
 * então dados do menu.json nunca são interpretados como HTML.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (typeof value === 'function') {
      el.addEventListener(key.replace(/^on/, '').toLowerCase(), value);
    } else if (key === 'class') {
      el.className = String(value);
    } else if (value === true) {
      el.setAttribute(key, '');
    } else {
      el.setAttribute(key, String(value));
    }
  }
  append(el, children);
  return el;
}

function append(el: Element, children: (Child | Child[])[]) {
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
}

/** Ícone SVG estático do sprite embutido no HTML (<symbol id="i-...">). */
export function icon(name: string, cls = 'icon'): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

/** Resolve caminhos relativos do menu.json contra a base do site (GitHub Pages usa subpasta). */
export function asset(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return import.meta.env.BASE_URL + path.replace(/^\.?\//, '');
}

export const FALLBACK_IMAGE = 'images/sem-foto.svg';

/** <img> com dimensões fixas, lazy-loading e imagem reserva se a foto falhar. */
export function img(src: string, alt: string, width: number, height: number, opts: { eager?: boolean; cls?: string } = {}): HTMLImageElement {
  const el = h('img', {
    src: asset(src),
    alt,
    width,
    height,
    class: opts.cls,
    loading: opts.eager ? 'eager' : 'lazy',
    decoding: 'async',
    fetchpriority: opts.eager ? 'high' : undefined,
  });
  el.addEventListener(
    'error',
    () => {
      el.src = asset(FALLBACK_IMAGE);
      el.classList.add('is-fallback');
    },
    { once: true },
  );
  return el;
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
