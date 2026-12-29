// Corrida sendo gravada: máquina de estados pura. Quem lê o GPS e o relógio é o app; aqui só se decide o que vale.
import { distanciaEntre, type Ponto } from './trajeto';

export type Rastreio = {
  corridaId: string;
  inicioEm: string;
  status: 'gravando' | 'pausada';
  /** Segundos ativos acumulados até a última pausa. */
  ativoAntesSeg: number;
  /** Relógio (ms) da última retomada; null quando pausada. */
  retomadaEmMs: number | null;
  trechos: readonly (readonly Ponto[])[];
  distanciaM: number;
};

export type LeituraGps = { lat: number; lon: number; precisaoM: number | null; alt?: number | null };

/** Leituras menos precisas que isto são descartadas (sinal ruim, dentro de prédio). */
export const PRECISAO_MAXIMA_M = 35;
/** Mais rápido que isto é salto do GPS, não corrida (recorde mundial dos 100 m: ~12,4 m/s no pico). */
export const VELOCIDADE_MAXIMA_MS = 12;

export function iniciarRastreio(corridaId: string, agoraMs: number): Rastreio {
  return { corridaId, inicioEm: new Date(agoraMs).toISOString(), status: 'gravando', ativoAntesSeg: 0, retomadaEmMs: agoraMs, trechos: [[]], distanciaM: 0 };
}

export function tempoAtivoSeg(r: Rastreio, agoraMs: number): number {
  return r.ativoAntesSeg + (r.retomadaEmMs === null ? 0 : Math.max(0, (agoraMs - r.retomadaEmMs) / 1000));
}

export function pausarRastreio(r: Rastreio, agoraMs: number): Rastreio {
  return r.status === 'pausada' ? r : { ...r, status: 'pausada', ativoAntesSeg: tempoAtivoSeg(r, agoraMs), retomadaEmMs: null };
}

export function retomarRastreio(r: Rastreio, agoraMs: number): Rastreio {
  if (r.status === 'gravando') return r;
  const trechos = r.trechos.at(-1)?.length ? [...r.trechos, []] : r.trechos;
  return { ...r, status: 'gravando', retomadaEmMs: agoraMs, trechos };
}

/**
 * Aceita ou ignora uma leitura. Devolve o MESMO objeto quando ignora (nada mudou).
 * `lidaEmMs` é a hora da LEITURA: com a tela apagada o Android entrega em lotes atrasados.
 */
export function registrarLeitura(r: Rastreio, l: LeituraGps, lidaEmMs: number): Rastreio {
  if (r.status !== 'gravando' || r.retomadaEmMs === null) return r;
  if (lidaEmMs < r.retomadaEmMs) return r; // posição antiga, guardada de antes de iniciar ou de continuar
  const precisao = l.precisaoM ?? PRECISAO_MAXIMA_M;
  if (precisao > PRECISAO_MAXIMA_M) return r;
  const t = tempoAtivoSeg(r, lidaEmMs);
  const ponto: Ponto = { lat: l.lat, lon: l.lon, t, ...(typeof l.alt === 'number' ? { alt: l.alt } : {}) };
  const trecho = r.trechos.at(-1) ?? [];
  const ultimo = trecho.at(-1);
  let d = 0;
  if (ultimo) {
    if (t < ultimo.t) return r; // lote fora de ordem
    d = distanciaEntre(ultimo, ponto);
    // Parado, o GPS "passeia" em volta do ponto: exige um deslocamento mínimo proporcional à imprecisão.
    if (d < Math.min(10, Math.max(4, precisao / 3))) return r;
    if (d > VELOCIDADE_MAXIMA_MS * Math.max(0.5, t - ultimo.t)) return r;
  }
  return { ...r, trechos: [...r.trechos.slice(0, -1), [...trecho, ponto]], distanciaM: r.distanciaM + d };
}

/** Ritmo do último minuto (s/km), ou undefined sem dados suficientes. */
export function ritmoAtual(r: Rastreio, agoraMs: number): number | undefined {
  const JANELA_SEG = 60;
  const trecho = r.trechos.at(-1) ?? [];
  const ultimo = trecho.at(-1);
  if (!ultimo || r.status !== 'gravando' || tempoAtivoSeg(r, agoraMs) - ultimo.t > 15) return undefined;
  let d = 0, i = trecho.length - 1;
  for (; i > 0 && ultimo.t - trecho[i - 1]!.t <= JANELA_SEG; i--) d += distanciaEntre(trecho[i - 1]!, trecho[i]!);
  return d >= 20 ? ((ultimo.t - trecho[i]!.t) / d) * 1000 : undefined;
}
