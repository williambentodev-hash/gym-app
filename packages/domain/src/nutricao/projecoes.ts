// Projeções da Nutrição (P6): recalculáveis a partir dos eventos. Dias no fuso do aparelho.
import type { Nutrientes } from './alimentos';
import { TIPOS_REFEICAO, type EstadoNutricao, type ItemRefeicao, type Refeicao, type TipoRefeicao } from './modelo';

export function somar(itens: readonly ItemRefeicao[]): Nutrientes {
  const t = itens.reduce((s, i) => ({ kcal: s.kcal + i.kcal, proteinaG: s.proteinaG + i.proteinaG, carboidratoG: s.carboidratoG + i.carboidratoG, gorduraG: s.gorduraG + i.gorduraG }), { kcal: 0, proteinaG: 0, carboidratoG: 0, gorduraG: 0 });
  return { kcal: Math.round(t.kcal), proteinaG: Math.round(t.proteinaG), carboidratoG: Math.round(t.carboidratoG), gorduraG: Math.round(t.gorduraG) };
}

const doMesmoDia = (iso: string, dia: Date) => new Date(iso).toDateString() === dia.toDateString();

export function refeicoesDoDia(e: EstadoNutricao, dia: Date): Refeicao[] {
  return Object.values(e.refeicoes).filter((r) => doMesmoDia(r.em, dia)).sort((a, b) => a.em.localeCompare(b.em) || TIPOS_REFEICAO.indexOf(a.tipo) - TIPOS_REFEICAO.indexOf(b.tipo));
}
export const totalDoDia = (e: EstadoNutricao, dia: Date): Nutrientes => somar(refeicoesDoDia(e, dia).flatMap((r) => r.itens));

/** Os últimos `n` dias, do mais antigo ao atual (dias sem registro aparecem zerados). */
export function diasDeNutricao(e: EstadoNutricao, ate: Date, n: number): Array<{ dia: Date; refeicoes: number } & Nutrientes> {
  return Array.from({ length: n }, (_, i) => {
    const dia = new Date(ate.getFullYear(), ate.getMonth(), ate.getDate() - (n - 1 - i));
    const rs = refeicoesDoDia(e, dia);
    return { dia, refeicoes: rs.length, ...somar(rs.flatMap((r) => r.itens)) };
  });
}

/** Alimentos já registrados, do mais recente ao mais antigo e sem repetir, com o último peso usado. */
export function alimentosRecentes(e: EstadoNutricao, limite: number): ItemRefeicao[] {
  const vistos = new Map<string, ItemRefeicao>();
  for (const r of Object.values(e.refeicoes).sort((a, b) => b.em.localeCompare(a.em)))
    for (const i of r.itens) {
      const chave = i.alimentoId ?? i.nome.toLowerCase();
      if (!vistos.has(chave)) vistos.set(chave, i);
      if (vistos.size >= limite) return [...vistos.values()];
    }
  return [...vistos.values()];
}

export function tipoPeloHorario(d: Date): TipoRefeicao {
  const h = d.getHours();
  return h >= 4 && h < 10 ? 'cafe' : h >= 11 && h < 15 ? 'almoco' : h >= 18 && h < 23 ? 'jantar' : 'lanche';
}
