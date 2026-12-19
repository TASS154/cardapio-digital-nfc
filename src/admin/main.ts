/**
 * Página de administração (admin.html).
 *
 * O que ela FAZ: carrega o menu.json publicado, permite editar produtos,
 * preços, disponibilidade, categorias, horários e dados do estabelecimento,
 * valida tudo, salva um rascunho NESTE navegador (localStorage), mostra uma
 * pré-visualização e exporta o novo menu.json para download.
 *
 * O que ela NÃO FAZ: não há servidor nem login. Nada é salvo de forma
 * centralizada — para os clientes verem a mudança é preciso substituir o
 * arquivo public/menu.json no repositório e publicar de novo (ver README).
 */
import '@fontsource-variable/bricolage-grotesque';
import '../styles/main.css';
import '../styles/admin.css';
import { DRAFT_KEY, loadMenu } from '../lib/data';
import { formatPrice } from '../lib/format';
import { DIAS } from '../lib/hours';
import { SELO_LABEL } from '../lib/selos';
import { SELOS, type Intervalo, type Menu, type Produto, type Selo, type TipoRede } from '../lib/types';
import { validateMenu } from '../lib/validate';
import { h } from '../ui/dom';

const root = document.getElementById('admin')!;
let menu: Menu;
let dirty = false;
let tab: 'produtos' | 'categorias' | 'estabelecimento' | 'horarios' | 'json' = 'produtos';

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(new RegExp('[\\u0300-\\u036f]', 'g'), '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';
const uniqueId = (base: string, taken: Set<string>) => {
  let id = slug(base);
  let n = 2;
  while (taken.has(id)) id = `${slug(base)}-${n++}`;
  return id;
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function markDirty() {
  dirty = true;
  statusEl.textContent = 'Alterações não salvas';
  statusEl.className = 'admin__dirty is-dirty';
}

// ——— Campos reutilizáveis ———
function field(label: string, value: string, onInput: (v: string) => void, opts: { type?: string; multiline?: boolean; hint?: string; step?: string; required?: boolean } = {}) {
  const id = `f-${Math.random().toString(36).slice(2, 9)}`;
  const input = opts.multiline
    ? h('textarea', { id, rows: 3 })
    : h('input', { id, type: opts.type ?? 'text', step: opts.step, required: opts.required, inputmode: opts.type === 'number' ? 'decimal' : undefined });
  input.value = value;
  input.addEventListener('input', () => {
    onInput(input.value);
    markDirty();
  });
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, opts.hint ? h('small', {}, opts.hint) : null);
}
function check(label: string, checked: boolean, onChange: (v: boolean) => void) {
  const input = h('input', { type: 'checkbox' });
  input.checked = checked;
  input.addEventListener('change', () => {
    onChange(input.checked);
    markDirty();
    if (tab === 'produtos') renderTab();
  });
  return h('label', { class: 'check' }, input, label);
}
function btn(label: string, onClick: () => void, cls = 'btn btn--ghost btn--sm', attrs: Record<string, string> = {}) {
  const b = h('button', { type: 'button', class: cls, ...attrs }, label);
  b.addEventListener('click', onClick);
  return b;
}
function move<T>(arr: T[], i: number, d: number) {
  const j = i + d;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  markDirty();
  renderTab();
}

// ——— Abas ———
function productsTab(): HTMLElement {
  const ids = new Set(menu.produtos.map((p) => p.id));
  const add = btn(
    '+ Adicionar produto',
    () => {
      const p: Produto = {
        id: uniqueId('novo-produto', ids),
        categoria: menu.categorias[0]?.id ?? '',
        nome: 'Novo produto',
        descricao: '',
        preco: 0,
        imagem: 'images/sem-foto.svg',
        imagemAlt: 'Foto do produto',
        disponivel: true,
      };
      menu.produtos.push(p);
      markDirty();
      renderTab();
      document.querySelector<HTMLElement>(`[data-id="${p.id}"] input`)?.focus();
    },
    'btn btn--primary btn--sm',
  );

  const rows = menu.produtos.map((p, i) => {
    const cat = h('select', { 'aria-label': `Categoria de ${p.nome}` }, menu.categorias.map((c) => h('option', { value: c.id, selected: c.id === p.categoria }, c.nome)));
    cat.addEventListener('change', () => {
      p.categoria = cat.value;
      markDirty();
    });
    const selos = h(
      'fieldset',
      { class: 'selos' },
      h('legend', {}, 'Selos'),
      SELOS.map((s: Selo) =>
        check(SELO_LABEL[s], (p.selos ?? []).includes(s), (on) => {
          const set = new Set(p.selos ?? []);
          if (on) set.add(s);
          else set.delete(s);
          p.selos = SELOS.filter((x) => set.has(x));
          if (!p.selos.length) delete p.selos;
        }),
      ),
    );
    return h(
      'li',
      { class: `prod${p.disponivel ? '' : ' is-off'}`, 'data-id': p.id },
      h(
        'div',
        { class: 'prod__main' },
        field('Nome', p.nome, (v) => (p.nome = v)),
        h('div', { class: 'field' }, h('label', {}, 'Categoria'), cat),
        field('Preço (R$)', String(p.preco), (v) => (p.preco = Number(v.replace(',', '.'))), { type: 'number', step: '0.01', hint: formatPrice(p.preco) }),
        h('div', { class: 'prod__flags' }, check('Disponível', p.disponivel, (v) => (p.disponivel = v)), check('Destaque', Boolean(p.destaque), (v) => (v ? (p.destaque = true) : delete p.destaque))),
      ),
      h(
        'details',
        { class: 'prod__more' },
        h('summary', {}, 'Mais detalhes (descrição, foto, selos, ingredientes)'),
        h(
          'div',
          { class: 'prod__grid' },
          field('Descrição curta', p.descricao, (v) => (p.descricao = v), { multiline: true }),
          field('Detalhes (opcional)', p.detalhes ?? '', (v) => (v ? (p.detalhes = v) : delete p.detalhes), { multiline: true }),
          field('Foto grande (caminho ou URL https)', p.imagem, (v) => (p.imagem = v), { hint: 'Ex.: images/classico-27.webp (960×720)' }),
          field('Miniatura (opcional)', p.imagemMiniatura ?? '', (v) => (v ? (p.imagemMiniatura = v) : delete p.imagemMiniatura), { hint: 'Ex.: images/classico-27-thumb.webp (224×224)' }),
          field('Texto alternativo da foto', p.imagemAlt, (v) => (p.imagemAlt = v), { hint: 'Descreva a foto para leitores de tela.' }),
          field('Preço antigo (opcional)', p.precoAntigo ? String(p.precoAntigo) : '', (v) => (v ? (p.precoAntigo = Number(v.replace(',', '.'))) : delete p.precoAntigo), { type: 'number', step: '0.01' }),
          field('Ingredientes (separe por vírgula)', (p.ingredientes ?? []).join(', '), (v) => (list(v).length ? (p.ingredientes = list(v)) : delete p.ingredientes)),
          field('Alergênicos (separe por vírgula)', (p.alergenicos ?? []).join(', '), (v) => (list(v).length ? (p.alergenicos = list(v)) : delete p.alergenicos)),
          field('Serve (opcional)', p.serve ?? '', (v) => (v ? (p.serve = v) : delete p.serve), { hint: 'Ex.: Serve 2 pessoas' }),
          field('Identificador (id)', p.id, (v) => (p.id = slug(v)), { hint: 'Usado no link direto #produto-id. Letras minúsculas e hífen.' }),
          selos,
        ),
      ),
      h(
        'div',
        { class: 'prod__actions' },
        btn('↑', () => move(menu.produtos, i, -1), 'btn btn--ghost btn--sm', { 'aria-label': `Mover ${p.nome} para cima` }),
        btn('↓', () => move(menu.produtos, i, 1), 'btn btn--ghost btn--sm', { 'aria-label': `Mover ${p.nome} para baixo` }),
        btn('Duplicar', () => {
          menu.produtos.splice(i + 1, 0, { ...structuredClone(p), id: uniqueId(`${p.id}-copia`, ids), nome: `${p.nome} (cópia)` });
          markDirty();
          renderTab();
        }),
        btn(
          'Excluir',
          () => {
            if (!confirm(`Excluir "${p.nome}" do cardápio?`)) return;
            menu.produtos.splice(i, 1);
            markDirty();
            renderTab();
          },
          'btn btn--danger btn--sm',
        ),
      ),
    );
  });
  return h('section', {}, h('div', { class: 'admin__row' }, h('h2', {}, `Produtos (${menu.produtos.length})`), add), h('ul', { class: 'prods' }, rows));
}

function categoriesTab(): HTMLElement {
  const ids = new Set(menu.categorias.map((c) => c.id));
  const rows = menu.categorias.map((c, i) => {
    const count = menu.produtos.filter((p) => p.categoria === c.id).length;
    return h(
      'li',
      { class: 'cat' },
      field('Nome', c.nome, (v) => (c.nome = v)),
      field('Descrição (opcional)', c.descricao ?? '', (v) => (v ? (c.descricao = v) : delete c.descricao)),
      h('p', { class: 'cat__meta' }, `id: ${c.id} · ${count} produto(s)`),
      h(
        'div',
        { class: 'prod__actions' },
        btn('↑', () => move(menu.categorias, i, -1), 'btn btn--ghost btn--sm', { 'aria-label': `Mover ${c.nome} para cima` }),
        btn('↓', () => move(menu.categorias, i, 1), 'btn btn--ghost btn--sm', { 'aria-label': `Mover ${c.nome} para baixo` }),
        btn(
          'Excluir',
          () => {
            if (count > 0) return alert(`Mova ou exclua os ${count} produto(s) de "${c.nome}" antes de excluir a categoria.`);
            menu.categorias.splice(i, 1);
            markDirty();
            renderTab();
          },
          'btn btn--danger btn--sm',
        ),
      ),
    );
  });
  const add = btn(
    '+ Adicionar categoria',
    () => {
      const nome = prompt('Nome da nova categoria:');
      if (!nome) return;
      menu.categorias.push({ id: uniqueId(nome, ids), nome });
      markDirty();
      renderTab();
    },
    'btn btn--primary btn--sm',
  );
  return h('section', {}, h('div', { class: 'admin__row' }, h('h2', {}, 'Categorias'), add), h('p', { class: 'admin__hint' }, 'A ordem aqui é a ordem das abas no cardápio.'), h('ul', { class: 'prods' }, rows));
}

function establishmentTab(): HTMLElement {
  const e = menu.estabelecimento;
  const rede = (tipo: TipoRede, label: string, hint: string) => {
    const atual = e.redes.find((r) => r.tipo === tipo)?.valor ?? '';
    return field(label, atual, (v) => {
      e.redes = e.redes.filter((r) => r.tipo !== tipo);
      if (v.trim()) e.redes.push({ tipo, valor: v.trim() });
    }, { hint });
  };
  return h(
    'section',
    { class: 'form-grid' },
    h('h2', {}, 'Estabelecimento'),
    field('Nome', e.nome, (v) => (e.nome = v)),
    field('Slogan', e.slogan, (v) => (e.slogan = v)),
    field('Descrição (topo do cardápio)', e.descricao, (v) => (e.descricao = v), { multiline: true }),
    field('Sobre (menu de informações)', e.sobre, (v) => (e.sobre = v), { multiline: true, hint: 'Linha em branco separa parágrafos.' }),
    field('Telefone', e.telefone, (v) => (e.telefone = v.replace(/[^\d+]/g, '')), { hint: 'Formato +55DDDNÚMERO, ex.: +551130270027' }),
    field('WhatsApp', e.whatsapp, (v) => (e.whatsapp = v.replace(/[^\d+]/g, '')), { hint: 'Formato +55DDDNÚMERO, ex.: +5511970270027' }),
    field('Mensagem inicial do WhatsApp', e.whatsappMensagem, (v) => (e.whatsappMensagem = v)),
    field('E-mail', e.email, (v) => (e.email = v), { type: 'email' }),
    field('Rua', e.endereco.logradouro, (v) => (e.endereco.logradouro = v)),
    field('Número', e.endereco.numero, (v) => (e.endereco.numero = v)),
    field('Complemento', e.endereco.complemento ?? '', (v) => (v ? (e.endereco.complemento = v) : delete e.endereco.complemento)),
    field('Bairro', e.endereco.bairro, (v) => (e.endereco.bairro = v)),
    field('Cidade', e.endereco.cidade, (v) => (e.endereco.cidade = v)),
    field('UF', e.endereco.uf, (v) => (e.endereco.uf = v.toUpperCase())),
    field('CEP', e.endereco.cep, (v) => (e.endereco.cep = v)),
    rede('instagram', 'Instagram', 'Só o perfil, ex.: fornalha27burger'),
    rede('tiktok', 'TikTok', 'Só o perfil'),
    rede('facebook', 'Facebook', 'URL completa'),
    rede('youtube', 'YouTube', 'URL completa'),
    rede('site', 'Site', 'URL completa'),
    field('Formas de pagamento (separe por vírgula)', e.formasPagamento.join(', '), (v) => (e.formasPagamento = list(v))),
    field('Observações', e.observacoes ?? '', (v) => (v ? (e.observacoes = v) : delete e.observacoes), { multiline: true }),
    field('Fuso horário', e.fusoHorario, (v) => (e.fusoHorario = v), { hint: 'Ex.: America/Sao_Paulo, America/Manaus, America/Recife' }),
  );
}

function hoursTab(): HTMLElement {
  const e = menu.estabelecimento;
  const fmt = (ivs: Intervalo[]) => ivs.map(([a, f]) => `${a}-${f}`).join(', ');
  const rows = [1, 2, 3, 4, 5, 6, 0].map((d) =>
    field(DIAS[d]!, fmt(e.horarios[d] ?? []), (v) => {
      e.horarios[d] = list(v).map((part) => part.split('-').map((x) => x.trim()) as Intervalo);
    }, { hint: 'Ex.: 18:00-23:30  ·  dois turnos: 12:00-15:00, 18:00-23:00  ·  vazio = fechado  ·  fechar depois da meia-noite: 18:00-01:00' }),
  );
  return h('section', { class: 'form-grid' }, h('h2', {}, 'Horário de funcionamento'), ...rows);
}

function jsonTab(): HTMLElement {
  const area = h('textarea', { class: 'json', rows: 24, spellcheck: 'false', 'aria-label': 'Conteúdo do menu.json' });
  area.value = JSON.stringify(menu, null, 2);
  const apply = btn(
    'Aplicar JSON editado',
    () => {
      try {
        const data = JSON.parse(area.value);
        const r = validateMenu(data);
        if (!r.ok) return showReport(r.errors, r.warnings);
        menu = data as Menu;
        markDirty();
        showReport([], r.warnings, 'JSON aplicado.');
      } catch (err) {
        showReport([`JSON inválido: ${(err as Error).message}`], []);
      }
    },
    'btn btn--primary btn--sm',
  );
  return h('section', {}, h('div', { class: 'admin__row' }, h('h2', {}, 'JSON (avançado)'), apply), area);
}

// ——— Estrutura ———
const statusEl = h('p', { class: 'admin__dirty', role: 'status' }, '');
const report = h('div', { class: 'report', 'aria-live': 'polite' });
const panel = h('div', { class: 'admin__panel' });
const tabs = h('div', { class: 'admin__tabs', role: 'tablist' });

function showReport(errors: string[], warnings: string[], okMsg?: string) {
  report.replaceChildren(
    errors.length
      ? h('div', { class: 'report__box report__box--err', role: 'alert' }, h('strong', {}, `${errors.length} erro(s) — corrija antes de exportar:`), h('ul', {}, errors.map((e) => h('li', {}, e))))
      : h('div', { class: 'report__box report__box--ok' }, okMsg ?? 'Tudo certo: o cardápio é válido.'),
    ...(warnings.length ? [h('div', { class: 'report__box report__box--warn' }, h('strong', {}, 'Avisos:'), h('ul', {}, warnings.map((w) => h('li', {}, w))))] : []),
  );
}

function validate(): boolean {
  const r = validateMenu(menu);
  showReport(r.errors, r.warnings);
  return r.ok;
}

function renderTab() {
  const tabsDef: [typeof tab, string][] = [
    ['produtos', 'Produtos'],
    ['categorias', 'Categorias'],
    ['estabelecimento', 'Estabelecimento'],
    ['horarios', 'Horários'],
    ['json', 'JSON'],
  ];
  tabs.replaceChildren(
    ...tabsDef.map(([id, label]) => {
      const b = h('button', { type: 'button', role: 'tab', class: 'tab', 'aria-selected': String(tab === id) }, label);
      b.addEventListener('click', () => {
        tab = id;
        renderTab();
      });
      return b;
    }),
  );
  const builders = { produtos: productsTab, categorias: categoriesTab, estabelecimento: establishmentTab, horarios: hoursTab, json: jsonTab };
  panel.replaceChildren(builders[tab]());
}

function download() {
  if (!validate()) return;
  menu.atualizadoEm = today();
  const blob = new Blob([JSON.stringify(menu, null, 2) + '\n'], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'menu.json' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showReport([], [], 'menu.json exportado. Agora substitua public/menu.json no repositório e publique (veja o passo a passo acima).');
}

function saveDraft(): boolean {
  if (!validate()) return false;
  localStorage.setItem(DRAFT_KEY, JSON.stringify(menu));
  dirty = false;
  statusEl.textContent = 'Rascunho salvo neste navegador';
  statusEl.className = 'admin__dirty';
  return true;
}

function render(source: string) {
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'importar' });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const r = validateMenu(data);
      if (!r.ok) return showReport(r.errors, r.warnings);
      menu = data as Menu;
      markDirty();
      renderTab();
      showReport([], r.warnings, `Arquivo "${file.name}" importado.`);
    } catch (err) {
      showReport([`Não foi possível ler o arquivo: ${(err as Error).message}`], []);
    }
    fileInput.value = '';
  });

  root.replaceChildren(
    h(
      'header',
      { class: 'admin__head' },
      h('div', {}, h('h1', {}, 'Administração do cardápio'), h('p', { class: 'admin__hint' }, `Dados carregados de: ${source}.`)),
      h('a', { class: 'btn btn--ghost btn--sm', href: import.meta.env.BASE_URL }, 'Ver cardápio publicado'),
    ),
    h(
      'details',
      { class: 'admin__notice', open: true },
      h('summary', {}, 'Como funciona (leia antes de editar)'),
      h(
        'ol',
        {},
        h('li', {}, 'Edite produtos, preços, disponibilidade, horários e contatos nas abas abaixo.'),
        h('li', {}, 'Clique em “Salvar rascunho” e depois em “Pré-visualizar” para ver o resultado — só você vê, neste navegador.'),
        h('li', {}, 'Clique em “Exportar menu.json” e substitua o arquivo public/menu.json no repositório (pelo GitHub: abra o arquivo › ícone de lápis ou “Add file › Upload files”).'),
        h('li', {}, 'O deploy automático publica em ~1 minuto, na MESMA URL do adesivo NFC. Nenhum adesivo precisa ser trocado.'),
      ),
      h('p', { class: 'admin__warn' }, 'Importante: esta página não tem servidor nem login. Nada é salvo para os clientes até o arquivo ser publicado, e qualquer pessoa que abrir esta página só altera a cópia do próprio navegador.'),
    ),
    h(
      'div',
      { class: 'admin__toolbar' },
      btn('Validar', () => validate()),
      btn('Salvar rascunho', () => saveDraft()),
      btn('Pré-visualizar', () => {
        if (saveDraft()) window.open(`${import.meta.env.BASE_URL}?rascunho=1`, '_blank', 'noopener');
      }),
      btn('Exportar menu.json', download, 'btn btn--primary btn--sm'),
      h('label', { class: 'btn btn--ghost btn--sm', for: 'importar' }, 'Importar arquivo…'),
      fileInput,
      btn(
        'Descartar rascunho',
        async () => {
          if (!confirm('Descartar o rascunho e recarregar o cardápio publicado?')) return;
          localStorage.removeItem(DRAFT_KEY);
          menu = await loadMenu();
          dirty = false;
          statusEl.textContent = '';
          renderTab();
          report.replaceChildren();
        },
        'btn btn--danger btn--sm',
      ),
      statusEl,
    ),
    report,
    tabs,
    panel,
  );
  root.removeAttribute('aria-busy');
  renderTab();
}

window.addEventListener('beforeunload', (ev) => {
  if (dirty) ev.preventDefault();
});

async function start() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    const draft = raw ? (JSON.parse(raw) as Menu) : null;
    if (draft && validateMenu(draft).ok) {
      menu = draft;
      render('rascunho salvo neste navegador');
    } else {
      menu = await loadMenu();
      render('menu.json publicado');
    }
  } catch (err) {
    root.replaceChildren(h('p', { class: 'admin__loading', role: 'alert' }, `Erro ao carregar: ${(err as Error).message}`));
  }
}
void start();
