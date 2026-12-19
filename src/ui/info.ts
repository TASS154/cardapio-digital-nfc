import { formatDateBR, formatPhone } from '../lib/format';
import { DIAS, describeStatus, formatIntervals, getOpenStatus, zonedNow } from '../lib/hours';
import { formatAddress, mailtoUrl, mapsUrl, redeHandle, redeUrl, REDE_LABEL, telUrl, whatsappUrl } from '../lib/links';
import type { Menu } from '../lib/types';
import { h, icon, img } from './dom';

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export function statusPill(menu: Menu, now: Date, onClick?: () => void): HTMLElement {
  const e = menu.estabelecimento;
  const s = getOpenStatus(e.horarios, now, e.fusoHorario);
  const text = describeStatus(s);
  const cls = `status ${s.aberto ? 'status--open' : 'status--closed'}`;
  if (!onClick) return h('p', { class: cls, 'data-testid': 'status' }, h('span', { class: 'status__dot', 'aria-hidden': 'true' }), text);
  const b = h('button', { class: cls, type: 'button', 'data-testid': 'status', 'aria-label': `${text}. Ver horários e informações` }, h('span', { class: 'status__dot', 'aria-hidden': 'true' }), text);
  b.addEventListener('click', onClick);
  return b;
}

/** Conteúdo do menu de informações (Sobre, horários, endereço, contato e redes). */
export function infoContent(menu: Menu, now: Date, mesa: string | null): Node[] {
  const e = menu.estabelecimento;
  const msg = mesa ? `${e.whatsappMensagem} (${mesa})` : e.whatsappMensagem;
  const hoje = zonedNow(now, e.fusoHorario).weekday;
  const instagram = e.redes.find((r) => r.tipo === 'instagram');

  const action = (href: string, ic: string, label: string, sub: string, external = true, id?: string) =>
    h('a', { class: 'action', href, 'data-link': id, ...(external ? ext : {}) }, icon(ic, 'icon icon--lg'), h('span', { class: 'action__label' }, label), h('span', { class: 'action__sub' }, sub));

  const dias = [1, 2, 3, 4, 5, 6, 0].map((d) =>
    h(
      'tr',
      { class: d === hoje ? 'is-today' : undefined, 'aria-current': d === hoje ? 'date' : undefined },
      h('th', { scope: 'row' }, DIAS[d]![0]!.toUpperCase() + DIAS[d]!.slice(1), d === hoje ? h('span', { class: 'today-tag' }, 'hoje') : null),
      h('td', {}, formatIntervals(e.horarios[d] ?? [])),
    ),
  );

  const nodes: (Node | null)[] = [
    h(
      'header',
      { class: 'info__head' },
      img(e.logo, '', 56, 56, { cls: 'info__logo', eager: true }),
      h('div', {}, h('h2', { id: 'info-titulo', class: 'info__title' }, e.nome), h('p', { class: 'info__slogan' }, e.slogan)),
    ),
    statusPill(menu, now),
    h(
      'nav',
      { class: 'actions', 'aria-label': 'Ações rápidas' },
      action(whatsappUrl(e.whatsapp, msg), 'whatsapp', 'WhatsApp', 'Mensagem', true, 'whatsapp'),
      action(telUrl(e.telefone), 'phone', 'Ligar', formatPhone(e.telefone), false, 'telefone'),
      action(mapsUrl(e.nome, e.endereco), 'map', 'Como chegar', 'Google Maps', true, 'mapa'),
      instagram ? action(redeUrl(instagram), 'instagram', 'Instagram', redeHandle(instagram), true, 'instagram') : null,
    ),
    h('section', { class: 'info__section', 'aria-labelledby': 'sobre-t' }, h('h3', { id: 'sobre-t' }, 'Sobre'), ...e.sobre.split(/\n\n+/).map((p) => h('p', {}, p))),
    h(
      'section',
      { class: 'info__section', 'aria-labelledby': 'horario-t', id: 'horarios' },
      h('h3', { id: 'horario-t' }, 'Horário de funcionamento'),
      h('table', { class: 'hours' }, h('caption', { class: 'sr-only' }, `Horários (fuso ${e.fusoHorario})`), h('tbody', {}, dias)),
    ),
    h(
      'section',
      { class: 'info__section', 'aria-labelledby': 'endereco-t' },
      h('h3', { id: 'endereco-t' }, 'Endereço'),
      h('address', {}, formatAddress(e.endereco)),
      h('a', { class: 'link', href: mapsUrl(e.nome, e.endereco), ...ext }, icon('map', 'icon icon--sm'), 'Abrir no Google Maps'),
    ),
    h(
      'section',
      { class: 'info__section', 'aria-labelledby': 'contato-t' },
      h('h3', { id: 'contato-t' }, 'Contato'),
      h(
        'ul',
        { class: 'contacts' },
        h('li', {}, h('a', { class: 'link', href: telUrl(e.telefone) }, icon('phone', 'icon icon--sm'), `Telefone: ${formatPhone(e.telefone)}`)),
        h('li', {}, h('a', { class: 'link', href: whatsappUrl(e.whatsapp, msg), ...ext }, icon('whatsapp', 'icon icon--sm'), `WhatsApp: ${formatPhone(e.whatsapp)}`)),
        h('li', {}, h('a', { class: 'link', href: mailtoUrl(e.email, `Contato – ${e.nome}`) }, icon('mail', 'icon icon--sm'), e.email)),
      ),
    ),
    e.redes.length
      ? h(
          'section',
          { class: 'info__section', 'aria-labelledby': 'redes-t' },
          h('h3', { id: 'redes-t' }, 'Redes sociais'),
          h(
            'ul',
            { class: 'contacts' },
            e.redes.map((r) =>
              h('li', {}, h('a', { class: 'link', href: redeUrl(r), 'data-rede': r.tipo, ...ext }, icon(r.tipo === 'x' || r.tipo === 'site' ? 'globe' : r.tipo, 'icon icon--sm'), `${REDE_LABEL[r.tipo]}: ${redeHandle(r)}`)),
            ),
          ),
        )
      : null,
    e.formasPagamento.length
      ? h(
          'section',
          { class: 'info__section', 'aria-labelledby': 'pag-t' },
          h('h3', { id: 'pag-t' }, 'Formas de pagamento'),
          h('ul', { class: 'chips-static' }, e.formasPagamento.map((f) => h('li', {}, f))),
        )
      : null,
    e.observacoes ? h('p', { class: 'info__note' }, e.observacoes) : null,
    h('p', { class: 'info__updated' }, `Cardápio atualizado em ${formatDateBR(menu.atualizadoEm)}.`),
  ];
  return nodes.filter((n): n is Node => n !== null);
}
