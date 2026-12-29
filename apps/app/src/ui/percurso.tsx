// Percurso da corrida: o traçado sozinho (sem rede) ou sobre o mapa do OpenStreetMap, quando a pessoa pede.
import { Image } from 'expo-image';
import type { Ponto } from '@gym/domain';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { cores, raio, tipo } from './tema';

const BLOCO = 256;
const ZOOM_MAX = 17;

/** Web Mercator em fração do mundo (0–1). */
const projetar = (p: Ponto) => {
  const s = Math.sin((Math.max(-85, Math.min(85, p.lat)) * Math.PI) / 180);
  return { x: p.lon / 360 + 0.5, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) };
};

export function Percurso({ percurso, altura, mapa, espessura = 4 }: { percurso: readonly (readonly Ponto[])[]; altura: number; mapa?: boolean; espessura?: number }) {
  const [largura, setLargura] = useState(0);
  const trechos = percurso.filter((t) => t.length > 1).map((t) => t.map(projetar));
  const todos = trechos.flat();
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Percurso da corrida"
      onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
      style={{ height: altura, borderRadius: raio.bloco, overflow: 'hidden', backgroundColor: cores.superficieElevada }}
    >
      {largura > 0 && todos.length ? <Desenho {...{ trechos, todos, largura, altura, mapa: !!mapa, espessura }} /> : null}
    </View>
  );
}

type XY = { x: number; y: number };

function Desenho({ trechos, todos, largura, altura, mapa, espessura }: { trechos: XY[][]; todos: XY[]; largura: number; altura: number; mapa: boolean; espessura: number }) {
  const margem = espessura * 4;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of todos) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  // Pixels por "mundo". No mapa, zoom inteiro (blocos nítidos); sem mapa, o que couber.
  const ideal = Math.min((largura - 2 * margem) / Math.max(maxX - minX, 1e-7), (altura - 2 * margem) / Math.max(maxY - minY, 1e-7));
  const zoom = Math.max(1, Math.min(ZOOM_MAX, Math.floor(Math.log2(ideal / BLOCO))));
  const escala = mapa ? BLOCO * 2 ** zoom : ideal;
  const origem = { x: ((minX + maxX) / 2) * escala - largura / 2, y: ((minY + maxY) / 2) * escala - altura / 2 };
  const tela = (p: XY) => ({ x: p.x * escala - origem.x, y: p.y * escala - origem.y });

  const blocos: Array<{ x: number; y: number }> = [];
  if (mapa)
    for (let x = Math.floor(origem.x / BLOCO); x * BLOCO < origem.x + largura; x++)
      for (let y = Math.floor(origem.y / BLOCO); y * BLOCO < origem.y + altura; y++) if (x >= 0 && y >= 0 && x < 2 ** zoom && y < 2 ** zoom) blocos.push({ x, y });

  const inicio = tela(trechos[0]![0]!), fim = tela(trechos.at(-1)!.at(-1)!);
  const linhas = trechos.map((t) => t.map(tela).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  return (
    <>
      {blocos.map((b) => (
        <Image
          key={`${zoom}/${b.x}/${b.y}`}
          // Política de uso do OpenStreetMap: identificar o app e mostrar a atribuição.
          source={{ uri: `https://tile.openstreetmap.org/${zoom}/${b.x}/${b.y}.png`, ...(Platform.OS === 'web' ? {} : { headers: { 'User-Agent': 'Forja/1.0' } }) }}
          style={{ position: 'absolute', left: b.x * BLOCO - origem.x, top: b.y * BLOCO - origem.y, width: BLOCO, height: BLOCO }}
          cachePolicy="disk"
        />
      ))}
      <Svg width={largura} height={altura} style={{ position: 'absolute' }}>
        {mapa ? linhas.map((l, i) => <Polyline key={`c${i}`} points={l} fill="none" stroke={cores.fundo} strokeWidth={espessura + 4} strokeLinejoin="round" strokeLinecap="round" />) : null}
        {linhas.map((l, i) => <Polyline key={i} points={l} fill="none" stroke={cores.acento} strokeWidth={espessura} strokeLinejoin="round" strokeLinecap="round" />)}
        <Circle cx={inicio.x} cy={inicio.y} r={espessura * 1.4} fill={cores.sucesso} stroke={cores.fundo} strokeWidth={2} />
        <Circle cx={fim.x} cy={fim.y} r={espessura * 1.4} fill={cores.texto} stroke={cores.fundo} strokeWidth={2} />
      </Svg>
      {mapa ? (
        <View style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: cores.fundo, paddingHorizontal: 8, paddingVertical: 2, borderTopLeftRadius: 8 }}>
          <Text style={[tipo.nota, { fontSize: 11 }]}>© colaboradores do OpenStreetMap</Text>
        </View>
      ) : null}
    </>
  );
}
