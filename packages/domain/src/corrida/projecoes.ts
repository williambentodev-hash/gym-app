// Projeções da Corrida (P6): recalculáveis a partir dos eventos.
import type { Corrida, EstadoCorrida } from './modelo';
import { decodificarPercurso, melhorTempo } from './trajeto';

export const corridasRecentes = (e: EstadoCorrida): Corrida[] => Object.values(e.corridas).sort((a, b) => Date.parse(b.inicioEm) - Date.parse(a.inicioEm));

/** Segunda-feira, 0h, no fuso do aparelho: a corrida de domingo à noite pertence à semana que termina. */
export function inicioDaSemana(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
}

export type SemanaCorrida = { inicio: Date; distanciaM: number; duracaoSeg: number; corridas: number };

/** As últimas `n` semanas, da mais antiga para a atual (semanas sem corrida aparecem zeradas). */
export function semanasDeCorrida(e: EstadoCorrida, agora: Date, n: number): SemanaCorrida[] {
  const atual = inicioDaSemana(agora);
  const semanas = Array.from({ length: n }, (_, i): SemanaCorrida => ({
    inicio: new Date(atual.getFullYear(), atual.getMonth(), atual.getDate() - 7 * (n - 1 - i)), distanciaM: 0, duracaoSeg: 0, corridas: 0,
  }));
  const porInicio = new Map(semanas.map((s) => [s.inicio.getTime(), s]));
  for (const c of Object.values(e.corridas)) {
    const s = porInicio.get(inicioDaSemana(new Date(c.inicioEm)).getTime());
    if (!s) continue;
    s.distanciaM += c.distanciaM;
    s.duracaoSeg += c.duracaoSeg;
    s.corridas++;
  }
  return semanas;
}

export const DISTANCIAS_RECORDE = [
  { nome: '1 km', metros: 1000 },
  { nome: '5 km', metros: 5000 },
  { nome: '10 km', metros: 10_000 },
  { nome: 'Meia maratona', metros: 21_097.5 },
  { nome: 'Maratona', metros: 42_195 },
] as const;

/** Melhor tempo da corrida numa distância. Sem percurso só vale quando a corrida TEM aquela distância (até +5%). */
export function tempoNaDistancia(c: Corrida, metros: number): number | undefined {
  if (c.distanciaM < metros) return undefined;
  if (c.percurso?.length) return melhorTempo(decodificarPercurso(c.percurso), c.distanciaM, c.duracaoSeg, metros);
  return c.distanciaM <= metros * 1.05 ? (c.duracaoSeg * metros) / c.distanciaM : undefined;
}

export type RecordesCorrida = {
  maisLonga?: Corrida;
  tempos: { nome: string; metros: number; duracaoSeg: number; corridaId: string }[];
};

export function recordesDeCorrida(e: EstadoCorrida): RecordesCorrida {
  const todas = corridasRecentes(e).reverse(); // empate: vale a primeira vez
  const maisLonga = todas.reduce<Corrida | undefined>((m, c) => (!m || c.distanciaM > m.distanciaM ? c : m), undefined);
  const melhores = new Map<number, { duracaoSeg: number; corridaId: string }>();
  for (const c of todas)
    for (const { metros } of DISTANCIAS_RECORDE) {
      const t = tempoNaDistancia(c, metros);
      const m = melhores.get(metros);
      if (t !== undefined && (!m || t < m.duracaoSeg)) melhores.set(metros, { duracaoSeg: t, corridaId: c.corridaId });
    }
  return {
    ...(maisLonga ? { maisLonga } : {}),
    tempos: DISTANCIAS_RECORDE.flatMap(({ nome, metros }) => (melhores.has(metros) ? [{ nome, metros, ...melhores.get(metros)! }] : [])),
  };
}
