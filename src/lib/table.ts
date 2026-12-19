/**
 * Lê o parâmetro opcional de mesa/local da URL do adesivo, ex.: `?mesa=12`.
 * Aceita apenas letras, números e hífen (até 12 caracteres) para evitar
 * conteúdo arbitrário na tela. Retorna o rótulo pronto para exibir ou null.
 *
 *   ?mesa=12      → "Mesa 12"
 *   ?mesa=balcao  → "Balcão"
 *   ?mesa=varanda-3 → "Mesa varanda-3"
 */
export function parseMesa(search: string): string | null {
  const raw = new URLSearchParams(search).get('mesa');
  if (!raw) return null;
  const value = raw.trim();
  if (!/^[\p{L}\p{N}-]{1,12}$/u.test(value)) return null;
  const lower = value.toLowerCase();
  if (lower === 'balcao' || lower === 'balcão') return 'Balcão';
  if (lower === 'viagem' || lower === 'retirada') return 'Retirada';
  return `Mesa ${value}`;
}
