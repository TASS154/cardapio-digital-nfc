import '@fontsource-variable/bricolage-grotesque';
import './styles/main.css';
import { loadDraft, loadMenu } from './lib/data';
import { parseMesa } from './lib/table';
import { renderApp, renderError } from './ui/menu';

const root = document.getElementById('app')!;

async function start() {
  root.setAttribute('aria-busy', 'true');
  const params = new URLSearchParams(location.search);
  const mesa = parseMesa(location.search);
  try {
    // ?rascunho=1 → pré-visualiza o rascunho salvo pela página de administração (só neste navegador).
    const draft = params.get('rascunho') === '1' ? loadDraft() : null;
    const menu = draft ?? (await loadMenu());
    document.title = `${menu.estabelecimento.nome} · Cardápio digital`;
    renderApp(root, menu, { mesa, draft: Boolean(draft) });
  } catch (err) {
    console.error(err);
    renderError(root, (err as Error).message, () => location.reload());
  }
}

void start();
