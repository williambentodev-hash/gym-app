import { describe, expect, it } from 'vitest';
import {
  codificarTrecho, compactarPercurso, corridasRecentes, decodificarPercurso, decodificarTrecho, definirMetaCorrida, distanciaEntre,
  editarCorrida, estadoInicialDominio, excluirCorrida, ganhoElevacao, iniciarRastreio, inicioDaSemana, MAX_CARACTERES_PERCURSO,
  melhorTempo, parciaisPorKm, pausarRastreio, recordesDeCorrida, reduzirDominio, registrarCorrida, registrarLeitura, retomarRastreio,
  ritmoAtual, semanasDeCorrida, tempoAtivoSeg, type Corrida, type Decisao, type EstadoDominio, type Ponto,
} from './index';

const agora = new Date('2026-12-20T12:00:00Z');
const gravar = (e: EstadoDominio, d: Decisao<{ type: string; payload: unknown }>): EstadoDominio => {
  if (!d.ok) throw new Error(`recusado: ${d.erro}`);
  return d.eventos.reduce((s, ev) => reduzirDominio(s, { ...ev, schemaVersion: 1, ocorridoEm: agora.toISOString() }), e);
};
const corrida = (p: Partial<Corrida> = {}): Corrida => ({ corridaId: 'c1', origem: 'manual', inicioEm: '2026-12-19T10:00:00.000Z', distanciaM: 5000, duracaoSeg: 1500, titulo: 'Corrida', ...p });

const GRAU_POR_M = 1 / 111_194.93; // latitude, no mesmo raio usado pelo domínio
/** Linha reta para o norte: um ponto a cada `passoM`, com a velocidade dada por trecho. */
function reta(metros: number, passoM: number, velocidade: (d: number) => number): Ponto[] {
  const out: Ponto[] = [{ lat: -23.55, lon: -46.63, t: 0 }];
  let t = 0;
  for (let d = passoM; d <= metros + 1e-6; d += passoM) {
    t += passoM / velocidade(d - passoM / 2);
    out.push({ lat: -23.55 + d * GRAU_POR_M, lon: -46.63, t });
  }
  return out;
}

describe('trajeto', () => {
  it('distância: 0,01° de latitude ≈ 1112 m', () => {
    expect(distanciaEntre({ lat: 0, lon: 0 }, { lat: 0.01, lon: 0 })).toBeCloseTo(1111.95, 0);
  });

  it('codificar/decodificar preserva posição (~1 m), tempo e altitude, inclusive negativa ou ausente', () => {
    const pontos: Ponto[] = [{ lat: -23.55052, lon: -46.63331, t: 0, alt: 760 }, { lat: -23.5504, lon: -46.6331, t: 7, alt: -3 }, { lat: 10.1, lon: 179.9, t: 90 }];
    expect(decodificarTrecho(codificarTrecho(pontos))).toEqual(pontos);
  });

  it('texto corrompido não quebra nem entra em laço', () => {
    for (const s of ['', '~', '~~~~', 'á', codificarTrecho(reta(100, 10, () => 3)).slice(0, -3)]) expect(Array.isArray(decodificarTrecho(s))).toBe(true);
  });

  it('percurso longo é compactado até caber num evento, mantendo início e fim', () => {
    const longa = reta(42_000, 5, () => 3);
    const c = compactarPercurso([longa]);
    expect(JSON.stringify(c).length).toBeLessThan(16_000);
    expect(c.join('').length).toBeLessThanOrEqual(MAX_CARACTERES_PERCURSO);
    const volta = decodificarPercurso(c)[0]!;
    expect(volta.at(-1)!.lat).toBeCloseTo(longa.at(-1)!.lat, 4);
    expect(volta.at(-1)!.t).toBe(Math.round(longa.at(-1)!.t));
  });

  it('parciais: ritmo por km e último km incompleto; a soma é o tempo total', () => {
    const p = reta(2500, 10, (d) => (d < 1000 ? 4 : 2));
    const total = p.at(-1)!.t;
    const parciais = parciaisPorKm([p], 2500, total);
    expect(parciais.map((x) => Math.round(x.duracaoSeg))).toEqual([250, 500, 250]);
    expect(parciais.at(-1)!.distanciaM).toBe(500);
    expect(parciais.reduce((s, x) => s + x.duracaoSeg, 0)).toBeCloseTo(total, 6);
  });

  it('melhor tempo acha o trecho rápido no meio, e não só desde o início', () => {
    const p = reta(4000, 10, (d) => (d >= 1500 && d < 2500 ? 5 : 2.5));
    expect(melhorTempo([p], 4000, p.at(-1)!.t, 1000)).toBeCloseTo(200, 0);
    expect(melhorTempo([p], 4000, p.at(-1)!.t, 5000)).toBeUndefined();
  });

  it('elevação ignora a oscilação do sensor e soma as subidas', () => {
    const alt = (xs: number[]) => [xs.map((a, i) => ({ lat: 0, lon: i / 1000, t: i, alt: a }))];
    expect(ganhoElevacao(alt([100, 102, 99, 101, 100]))).toBe(0);
    expect(ganhoElevacao(alt([100, 105, 110, 102, 108]))).toBe(16);
    expect(ganhoElevacao([[{ lat: 0, lon: 0, t: 0 }]])).toBeUndefined();
  });
});

