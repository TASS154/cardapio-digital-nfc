import type { Endereco, Rede } from './types';

const digits = (s: string) => s.replace(/\D/g, '');

/** https://wa.me/5511987650027?text=Ol%C3%A1 */
export function whatsappUrl(e164: string, mensagem?: string): string {
  const base = `https://wa.me/${digits(e164)}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

/** tel:+551140027027 */
export function telUrl(e164: string): string {
  return `tel:+${digits(e164)}`;
}

/** mailto:contato@exemplo.com.br?subject=… */
export function mailtoUrl(email: string, assunto?: string): string {
  return assunto ? `mailto:${email}?subject=${encodeURIComponent(assunto)}` : `mailto:${email}`;
}

export function formatAddress(e: Endereco): string {
  const linha1 = [`${e.logradouro}, ${e.numero}`, e.complemento].filter(Boolean).join(' – ');
  return `${linha1} – ${e.bairro}, ${e.cidade} – ${e.uf}, ${e.cep}`;
}

/** Link universal do Google Maps (abre o app no celular quando instalado). */
export function mapsUrl(nome: string, e: Endereco): string {
  const query = `${nome}, ${e.logradouro}, ${e.numero} - ${e.bairro}, ${e.cidade} - ${e.uf}, ${e.cep}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const REDE_LABEL: Record<Rede['tipo'], string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  x: 'X',
  site: 'Site',
};

/** Monta a URL de uma rede social. Instagram/TikTok aceitam só o perfil (com ou sem @). */
export function redeUrl(rede: Rede): string {
  const perfil = rede.valor.replace(/^@/, '').trim();
  switch (rede.tipo) {
    case 'instagram':
      return /^https?:/.test(perfil) ? perfil : `https://www.instagram.com/${perfil}/`;
    case 'tiktok':
      return /^https?:/.test(perfil) ? perfil : `https://www.tiktok.com/@${perfil}`;
    default:
      return rede.valor;
  }
}

/** Texto exibido para a rede: "@fornalha27" para perfis, domínio para URLs. */
export function redeHandle(rede: Rede): string {
  if (rede.tipo === 'instagram' || rede.tipo === 'tiktok') {
    if (!/^https?:/.test(rede.valor)) return `@${rede.valor.replace(/^@/, '')}`;
  }
  try {
    const u = new URL(redeUrl(rede));
    return (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
  } catch {
    return rede.valor;
  }
}
