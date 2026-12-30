// Contexto Nutrição (ADR-0021): refeições com o peso e os nutrientes de cada alimento.
import { z } from 'zod';
import { Id } from '../comum/index';

export const TIPOS_REFEICAO = ['cafe', 'almoco', 'lanche', 'jantar', 'outro'] as const;
export type TipoRefeicao = (typeof TIPOS_REFEICAO)[number];
export const MAX_ITENS_REFEICAO = 30; // cabe com folga no limite de 16 KB por evento

const g = z.number().min(0).max(5000);
export const ItemRefeicao = z.object({
  nome: z.string().trim().min(1).max(100),
  gramas: z.number().positive().max(5000),
  /** Valores da PORÇÃO, copiados na hora do registro: mudar a tabela não reescreve o passado. */
  kcal: z.number().min(0).max(20_000),
  proteinaG: g,
  carboidratoG: g,
  gorduraG: g,
  /** Item da tabela nutricional; ausente quando a pessoa informou as calorias. */
  alimentoId: z.string().max(40).optional(),
  /** O peso veio da IA e não foi corrigido pela pessoa. */
  estimado: z.boolean().optional(),
});
export type ItemRefeicao = z.infer<typeof ItemRefeicao>;

const Conteudo = {
  refeicaoId: Id,
  /** Quando comeu (o `ocorridoEm` do envelope é a hora do registro). */
  em: z.iso.datetime(),
  tipo: z.enum(TIPOS_REFEICAO),
  itens: z.array(ItemRefeicao).min(1).max(MAX_ITENS_REFEICAO),
};

export const EventosNutricao = {
  RefeicaoRegistrada: z.object(Conteudo),
  /** Estado inteiro (P4): a edição mais recente vale. */
  RefeicaoEditada: z.object(Conteudo),
  RefeicaoExcluida: z.object({ refeicaoId: Id }),
  /** 0 = sem meta. */
  MetaNutricaoDefinida: z.object({ kcalPorDia: z.number().int().min(0).max(10_000), proteinaPorDiaG: z.number().int().min(0).max(500) }),
} as const;

export type EventoNutricao = {
  [K in keyof typeof EventosNutricao]: { type: K; payload: z.infer<(typeof EventosNutricao)[K]> };
}[keyof typeof EventosNutricao];

export type Refeicao = z.infer<(typeof EventosNutricao)['RefeicaoRegistrada']>;
export type MetaNutricao = z.infer<(typeof EventosNutricao)['MetaNutricaoDefinida']>;
export type EstadoNutricao = { refeicoes: Readonly<Record<string, Refeicao>>; meta: MetaNutricao };
export const estadoInicialNutricao: EstadoNutricao = { refeicoes: {}, meta: { kcalPorDia: 0, proteinaPorDiaG: 0 } };

export function reduzirNutricao(estado: EstadoNutricao, e: EventoNutricao): EstadoNutricao {
  if (e.type === 'MetaNutricaoDefinida') return { ...estado, meta: e.payload };
  const id = e.payload.refeicaoId;
  const existe = !!estado.refeicoes[id];
  if (existe === (e.type === 'RefeicaoRegistrada')) return estado; // repetido, ou edição/exclusão do que não existe (P8)
  if (e.type === 'RefeicaoExcluida') {
    const { [id]: _, ...refeicoes } = estado.refeicoes;
    return { ...estado, refeicoes };
  }
  return { ...estado, refeicoes: { ...estado.refeicoes, [id]: e.payload } };
}