describe('rastreio', () => {
  const t0 = Date.parse('2026-12-20T10:00:00Z');
  const em = (m: number) => ({ lat: -23.55 + m * GRAU_POR_M, lon: -46.63, precisaoM: 5 });

  it('soma a distância, ignora sinal ruim, tremor parado e saltos', () => {
    let r = iniciarRastreio('c', t0);
    for (let s = 0; s <= 100; s++) r = registrarLeitura(r, em(s * 3), t0 + s * 1000);
    expect(r.distanciaM).toBeGreaterThan(290);
    expect(r.distanciaM).toBeLessThanOrEqual(300.5);
    const parado = r;
    expect(registrarLeitura(parado, { ...em(302), precisaoM: 5 }, t0 + 101_000)).toBe(parado);
    expect(registrarLeitura(parado, { ...em(320), precisaoM: 80 }, t0 + 105_000)).toBe(parado);
    expect(registrarLeitura(parado, em(900), t0 + 102_000)).toBe(parado);
    expect(ritmoAtual(r, t0 + 100_000)).toBeCloseTo(333, -1);
  });

  it('lote atrasado (tela apagada): vale a hora da leitura, e leitura velha ou fora de ordem é ignorada', () => {
    let r = iniciarRastreio('c', t0);
    expect(registrarLeitura(r, em(-800), t0 - 60_000)).toBe(r); // última posição conhecida, de antes da corrida
    for (let s = 0; s <= 300; s += 5) r = registrarLeitura(r, em(s * 3), t0 + s * 1000); // chega tudo de uma vez
    expect(r.distanciaM).toBeCloseTo(900, 0);
    expect(r.trechos[0]!.at(-1)!.t).toBe(300);
    expect(registrarLeitura(r, em(895), t0 + 298_000)).toBe(r);
  });

  it('pausa: o tempo para e o deslocamento durante a pausa não conta', () => {
    let r = iniciarRastreio('c', t0);
    r = registrarLeitura(r, em(0), t0);
    r = registrarLeitura(r, em(30), t0 + 10_000);
    r = pausarRastreio(r, t0 + 10_000);
    expect(registrarLeitura(r, em(60), t0 + 20_000)).toBe(r);
    expect(tempoAtivoSeg(r, t0 + 60_000)).toBe(10);
    r = retomarRastreio(r, t0 + 60_000);
    r = registrarLeitura(r, em(500), t0 + 61_000);
    r = registrarLeitura(r, em(530), t0 + 71_000);
    expect(r.distanciaM).toBeCloseTo(60, 0);
    expect(r.trechos).toHaveLength(2);
    expect(tempoAtivoSeg(r, t0 + 71_000)).toBe(21);
  });
});

describe('corrida: comandos e projeções', () => {
  it('registra, edita só as anotações, define meta e exclui', () => {
    let e = estadoInicialDominio;
    e = gravar(e, registrarCorrida(e.corrida, corrida({ esforco: 5 }), agora));
    expect(registrarCorrida(e.corrida, corrida(), agora)).toMatchObject({ ok: false });
    e = gravar(e, editarCorrida(e.corrida, { corridaId: 'c1', titulo: 'Longão' }));
    expect(e.corrida.corridas['c1']).toMatchObject({ titulo: 'Longão', distanciaM: 5000 });
    expect(e.corrida.corridas['c1']!.esforco).toBeUndefined(); // valor inteiro (P4)
    e = gravar(e, definirMetaCorrida(20));
    expect(e.corrida.metaKmPorSemana).toBe(20);
    e = gravar(e, excluirCorrida(e.corrida, 'c1'));
    expect(corridasRecentes(e.corrida)).toEqual([]);
    expect(excluirCorrida(e.corrida, 'c1')).toMatchObject({ ok: false });
  });

  it.each([
    ['distância zero', { distanciaM: 0 }], ['tempo zero', { duracaoSeg: 0 }], ['ritmo impossível', { duracaoSeg: 60 }],
    ['data futura', { inicioEm: '2026-12-21T10:00:00.000Z' }], ['sem nome', { titulo: '  ' }],
  ])('recusa %s', (_n, p) => expect(registrarCorrida(estadoInicialDominio.corrida, corrida(p), agora)).toMatchObject({ ok: false }));

  it('semana começa na segunda, no horário local: domingo à noite ainda é da semana que termina', () => {
    expect(inicioDaSemana(new Date(2026, 11, 20, 23, 30))).toEqual(new Date(2026, 11, 14));
    expect(inicioDaSemana(new Date(2026, 11, 21, 0, 0))).toEqual(new Date(2026, 11, 21));
    let e = estadoInicialDominio;
    const quando = new Date(2026, 11, 20, 8);
    e = gravar(e, registrarCorrida(e.corrida, corrida({ inicioEm: new Date(2026, 11, 13, 21, 30).toISOString() }), quando));
    e = gravar(e, registrarCorrida(e.corrida, corrida({ corridaId: 'c2', inicioEm: new Date(2026, 11, 14, 6).toISOString() }), quando));
    expect(semanasDeCorrida(e.corrida, quando, 3).map((s) => s.corridas)).toEqual([0, 1, 1]);
  });

  it('recordes: manual só vale na própria distância; GPS vale para qualquer trecho', () => {
    let e = estadoInicialDominio;
    e = gravar(e, registrarCorrida(e.corrida, corrida(), agora));
    expect(recordesDeCorrida(e.corrida).tempos.map((t) => t.nome)).toEqual(['5 km']);
    const p = reta(6000, 10, () => 4);
    e = gravar(e, registrarCorrida(e.corrida, corrida({ corridaId: 'c2', origem: 'gps', distanciaM: 6000, duracaoSeg: 1500, percurso: compactarPercurso([p]) }), agora));
    const r = recordesDeCorrida(e.corrida);
    expect(r.maisLonga?.corridaId).toBe('c2');
    expect(r.tempos.map((t) => [t.nome, Math.round(t.duracaoSeg / 5) * 5, t.corridaId])).toEqual([['1 km', 250, 'c2'], ['5 km', 1250, 'c2']]);
  });
});
