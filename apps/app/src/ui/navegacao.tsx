// Navegação das abas, no padrão do Rumo e do Prumo: marca + pílulas no topo em telas médias e grandes,
// barra inferior ao alcance do polegar no celular.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTamanho, type NomeIcone } from './componentes';
import { Logotipo } from './marca';
import { cores, espaco, fonte, largura, margemTela, raio, tipo } from './tema';

const ABAS = [
  { href: '/', titulo: 'Hoje', icone: 'flash' },
  { href: '/fichas', titulo: 'Fichas', icone: 'barbell' },
  { href: '/corrida', titulo: 'Corrida', icone: 'walk' },
  { href: '/progresso', titulo: 'Progresso', icone: 'trending-up' },
  { href: '/conta', titulo: 'Conta', icone: 'person' },
] as const satisfies ReadonlyArray<{ href: string; titulo: string; icone: NomeIcone }>;

export function Topo() {
  const { media } = useTamanho();
  const { top } = useSafeAreaInsets();
  const atual = usePathname();
  return (
    <View role="banner" style={[estilos.topo, { paddingTop: top }]}>
      <View style={estilos.topoConteudo}>
        <Link href="/" asChild><Pressable accessibilityLabel="Forja: início"><Logotipo /></Pressable></Link>
        {media ? (
          <View role="tablist" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: espaco.xs }}>
            {ABAS.map((a) => {
              const ativa = atual === a.href;
              if (a.href === '/conta')
                return (
                  <Link key={a.href} href={a.href} asChild>
                    <Pressable role="tab" aria-selected={ativa} accessibilityLabel="Conta" style={StyleSheet.flatten([estilos.avatar, ativa && estilos.pilulaAtiva])}>
                      <Ionicons name={ativa ? 'person' : 'person-outline'} size={17} color={ativa ? cores.texto : cores.textoSecundario} />
                    </Pressable>
                  </Link>
                );
              return (
                <Link key={a.href} href={a.href} asChild>
                  <Pressable role="tab" aria-selected={ativa} style={StyleSheet.flatten([estilos.pilula, ativa && estilos.pilulaAtiva])}>
                    <Text style={[tipo.rotulo, { fontSize: 14 }, ativa && { color: cores.texto }]}>{a.titulo}</Text>
                  </Pressable>
                </Link>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function BarraInferior() {
  const { media } = useTamanho();
  const { bottom } = useSafeAreaInsets();
  const atual = usePathname();
  if (media) return null;
  return (
    <View role="tablist" style={[estilos.barra, { paddingBottom: bottom }]}>
      {ABAS.map((a) => {
        const ativa = atual === a.href;
        return (
          <Link key={a.href} href={a.href} asChild>
            <Pressable role="tab" aria-selected={ativa} style={estilos.aba}>
              {/* `key`: no Android, o fundo aplicado depois de montado perde o canto arredondado. */}
              <View key={String(ativa)} style={[estilos.abaIcone, ativa && { backgroundColor: cores.acentoSuave }]}>
                <Ionicons name={ativa ? a.icone : (`${a.icone}-outline` as NomeIcone)} size={20} color={ativa ? cores.acento : cores.textoSecundario} />
              </View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ alignSelf: 'stretch', textAlign: 'center', fontFamily: fonte.media, fontSize: 11, lineHeight: 16, color: ativa ? cores.texto : cores.textoSecundario }}>{a.titulo}</Text>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  topo: { backgroundColor: cores.fundo, borderBottomWidth: 1, borderColor: cores.separador },
  topoConteudo: { width: '100%', maxWidth: largura.painel, alignSelf: 'center', minHeight: 60, paddingHorizontal: margemTela, flexDirection: 'row', alignItems: 'center', gap: espaco.xl },
  pilula: { minHeight: 40, paddingHorizontal: espaco.l, borderRadius: raio.pilula, justifyContent: 'center' },
  pilulaAtiva: { backgroundColor: cores.separador, borderColor: cores.separador },
  avatar: { width: 40, height: 40, marginLeft: 'auto', borderRadius: raio.pilula, borderWidth: 1, borderColor: cores.separador, backgroundColor: cores.superficie, alignItems: 'center', justifyContent: 'center' },
  barra: { flexDirection: 'row', justifyContent: 'center', backgroundColor: cores.superficie, borderTopWidth: 1, borderColor: cores.separador },
  aba: { flex: 1, maxWidth: 112, alignItems: 'center', gap: espaco.xs, paddingTop: 10, paddingBottom: espaco.s },
  abaIcone: { width: 48, height: 28, borderRadius: raio.pilula, alignItems: 'center', justifyContent: 'center' },
});
