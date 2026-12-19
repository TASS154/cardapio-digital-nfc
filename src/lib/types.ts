/**
 * Tipos do arquivo de dados `public/menu.json`.
 * O cardápio inteiro (estabelecimento, categorias, produtos, preços e
 * disponibilidade) vive nesse arquivo, separado da apresentação.
 */

/** Selos aceitos nos produtos. */
export const SELOS = ['mais-pedido', 'vegetariano', 'vegano', 'picante', 'novo', 'sem-gluten'] as const;
export type Selo = (typeof SELOS)[number];

/** Intervalo de funcionamento no formato 24h, ex.: ["18:00", "23:30"]. Se fecha < abre, atravessa a meia-noite. */
export type Intervalo = [abre: string, fecha: string];

/** Horários por dia da semana: índice 0 = domingo … 6 = sábado. Dia vazio = fechado. */
export type Horarios = [Intervalo[], Intervalo[], Intervalo[], Intervalo[], Intervalo[], Intervalo[], Intervalo[]];

/** Crédito de uma foto com licença livre (exibido no detalhe do produto). */
export interface Credito {
  autor: string;
  licenca: string;
  /** Página da foto na fonte original (ex.: Wikimedia Commons). */
  fonte: string;
}

export interface Endereco {
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
}

export type TipoRede = 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'x' | 'site';

export interface Rede {
  tipo: TipoRede;
  /** Perfil (sem @) para Instagram/TikTok, ou URL completa para os demais. */
  valor: string;
}

export interface Estabelecimento {
  nome: string;
  slogan: string;
  descricao: string;
  sobre: string;
  logo: string;
  capa: string;
  capaAlt: string;
  capaCredito?: Credito;
  endereco: Endereco;
  /** Telefone em formato E.164, ex.: +551140027027 */
  telefone: string;
  /** WhatsApp em formato E.164, ex.: +5511987650027 */
  whatsapp: string;
  whatsappMensagem: string;
  email: string;
  redes: Rede[];
  fusoHorario: string;
  horarios: Horarios;
  formasPagamento: string[];
  observacoes?: string;
}

export interface Categoria {
  id: string;
  nome: string;
  descricao?: string;
}

export interface Produto {
  id: string;
  categoria: string;
  nome: string;
  descricao: string;
  detalhes?: string;
  preco: number;
  precoAntigo?: number;
  /** Foto grande (detalhe). Caminho relativo à raiz do site ou URL https. */
  imagem: string;
  /** Miniatura quadrada usada na lista. Se ausente, usa `imagem`. */
  imagemMiniatura?: string;
  imagemAlt: string;
  credito?: Credito;
  disponivel: boolean;
  destaque?: boolean;
  selos?: Selo[];
  ingredientes?: string[];
  alergenicos?: string[];
  serve?: string;
}

export interface Menu {
  versao: number;
  atualizadoEm: string;
  estabelecimento: Estabelecimento;
  categorias: Categoria[];
  produtos: Produto[];
}
