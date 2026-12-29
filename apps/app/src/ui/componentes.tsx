// Componentes primitivos do design system: só tokens do tema, nada de cor solta.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps, ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { alvoToque, cores, espaco, fonte, largura, margemTela, quebra, raio, tipo } from './tema';

export type NomeIcone = ComponentProps<typeof Ionicons>['name'];

/** Aviso que funciona também na web (no react-native-web, Alert.alert não faz nada). */
export function avisar(titulo: string, mensagem?: string) {
  if (Platform.OS === 'web') globalThis.alert?.(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
  else Alert.alert(titulo, mensagem);
}

/** Confirmação (destrutiva por padrão) que funciona também na web. */
export function confirmar(titulo: string, mensagem: string, acao = 'Confirmar'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(`${titulo}\n\n${mensagem}`) ?? false);
  return new Promise((resolve) =>
    Alert.alert(titulo, mensagem, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: acao, style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

export function vibrar(intensidade: 'leve' | 'sucesso' = 'leve') {
  if (Platform.OS === 'web') return;
  if (intensidade === 'sucesso') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

/** Largura da janela em classes: `media` = navegação no topo, `grande` = duas colunas. */
export function useTamanho() {
  const { width } = useWindowDimensions();
  return { media: width >= quebra.media, grande: width >= quebra.grande };
}

/** Tela com cabeçalho (sobrelinha, título, ação), rolagem e largura máxima. `painel` usa a largura toda das abas. */
export function Tela({ sobrelinha, titulo, subtitulo, acao, children, rolar = true, painel }: {
  sobrelinha?: string; titulo?: string; subtitulo?: string; acao?: ReactNode; children: ReactNode; rolar?: boolean; painel?: boolean;
}) {
  const { media } = useTamanho();
  const conteudo = (
    <>
      {titulo ? (
        <View style={estilos.cabecalho}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 200, gap: espaco.xs }}>
            {sobrelinha ? <Text style={tipo.sobrelinha}>{sobrelinha}</Text> : null}
            <Text role="heading" style={[tipo.tituloGrande, !media && { fontSize: 28 }]}>{titulo}</Text>
            {subtitulo ? <Text style={tipo.apoio}>{subtitulo}</Text> : null}
          </View>
          {acao}
        </View>
      ) : null}
      {children}
    </>
  );
  const caixa = [estilos.conteudo, { maxWidth: painel ? largura.painel : largura.leitura }, media && { paddingTop: espaco.xxl }];
  return (
    <View style={estilos.tela}>
      {rolar ? <ScrollView contentContainerStyle={caixa} keyboardShouldPersistTaps="handled">{conteudo}</ScrollView> : <View style={[caixa, { flex: 1 }]}>{conteudo}</View>}
    </View>
  );
}

/** Duas colunas em telas grandes (principal mais larga); uma embaixo da outra no celular. */
export function Colunas({ principal, lateral }: { principal: ReactNode; lateral: ReactNode }) {
  const { grande } = useTamanho();
  return (
    <View style={{ flexDirection: grande ? 'row' : 'column', gap: espaco.xl, alignItems: grande ? 'flex-start' : 'stretch' }}>
      <View style={[{ gap: espaco.xl }, grande && { flex: 1.7, minWidth: 0 }]}>{principal}</View>
      <View style={[{ gap: espaco.xl }, grande && { flex: 1, minWidth: 0 }]}>{lateral}</View>
    </View>
  );
}

/** Bloco de destaque do topo das abas: um número grande, um complemento e blocos menores. */
export function Destaque({ rotulo, valor, unidade, children, blocos }: {
  rotulo: string; valor: string; unidade?: string; children?: ReactNode; blocos?: Array<[titulo: string, valor: string]>;
}) {
  const { media, grande } = useTamanho();
  return (
    <View style={[estilos.destaque, media && { padding: 28 }, grande && { flexDirection: 'row', alignItems: 'center', gap: 40, padding: 36 }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <RadialGradient id="brilho" cx="100%" cy="0%" rx="60%" ry="120%" fx="100%" fy="0%">
            <Stop offset="0" stopColor={cores.acento} stopOpacity={0.2} />
            <Stop offset="0.7" stopColor={cores.acento} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#brilho)" />
      </Svg>
      <View style={grande ? { minWidth: 240 } : undefined}>
        <Text style={tipo.rotulo}>{rotulo}</Text>
        <Text style={[tipo.numeroGrande, media && { fontSize: 56 }]}>
          {valor}{unidade ? <Text style={{ fontSize: 24, color: cores.acento, letterSpacing: 0 }}> {unidade}</Text> : null}
        </Text>
      </View>
      <View style={[{ gap: espaco.l }, grande && { flex: 1 }]}>
        {children}
        {blocos?.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {blocos.map(([t, v]) => (
              <View key={t} style={estilos.bloco}>
                <Text style={tipo.nota}>{t}</Text>
                <Text style={[tipo.numero, { fontSize: 18 }]}>{v}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function Medidor({ fracao, rotulo, cor = cores.acento }: { fracao: number; rotulo: string; cor?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, fracao)) * 100);
  return (
    <View role="progressbar" accessibilityLabel={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={estilos.trilho}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: raio.pilula, backgroundColor: cor }} />
    </View>
  );
}

export function Cartao({ children, style, onPress, destaque }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; destaque?: boolean }) {
  const base = [estilos.cartao, destaque && { backgroundColor: cores.acentoSuave, borderColor: cores.acento }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

export function Secao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <View style={{ gap: espaco.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.m }}>
        <Text role="heading" aria-level={2} style={[tipo.subtitulo, { flexShrink: 1 }]}>{titulo}</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: cores.separador }} />
        {acao}
      </View>
      {children}
    </View>
  );
}

type VarianteBotao = 'primario' | 'secundario' | 'fantasma' | 'perigo';

export function Botao({ titulo, onPress, variante = 'primario', icone, desabilitado, compacto, style }: {
  titulo: string; onPress: () => void; variante?: VarianteBotao; icone?: NomeIcone; desabilitado?: boolean; compacto?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const fundo = { primario: cores.acento, secundario: cores.superficie, fantasma: 'transparent', perigo: 'transparent' }[variante];
  const cor = { primario: cores.textoSobreAcento, secundario: cores.texto, fantasma: cores.acento, perigo: cores.erro }[variante];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={desabilitado}
      onPress={() => {
        vibrar();
        onPress();
      }}
      style={({ pressed }) => [
        estilos.botao,
        variante === 'secundario' && { borderColor: cores.separador },
        compacto && { minHeight: 40, paddingHorizontal: espaco.l },
        { backgroundColor: pressed && variante === 'primario' ? cores.acentoPressionado : fundo, opacity: desabilitado ? 0.4 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {icone ? <Ionicons name={icone} size={compacto ? 16 : 18} color={cor} /> : null}
      <Text style={[tipo.destaque, { color: cor, fontSize: compacto ? 14 : 15 }]}>{titulo}</Text>
    </Pressable>
  );
}

export function BotaoIcone({ icone, onPress, cor = cores.textoSecundario, rotulo }: { icone: NomeIcone; onPress: () => void; cor?: string; rotulo: string }) {
  return (
    <Pressable accessibilityLabel={rotulo} hitSlop={8} onPress={() => { vibrar(); onPress(); }} style={({ pressed }) => [estilos.botaoIcone, pressed && { backgroundColor: cores.superficieElevada }]}>
      <Ionicons name={icone} size={20} color={cor} />
    </Pressable>
  );
}

export function Chip({ texto, ativo, onPress, cor }: { texto: string; ativo?: boolean; onPress?: () => void; cor?: string }) {
  const corTexto = ativo ? cores.acento : (cor ?? cores.textoSecundario);
  return (
    <Pressable onPress={onPress} disabled={!onPress} {...(onPress ? { role: 'button' as const, 'aria-pressed': !!ativo, hitSlop: 6 } : {})} style={[estilos.chip, ativo && { backgroundColor: cores.acentoSuave, borderColor: cores.acento }]}>
      <Text style={[tipo.nota, { color: corTexto, fontFamily: fonte.media }]}>{texto}</Text>
    </Pressable>
  );
}

export function Linha({ titulo, detalhe, direita, onPress, icone }: { titulo: string; detalhe?: string; direita?: ReactNode; onPress?: () => void; icone?: NomeIcone }) {
  const corpo = (
    <View style={estilos.linha}>
      {icone ? <Ionicons name={icone} size={20} color={cores.acento} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={tipo.corpo} numberOfLines={2}>{titulo}</Text>
        {detalhe ? <Text style={tipo.nota} numberOfLines={2}>{detalhe}</Text> : null}
      </View>
      {direita ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={cores.textoTerciario} /> : null)}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.6 }}>{corpo}</Pressable> : corpo;
}

export const Separador = () => <View style={{ height: 1, backgroundColor: cores.separador, }} />;

/** Número grande com − / + (carga, repetições, tempo): o protagonista da tela de execução. */
export function Ajustador({ rotulo, valor, onChange, passo, min = 0, max = 9999, formatar = String, sufixo }: {
  rotulo: string; valor: number; onChange: (v: number) => void; passo: number; min?: number; max?: number; formatar?: (v: number) => string; sufixo?: string;
}) {
  const ajustar = (d: number) => onChange(Math.min(max, Math.max(min, Math.round((valor + d) * 100) / 100)));
  return (
    <View style={estilos.ajustador}>
      <Text style={tipo.rotulo}>{rotulo}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.xs }}>
        <Pressable accessibilityLabel={`diminuir ${rotulo}`} onPress={() => { vibrar(); ajustar(-passo); }} style={estilos.passo}><Ionicons name="remove" size={22} color={cores.texto} /></Pressable>
        <View style={{ minWidth: 64, flexShrink: 1, alignItems: 'center' }}>
          <Text style={[tipo.numeroGrande, { fontSize: 38 }]} adjustsFontSizeToFit numberOfLines={1}>{formatar(valor)}</Text>
          {sufixo ? <Text style={tipo.nota}>{sufixo}</Text> : null}
        </View>
        <Pressable accessibilityLabel={`aumentar ${rotulo}`} onPress={() => { vibrar(); ajustar(passo); }} style={estilos.passo}><Ionicons name="add" size={22} color={cores.texto} /></Pressable>
      </View>
    </View>
  );
}

export function Campo(props: ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={cores.textoTerciario} {...props} style={[estilos.campo, props.style]} />;
}

export function Vazio({ icone, titulo, texto, children }: { icone: NomeIcone; titulo: string; texto: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: espaco.m, paddingVertical: espaco.xxl }}>
      <View style={estilos.vazioIcone}><Ionicons name={icone} size={28} color={cores.acento} /></View>
      <Text style={tipo.destaque}>{titulo}</Text>
      <Text style={[tipo.apoio, { textAlign: 'center', maxWidth: 300 }]}>{texto}</Text>
      {children}
    </View>
  );
}

export function Aviso({ texto, tom = 'erro' }: { texto: string; tom?: 'erro' | 'alerta' | 'sucesso' }) {
  const cor = { erro: cores.erro, alerta: cores.alerta, sucesso: cores.sucesso }[tom];
  return (
    <View style={[estilos.aviso, { borderColor: cor }]}>
      <Ionicons name={tom === 'sucesso' ? 'checkmark-circle' : 'alert-circle'} size={18} color={cor} />
      <Text style={[tipo.apoio, { color: cores.texto, flex: 1 }]}>{texto}</Text>
    </View>
  );
}

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { width: '100%', alignSelf: 'center', padding: margemTela, gap: espaco.xl, paddingBottom: 64 },
  cabecalho: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: espaco.m },
  destaque: { borderRadius: raio.destaque, padding: margemTela, gap: espaco.xl, backgroundColor: cores.superficieElevada, overflow: 'hidden' },
  bloco: { flexGrow: 1, flexBasis: 96, minWidth: 0, paddingHorizontal: espaco.l, paddingVertical: espaco.m, borderRadius: raio.bloco, backgroundColor: 'rgba(255,255,255,0.06)' },
  trilho: { height: 10, borderRadius: raio.pilula, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  cartao: { backgroundColor: cores.superficie, borderRadius: raio.cartao, padding: margemTela, gap: espaco.m, borderWidth: 1, borderColor: cores.separador },
  botao: { minHeight: alvoToque + 4, borderRadius: raio.botao, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: margemTela, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaco.s },
  botaoIcone: { width: alvoToque, height: alvoToque, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: raio.pilula, borderWidth: 1, borderColor: cores.separador },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.m, minHeight: alvoToque, paddingVertical: espaco.m },
  ajustador: { alignItems: 'center', gap: espaco.xs, flex: 1 },
  passo: { width: 40, height: 40, borderRadius: raio.pilula, backgroundColor: cores.superficieElevada, alignItems: 'center', justifyContent: 'center' },
  campo: { minHeight: alvoToque + 4, borderRadius: raio.botao, borderWidth: 1, borderColor: cores.separador, backgroundColor: cores.superficieElevada, color: cores.texto, paddingHorizontal: espaco.l, fontSize: 16, fontFamily: fonte.normal },
  vazioIcone: { width: 56, height: 56, borderRadius: raio.pilula, backgroundColor: cores.acentoSuave, alignItems: 'center', justifyContent: 'center' },
  aviso: { flexDirection: 'row', gap: espaco.s, alignItems: 'center', padding: espaco.l, borderRadius: raio.bloco, borderWidth: 1, backgroundColor: cores.superficie },
});
