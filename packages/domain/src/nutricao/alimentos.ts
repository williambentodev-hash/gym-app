// Tabela nutricional: consulta, busca e cálculo da porção. Valores por 100 g (tabela.ts é gerada).
import type { ItemRefeicao } from './modelo';
import { TABELA_BRUTA } from './tabela';

export type Nutrientes = { kcal: number; proteinaG: number; carboidratoG: number; gorduraG: number };
export type Alimento = { id: string; nome: string; por100g: Nutrientes };

export const ALIMENTOS: readonly Alimento[] = TABELA_BRUTA.map(([id, nome, kcal, proteinaG, carboidratoG, gorduraG]) => ({ id, nome, por100g: { kcal, proteinaG, carboidratoG, gorduraG } }));
const POR_ID = new Map(ALIMENTOS.map((a) => [a.id, a]));
export const alimentoPorId = (id: string): Alimento | undefined => POR_ID.get(id);

const decimo = (n: number) => Math.round(n * 10) / 10;

/** Nutrientes de uma porção, prontos para o registro. */
export function porcao(nome: string, por100g: Nutrientes, gramas: number, extra: Pick<ItemRefeicao, 'alimentoId' | 'estimado'> = {}): ItemRefeicao {
  const f = gramas / 100;
  return { nome, gramas, kcal: Math.round(por100g.kcal * f), proteinaG: decimo(por100g.proteinaG * f), carboidratoG: decimo(por100g.carboidratoG * f), gorduraG: decimo(por100g.gorduraG * f), ...extra };
}

/** Valores por 100 g de um item já registrado: da tabela ou, no alimento próprio, deduzidos da porção. */
export function por100gDe(item: ItemRefeicao): Nutrientes {
  const daTabela = item.alimentoId ? alimentoPorId(item.alimentoId) : undefined;
  if (daTabela) return daTabela.por100g;
  const f = 100 / item.gramas;
  return { kcal: item.kcal * f, proteinaG: item.proteinaG * f, carboidratoG: item.carboidratoG * f, gorduraG: item.gorduraG * f };
}

export const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const INDICE = ALIMENTOS.map((a) => ({ a, palavras: normalizar(a.nome).split(/[^a-z0-9]+/).filter(Boolean) }));

/** Todos os termos precisam começar alguma palavra do nome. Ganha quem começa pelo termo; depois, o preparo pronto e o nome mais curto. */
export function buscarAlimentos(texto: string, limite = 20): Alimento[] {
  const termos = normalizar(texto).split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !['de', 'com', 'do', 'da', 'sem', 'em'].includes(t));
  if (!termos.length) return [];
  return INDICE.filter(({ palavras }) => termos.every((t) => palavras.some((p) => p.startsWith(t))))
    .map(({ a, palavras }) => ({ a, nota: (palavras[0]!.startsWith(termos[0]!) ? 0 : 100) + (/^(cru|crua|crus|cruas)$/.test(palavras.at(-1)!) ? 20 : 0) + palavras.length }))
    .sort((x, y) => x.nota - y.nota || x.a.nome.localeCompare(y.a.nome))
    .slice(0, limite)
    .map(({ a }) => a);
}
