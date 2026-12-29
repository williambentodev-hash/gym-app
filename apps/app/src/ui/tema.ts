// Tokens do tema (docs/design/identidade-visual.md). Nenhuma cor ou medida solta nos componentes.
import type { TextStyle } from 'react-native';

export const cores = {
  fundo: '#121214', // grafite: o "preto menos preto"
  superficie: '#1C1C1F',
  superficieElevada: '#26262A',
  separador: '#2E2E33',
  texto: '#F5F5F7',
  textoSecundario: '#A1A1A8',
  textoTerciario: '#6E6E76',
  acento: '#FF7A1A',
  acentoPressionado: '#E8650A',
  acentoSuave: 'rgba(255,122,26,0.14)',
  textoSobreAcento: '#121214', // contraste > 7:1 (branco sobre laranja reprova no WCAG AA)
  sucesso: '#30D158',
  alerta: '#FFD60A',
  erro: '#FF453A',
} as const;

export const espaco = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
/** Mesma forma do Rumo e do Prumo: cartões bem arredondados, controles médios, pílulas. */
export const raio = { destaque: 28, cartao: 24, bloco: 18, botao: 12, pilula: 999 } as const;
export const margemTela = 20;
export const alvoToque = 44;
/** Largura máxima do conteúdo: painéis (abas) e telas de leitura/formulário. */
export const largura = { painel: 1152, leitura: 720 } as const;
/** Pontos de quebra: navegação no topo e duas colunas. */
export const quebra = { media: 640, grande: 1024 } as const;

/** Manrope, um arquivo por peso (carregados em app/_layout.tsx). Nunca use fontWeight junto: o navegador engrossaria de novo. */
export const fonte = { normal: 'Manrope_400Regular', media: 'Manrope_600SemiBold', forte: 'Manrope_700Bold', extra: 'Manrope_800ExtraBold' } as const;

const t = (fontSize: number, fontFamily: string, extra: TextStyle = {}): TextStyle => ({ fontSize, fontFamily, color: cores.texto, ...extra });
const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const tipo = {
  tituloGrande: t(34, fonte.extra, { letterSpacing: -0.85 }),
  titulo: t(21, fonte.forte, { letterSpacing: -0.4 }),
  subtitulo: t(18, fonte.forte, { letterSpacing: -0.3 }),
  destaque: t(16, fonte.forte),
  corpo: t(16, fonte.media),
  apoio: t(15, fonte.normal, { color: cores.textoSecundario, lineHeight: 22 }),
  nota: t(13, fonte.normal, { color: cores.textoSecundario, lineHeight: 19 }),
  rotulo: t(13, fonte.media, { color: cores.textoSecundario }),
  /** Linha curta acima do título da tela, na cor da marca. */
  sobrelinha: t(11, fonte.forte, { color: cores.acento, textTransform: 'uppercase', letterSpacing: 1.5 }),
  numeroGrande: t(48, fonte.extra, { letterSpacing: -1.5, ...tabular }),
  numero: t(16, fonte.forte, tabular),
} as const;
