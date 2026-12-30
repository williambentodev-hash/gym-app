import { describe, expect, it } from 'vitest';
import { ALIMENTOS, alimentoPorId, alimentosRecentes, buscarAlimentos, criarEvento, definirMetaNutricao, diasDeNutricao, estadoInicialDominio, excluirRefeicao, por100gDe, porcao, reduzirDominio, salvarRefeicao, tipoPeloHorario, totalDoDia, type EstadoDominio, type Refeicao } from './index';

const agora = new Date(2026, 11, 30, 13);
const arroz = ALIMENTOS.find((a) => a.nome === 'Arroz, tipo 1, cozido')!;
const refeicao = (id: string, em: Date, gramas = 150): Refeicao => ({ refeicaoId: id, em: em.toISOString(), tipo: 'almoco', itens: [porcao(arroz.nome, arroz.por100g, gramas, { alimentoId: arroz.id })] });
function aplicar(e: EstadoDominio, d: ReturnType<typeof salvarRefeicao>): EstadoDominio {
  if (!d.ok) throw new Error(d.erro);
  return d.eventos.reduce((s, ev) => reduzirDominio(s, { ...criarEvento(ev.type, ev.payload), ocorridoEm: agora.toISOString() }), e);
}

describe('tabela nutricional', () => {
  it('ids únicos e calorias coerentes com os nutrientes (4/4/9), menos bebida alcoólica', () => {
    expect(new Set(ALIMENTOS.map((a) => a.id)).size).toBe(ALIMENTOS.length);
    const fora = ALIMENTOS.filter(({ por100g: p }) => Math.abs(4 * p.proteinaG + 4 * p.carboidratoG + 9 * p.gorduraG - p.kcal) > Math.max(35, p.kcal * 0.25));
    expect(fora.map((a) => a.nome)).toEqual(['Cana, aguardente']);
  });
  it('busca sem acento, por partes do nome, com o preparo pronto antes do cru', () => {
    expect(buscarAlimentos('feijao carioca')[0]!.nome).toBe('Feijão, carioca, cozido');
    expect(buscarAlimentos('peito frango grelhado').map((a) => a.nome)).toContain('Frango, peito, sem pele, grelhado');
    expect(buscarAlimentos('pão de queijo').length).toBeGreaterThan(0);
    expect(buscarAlimentos('xyzk')).toEqual([]);
    expect(buscarAlimentos(' ')).toEqual([]);
  });
  it('porção e mudança de peso', () => {
    const p = porcao('Arroz', arroz.por100g, 150, { alimentoId: arroz.id, estimado: true });
    expect(p.kcal).toBe(Math.round(arroz.por100g.kcal * 1.5));
    expect(por100gDe(p)).toEqual(arroz.por100g);
    expect(por100gDe({ nome: 'Barra', gramas: 50, kcal: 200, proteinaG: 10, carboidratoG: 20, gorduraG: 8 })).toEqual({ kcal: 400, proteinaG: 20, carboidratoG: 40, gorduraG: 16 });
    expect(alimentoPorId('nada')).toBeUndefined();
  });
});

describe('refeições', () => {
  it('registra, edita, soma por dia e exclui', () => {
    let e = aplicar(estadoInicialDominio, salvarRefeicao(estadoInicialDominio.nutricao, refeicao('a', agora), agora));
    e = aplicar(e, salvarRefeicao(e.nutricao, refeicao('b', new Date(2026, 11, 29, 23, 50)), agora));
    expect(totalDoDia(e.nutricao, agora).kcal).toBe(Math.round(arroz.por100g.kcal * 1.5));
    e = aplicar(e, salvarRefeicao(e.nutricao, refeicao('a', agora, 300), agora));
    expect(Object.keys(e.nutricao.refeicoes)).toHaveLength(2);
    expect(diasDeNutricao(e.nutricao, agora, 3).map((d) => d.refeicoes)).toEqual([0, 1, 1]);
    expect(alimentosRecentes(e.nutricao, 10)).toHaveLength(1);
    expect(alimentosRecentes(e.nutricao, 10)[0]!.gramas).toBe(300);
    e = aplicar(e, excluirRefeicao(e.nutricao, 'a'));
    expect(totalDoDia(e.nutricao, agora).kcal).toBe(0);
  });
  it('recusa vazia, sem peso e no futuro; meta fora do limite', () => {
    const n = estadoInicialDominio.nutricao;
    const r = refeicao('a', agora);
    expect(salvarRefeicao(n, { ...r, itens: [] }, agora).ok).toBe(false);
    expect(salvarRefeicao(n, { ...r, itens: [{ ...r.itens[0]!, gramas: 0 }] }, agora).ok).toBe(false);
    expect(salvarRefeicao(n, refeicao('a', new Date(2026, 11, 31)), agora).ok).toBe(false);
    expect(excluirRefeicao(n, 'x').ok).toBe(false);
    expect(definirMetaNutricao({ kcalPorDia: 2200, proteinaPorDiaG: 140 }).ok).toBe(true);
    expect(definirMetaNutricao({ kcalPorDia: -1, proteinaPorDiaG: 0 }).ok).toBe(false);
  });
  it('sugere o tipo pela hora', () => {
    expect([7, 12, 16, 20, 2].map((h) => tipoPeloHorario(new Date(2026, 0, 1, h)))).toEqual(['cafe', 'almoco', 'lanche', 'jantar', 'lanche']);
  });
});
