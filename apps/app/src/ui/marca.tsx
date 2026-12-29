// Símbolo da marca (ADR-0017): mesmo desenho de assets/marca/forja-simbolo.svg, simplificado para a interface.
import { Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Polyline, Rect } from 'react-native-svg';
import { cores, fonte } from './tema';

export function Simbolo({ tamanho = 30 }: { tamanho?: number }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 1000 1000">
      <Defs><ClipPath id="base-kettlebell"><Rect width="1000" height="880" /></ClipPath></Defs>
      <Rect width="1000" height="1000" rx="270" fill={cores.superficieElevada} />
      <G transform="translate(150 130) scale(0.7)">
        <Path d="M300 470 V330 Q300 190 440 190 H560 Q700 190 700 330 V470" fill="none" stroke={cores.acento} strokeWidth="88" />
        <Circle cx="500" cy="600" r="300" fill={cores.acento} clipPath="url(#base-kettlebell)" />
        <Polyline points="396,668 500,568 604,668" fill="none" stroke={cores.superficieElevada} strokeWidth="66" strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

export function Logotipo() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Simbolo />
      <Text style={{ fontFamily: fonte.extra, fontSize: 20, letterSpacing: -0.5, color: cores.texto }}>forja<Text style={{ color: cores.acento }}>.</Text></Text>
    </View>
  );
}
