import { h, icon } from './dom';

/**
 * Painel modal (bottom sheet no celular, janela central no desktop) baseado
 * no <dialog> nativo: foco preso dentro do painel, Esc fecha, foco volta ao
 * botão que abriu. Integra com o histórico: o botão "voltar" do Android fecha
 * o painel em vez de sair do cardápio, e o link #hash abre o painel direto.
 */
export class Sheet {
  readonly dialog: HTMLDialogElement;
  readonly body: HTMLDivElement;
  private opener: HTMLElement | null = null;
  private hash = '';

  constructor(id: string, labelledBy: string, extraClass = '') {
    this.body = h('div', { class: 'sheet__body' });
    const close = h('button', { class: 'sheet__close', type: 'button', 'aria-label': 'Fechar' }, icon('close'));
    close.addEventListener('click', () => this.close());
    this.dialog = h(
      'dialog',
      { id, class: `sheet ${extraClass}`.trim(), 'aria-labelledby': labelledBy },
      h('div', { class: 'sheet__panel' }, h('div', { class: 'sheet__grip', 'aria-hidden': 'true' }), close, this.body),
    );
    // Clique no fundo escurecido (fora do painel) fecha.
    this.dialog.addEventListener('click', (e) => {
      if (e.target === this.dialog) this.close();
    });
    this.dialog.addEventListener('close', () => this.onClosed());
    window.addEventListener('popstate', () => {
      if (this.dialog.open && location.hash !== this.hash) this.dialog.close();
    });
    document.body.append(this.dialog);
  }

  get isOpen() {
    return this.dialog.open;
  }

  /** Abre o painel. `hash` vira o endereço do painel (ex.: #produto-classico-27). */
  open(content: Node[], hash: string, opts: { pushHistory?: boolean } = {}) {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.body.replaceChildren(...content);
    this.hash = hash;
    if (opts.pushHistory !== false && location.hash !== hash) {
      history.pushState({ sheet: hash }, '', hash);
    }
    if (!this.dialog.open) this.dialog.showModal();
    this.body.scrollTop = 0;
    this.dialog.querySelector<HTMLElement>('.sheet__panel')?.scrollTo?.({ top: 0 });
  }

  close() {
    if (this.dialog.open) this.dialog.close();
  }

  private onClosed() {
    if (history.state?.sheet === this.hash) {
      history.back();
    } else if (location.hash === this.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    this.opener?.focus({ preventScroll: true });
    this.opener = null;
  }
}
