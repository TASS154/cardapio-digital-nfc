const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Formata um preço em reais no padrão brasileiro: 32.9 → "R$ 32,90".
 * O espaço entre "R$" e o número é normalizado para espaço comum.
 */
export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return '';
  return brl.format(value).replace(new RegExp('[\\u00a0\\u202f]', 'g'), ' ');
}

/** Formata telefone E.164 brasileiro para exibição: +5511987650027 → "(11) 98765-0027". */
export function formatPhone(e164: string): string {
  const digits = e164.replace(/\D/g, '');
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  const ddd = local.slice(0, 2);
  const num = local.slice(2);
  if (num.length === 9) return `(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`;
  if (num.length === 8) return `(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
  return e164;
}

/** Converte "2026-12-19" em "19/12/2026" sem depender do fuso do aparelho. */
export function formatDateBR(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}
