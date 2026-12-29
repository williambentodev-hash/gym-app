// Geometria e tempo de um percurso: funções puras, sem GPS nem mapa.
// O tempo `t` de cada ponto é o tempo ATIVO (pausas não contam), em segundos desde o início da corrida.

export type Ponto = { lat: number; lon: number; t: number; alt?: number | undefined };
/** Um trecho por período sem pausa: o deslocamento feito durante uma pausa não entra na distância. */
export type Percurso = readonly (readonly Ponto[])[];

const RAIO_TERRA_M = 6_371_000;
const rad = (g: number) => (g * Math.PI) / 180;

export function distanciaEntre(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * RAIO_TERRA_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

// --- Codificação compacta: inteiros em delta + zigzag + base 32 (o mesmo princípio do "encoded polyline"),
// com quatro valores por ponto: latitude e longitude (1e-5 grau, ~1 m), tempo (s) e altitude (m; 0 = sem altitude).

const SEM_ALTITUDE = 0;
const DESLOCAMENTO_ALTITUDE = 1000; // garante valor > 0 mesmo abaixo do nível do mar

function escreverInteiro(n: number): string {
  let v = n < 0 ? -n * 2 - 1 : n * 2;
  let s = '';
  while (v >= 32) {
    s += String.fromCharCode((32 | (v % 32)) + 63);
    v = Math.floor(v / 32);
  }
  return s + String.fromCharCode(v + 63);
}

export function codificarTrecho(pontos: readonly Ponto[]): string {
  let s = '';
  let ant = [0, 0, 0, 0];
  for (const p of pontos) {
    const atual = [
      Math.round(p.lat * 1e5), Math.round(p.lon * 1e5), Math.round(p.t),
      p.alt === undefined ? SEM_ALTITUDE : Math.max(1, Math.round(p.alt) + DESLOCAMENTO_ALTITUDE),
    ];
    s += atual.map((v, i) => escreverInteiro(v - ant[i]!)).join('');
    ant = atual;
  }
  return s;
}

/** Total: texto corrompido devolve os pontos válidos lidos até o erro. */
export function decodificarTrecho(texto: string): Ponto[] {
  const pontos: Ponto[] = [];
  const acc = [0, 0, 0, 0];
  let i = 0;
  while (i < texto.length) {
    for (let k = 0; k < 4; k++) {
      let v = 0, peso = 1, b: number;
      do {
        if (i >= texto.length) return pontos;
        b = texto.charCodeAt(i++) - 63;
        if (b < 0 || b > 63) return pontos;
        v += (b % 32) * peso;
        peso *= 32;
      } while (b >= 32);
      acc[k]! += v % 2 ? -(v + 1) / 2 : v / 2;
    }
    const [lat, lon, t, alt] = acc as [number, number, number, number];
    if (Math.abs(lat) > 90e5 || Math.abs(lon) > 180e5) return pontos;
    pontos.push({ lat: lat / 1e5, lon: lon / 1e5, t, ...(alt > 0 ? { alt: alt - DESLOCAMENTO_ALTITUDE } : {}) });
  }
  return pontos;
}

export const decodificarPercurso = (trechos: readonly string[]): Ponto[][] => trechos.map(decodificarTrecho);

/** Cabe com folga no limite de 16 KB por evento do servidor (ADR-0014). */
export const MAX_CARACTERES_PERCURSO = 12_000;
export const MAX_TRECHOS = 100;

/** Reduz a quantidade de pontos (mantendo as pontas de cada trecho) até o percurso caber num evento. */
export function compactarPercurso(percurso: Percurso): string[] {
  const trechos = percurso.filter((t) => t.length > 1).slice(0, MAX_TRECHOS);
  for (let passo = 1; ; passo++) {
    const textos = trechos.map((t) => codificarTrecho(passo === 1 ? t : t.filter((_, i) => i % passo === 0 || i === t.length - 1)));
    if (textos.reduce((n, s) => n + s.length, 0) <= MAX_CARACTERES_PERCURSO) return textos;
  }
}

type Marco = { d: number; t: number };

/** Distância acumulada × tempo ativo, ajustada para terminar na distância e no tempo registrados. */
function marcos(percurso: Percurso, distanciaM: number, duracaoSeg: number): Marco[] {
  const out: Marco[] = [];
  let d = 0;
  for (const trecho of percurso)
    trecho.forEach((p, i) => {
      if (i > 0) d += distanciaEntre(trecho[i - 1]!, p);
      out.push({ d, t: p.t });
    });
  if (d <= 0) return [];
  const escala = distanciaM / d; // compactar corta curvas: a distância medida ao vivo é a que vale
  const lista = out.map((m) => ({ d: m.d * escala, t: Math.min(m.t, duracaoSeg) }));
  return [{ d: 0, t: 0 }, ...lista, { d: distanciaM, t: duracaoSeg }];
}

/** Percorre os marcos uma vez, interpolando o tempo em distâncias CRESCENTES. */
function leitorDeTempo(ms: readonly Marco[]) {
  let i = 1;
  return (d: number): number => {
    while (i < ms.length - 1 && ms[i]!.d < d) i++;
    const a = ms[i - 1]!, b = ms[i]!;
    return b.d <= a.d ? b.t : a.t + ((b.t - a.t) * Math.min(1, Math.max(0, (d - a.d) / (b.d - a.d))));
  };
}

export type Parcial = { km: number; distanciaM: number; duracaoSeg: number };

/** Tempo de cada quilômetro; o último pode ser incompleto (ignorado se tiver menos de 50 m). */
export function parciaisPorKm(percurso: Percurso, distanciaM: number, duracaoSeg: number): Parcial[] {
  const ms = marcos(percurso, distanciaM, duracaoSeg);
  if (ms.length === 0) return [];
  const tempoEm = leitorDeTempo(ms);
  const out: Parcial[] = [];
  let anterior = 0;
  for (let km = 1; (km - 1) * 1000 < distanciaM; km++) {
    const fim = Math.min(km * 1000, distanciaM);
    const tamanho = fim - (km - 1) * 1000;
    if (tamanho < 50) break;
    const t = fim === distanciaM ? duracaoSeg : tempoEm(fim);
    out.push({ km, distanciaM: tamanho, duracaoSeg: t - anterior });
    anterior = t;
  }
  return out;
}

/** Menor tempo para cobrir `alvoM` em qualquer ponto da corrida (janela deslizante). */
export function melhorTempo(percurso: Percurso, distanciaM: number, duracaoSeg: number, alvoM: number): number | undefined {
  if (distanciaM < alvoM) return undefined;
  const ms = marcos(percurso, distanciaM, duracaoSeg);
  if (ms.length === 0) return undefined;
  const tempoEm = leitorDeTempo(ms);
  let melhor = Infinity;
  for (const m of ms) if (m.d >= alvoM) melhor = Math.min(melhor, m.t - tempoEm(m.d - alvoM));
  return Number.isFinite(melhor) ? melhor : undefined;
}

/** Subida acumulada. A altitude do celular oscila alguns metros parada: só conta variação acima de 4 m. */
export function ganhoElevacao(percurso: Percurso): number | undefined {
  const RUIDO_M = 4;
  let ganho = 0, leituras = 0;
  for (const trecho of percurso) {
    let base: number | undefined;
    for (const { alt } of trecho) {
      if (alt === undefined) continue;
      leituras++;
      if (base === undefined) base = alt;
      else if (Math.abs(alt - base) >= RUIDO_M) {
        if (alt > base) ganho += alt - base;
        base = alt;
      }
    }
  }
  return leituras > 1 ? Math.round(ganho) : undefined;
}
