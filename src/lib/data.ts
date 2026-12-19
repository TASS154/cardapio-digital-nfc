import type { Menu } from './types';
import { parseMenu } from './validate';

/** Chave do rascunho salvo pela página de administração (somente neste navegador). */
export const DRAFT_KEY = 'cardapio-nfc:rascunho';

export function menuUrl(): string {
  return `${import.meta.env.BASE_URL}menu.json`;
}

/**
 * Carrega o menu.json publicado. `cache: 'no-cache'` faz o navegador
 * revalidar com o servidor a cada visita: quem encostar o celular no adesivo
 * logo depois de uma atualização já vê os preços novos.
 */
export async function loadMenu(timeoutMs = 10000): Promise<Menu> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(menuUrl(), { cache: 'no-cache', signal: ctrl.signal });
    if (!res.ok) throw new Error(`Não foi possível carregar o cardápio (HTTP ${res.status}).`);
    return parseMenu(await res.json());
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw new Error('O carregamento demorou demais. Verifique sua conexão.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Rascunho salvo pela página de administração, se existir e for válido. */
export function loadDraft(): Menu | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? parseMenu(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
