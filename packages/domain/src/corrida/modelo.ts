// Contexto Corrida (ADR-0019): atividades ao ar livre ou na esteira, independentes de ficha e sessão.
import { z } from 'zod';
import { Id } from '../comum/index';
import { MAX_CARACTERES_PERCURSO, MAX_TRECHOS } from './trajeto';

const Anotacoes = {
  titulo: z.string().trim().min(1).max(80),
  esforco: z.number().int().min(1).max(10).optional(),
  nota: z.string().trim().max(500).optional(),
};

export const EventosCorrida = {
  CorridaRegistrada: z.object({
    corridaId: Id,
    origem: z.enum(['gps', 'manual']),
    /** Quando a corrida começou (o `ocorridoEm` do envelope é a hora do registro). */
    inicioEm: z.iso.datetime(),
    distanciaM: z.number().int().min(1).max(500_000),
    /** Tempo ativo, sem as pausas. */
    duracaoSeg: z.number().int().min(1).max(48 * 3600),
    /** Trechos codificados (trajeto.ts). Ausente em corrida manual ou se a pessoa preferiu não salvar o percurso. */
    percurso: z.array(z.string().max(MAX_CARACTERES_PERCURSO)).max(MAX_TRECHOS).optional(),
    ...Anotacoes,
  }),
  /** Anotações inteiras (P4). O que foi medido não muda. */
  CorridaEditada: z.object({ corridaId: Id, ...Anotacoes }),
  CorridaExcluida: z.object({ corridaId: Id }),
  /** 0 = sem meta. */
  MetaCorridaDefinida: z.object({ kmPorSemana: z.number().int().min(0).max(500) }),
} as const;

export type EventoCorrida = {
  [K in keyof typeof EventosCorrida]: { type: K; payload: z.infer<(typeof EventosCorrida)[K]> };
}[keyof typeof EventosCorrida];

export type Corrida = z.infer<(typeof EventosCorrida)['CorridaRegistrada']>;
export type EstadoCorrida = { corridas: Readonly<Record<string, Corrida>>; metaKmPorSemana: number };
export const estadoInicialCorrida: EstadoCorrida = { corridas: {}, metaKmPorSemana: 0 };

export function reduzirCorrida(estado: EstadoCorrida, e: EventoCorrida): EstadoCorrida {
  if (e.type === 'MetaCorridaDefinida') return { ...estado, metaKmPorSemana: e.payload.kmPorSemana };
  const atual = estado.corridas[e.payload.corridaId];
  if (e.type === 'CorridaRegistrada') return atual ? estado : { ...estado, corridas: { ...estado.corridas, [e.payload.corridaId]: e.payload } };
  if (!atual) return estado; // P8
  if (e.type === 'CorridaExcluida') {
    const { [e.payload.corridaId]: _, ...corridas } = estado.corridas;
    return { ...estado, corridas };
  }
  const { esforco: _e, nota: _n, ...medido } = atual;
  return { ...estado, corridas: { ...estado.corridas, [atual.corridaId]: { ...medido, ...e.payload } } };
}
