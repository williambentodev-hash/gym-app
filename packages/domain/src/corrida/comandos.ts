import { aceitar, recusar, type Decisao } from '../comum/index';
import type { Corrida, EstadoCorrida, EventoCorrida } from './modelo';
import { VELOCIDADE_MAXIMA_MS } from './rastreio';

type D = Decisao<EventoCorrida>;

export function registrarCorrida(e: EstadoCorrida, c: Corrida, agora: Date): D {
  if (e.corridas[c.corridaId]) return recusar('corrida já registrada');
  if (!c.titulo.trim()) return recusar('dê um nome à corrida');
  if (!(c.distanciaM >= 1)) return recusar('informe a distância');
  if (!(c.duracaoSeg >= 1)) return recusar('informe o tempo');
  if (c.distanciaM > 500_000 || c.duracaoSeg > 48 * 3600) return recusar('distância ou tempo acima do limite');
  if (c.distanciaM / c.duracaoSeg > VELOCIDADE_MAXIMA_MS) return recusar('confira a distância e o tempo: esse ritmo é rápido demais para uma corrida');
  if (Date.parse(c.inicioEm) > agora.getTime()) return recusar('a data da corrida está no futuro');
  return aceitar({ type: 'CorridaRegistrada', payload: c });
}

export function editarCorrida(e: EstadoCorrida, i: Extract<EventoCorrida, { type: 'CorridaEditada' }>['payload']): D {
  if (!e.corridas[i.corridaId]) return recusar('corrida não encontrada');
  if (!i.titulo.trim()) return recusar('dê um nome à corrida');
  return aceitar({ type: 'CorridaEditada', payload: i });
}

export function excluirCorrida(e: EstadoCorrida, corridaId: string): D {
  return e.corridas[corridaId] ? aceitar({ type: 'CorridaExcluida', payload: { corridaId } }) : recusar('corrida não encontrada');
}

export function definirMetaCorrida(kmPorSemana: number): D {
  if (!Number.isInteger(kmPorSemana) || kmPorSemana < 0 || kmPorSemana > 500) return recusar('meta semanal inválida');
  return aceitar({ type: 'MetaCorridaDefinida', payload: { kmPorSemana } });
}
