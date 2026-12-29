// Formatação e leitura de valores da corrida (apresentação; as regras ficam em @gym/domain).
import type { Corrida } from '@gym/domain';

export const km = (m: number, casas = 2) => (m / 1000).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

/** Ritmo "5:32" (min/km). Acima de 30 min/km é gente parada: mostra traço. */
export function ritmo(segPorKm: number | undefined): string {
  if (segPorKm === undefined || !Number.isFinite(segPorKm) || segPorKm > 1800) return '–:––';
  const s = Math.round(segPorKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export const ritmoMedio = (c: Pick<Corrida, 'distanciaM' | 'duracaoSeg'>) => ritmo((c.duracaoSeg / c.distanciaM) * 1000);

export function tituloPadrao(d: Date): string {
  const h = d.getHours();
  return h < 5 ? 'Corrida da madrugada' : h < 12 ? 'Corrida da manhã' : h < 18 ? 'Corrida da tarde' : 'Corrida da noite';
}

export function quando(iso: string): string {
  const s = new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const ESFORCOS = [[3, 'Leve'], [5, 'Moderado'], [7, 'Forte'], [10, 'Máximo']] as const;
export const nomeEsforco = (n: number) => ESFORCOS.find(([v]) => n <= v)?.[1] ?? 'Máximo';

/** "5,2" ou "5.2" (km) → metros. */
export function lerKm(texto: string): number | null {
  const s = texto.trim().replace(',', '.');
  return /^\d{1,3}(\.\d{1,3})?$/.test(s) ? Math.round(Number(s) * 1000) : null;
}

/** "28" (minutos), "28:30" ou "1:05:20" → segundos. */
export function lerTempo(texto: string): number | null {
  const s = texto.trim();
  if (/^\d{1,3}$/.test(s)) return Number(s) * 60;
  const m = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(s);
  if (!m || (m[1] && Number(m[2]) > 59)) return null;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/** "29/12/2026" → meio-dia daquele dia (ou agora, se for hoje e ainda não chegou o meio-dia). */
export function lerData(texto: string, agora: Date): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12);
  if (d.getDate() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1) return null;
  return d.toDateString() === agora.toDateString() && d > agora ? agora : d;
}
