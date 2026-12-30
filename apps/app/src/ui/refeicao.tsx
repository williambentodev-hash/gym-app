// Partes da tela de refeição: item com peso, busca na tabela, alimento próprio e estimativa pela IA.
import { buscarAlimentos, por100gDe, type ItemRefeicao, type Nutrientes } from '@gym/domain';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { useApp } from '../aplicacao/contexto';
import { kcal, lerNumero, obterFoto, pedirEstimativa, type Foto } from '../aplicacao/refeicao';
import { Aviso, Botao, BotaoIcone, Campo, Cartao, Chip, Linha, Separador, useTamanho } from './componentes';
import { cores, espaco, raio, tipo } from './tema';

export type Entrada = {
  chave: string; nome: string; por100g: Nutrientes; alimentoId?: string; gramas: string;
  /** Peso dado pela IA e ainda não corrigido. */
  estimado?: boolean; faixa?: readonly [number, number];
  original?: ItemRefeicao;
};
export type NovaEntrada = Omit<Entrada, 'chave'>;

export function ItemEditavel({ entrada, item, tabela, trocando, onGramas, onTrocar, onRemover }: {
  entrada: Entrada; item: ItemRefeicao | null; tabela?: string; trocando: boolean; onGramas: (g: string) => void; onTrocar: () => void; onRemover: () => void;
}) {
  const detalhe = [
    `${kcal(entrada.por100g.kcal)} em 100 g`,
    tabela && tabela !== entrada.nome ? `tabela: ${tabela}` : '',
    !entrada.alimentoId && entrada.estimado ? 'calorias também estimadas' : '',
    entrada.faixa ? `peso provável entre ${entrada.faixa[0]} e ${entrada.faixa[1]} g` : entrada.estimado ? 'peso estimado' : '',
  ].filter(Boolean).join(' · ');
  return (
    <View style={{ gap: espaco.s }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.s }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={tipo.corpo}>{entrada.nome}</Text>
          <Text style={tipo.nota}>{detalhe}</Text>
        </View>
        <BotaoIcone icone="close" rotulo={`Remover ${entrada.nome}`} onPress={onRemover} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.s }}>
        <Campo accessibilityLabel={`Gramas de ${entrada.nome}`} value={entrada.gramas} onChangeText={onGramas} inputMode="decimal" placeholder="0" selectTextOnFocus style={{ width: 84, textAlign: 'right' }} />
        <Text style={tipo.apoio}>g</Text>
        <Chip texto="Trocar" ativo={trocando} onPress={onTrocar} />
        <Text style={[tipo.numero, { flex: 1, textAlign: 'right' }]}>{item ? `${entrada.estimado ? '≈ ' : ''}${kcal(item.kcal)}` : '–'}</Text>
      </View>
    </View>
  );
}

export function BuscaAlimento({ recentes, trocando, onCancelarTroca, onEscolher }: {
  recentes: ItemRefeicao[]; trocando?: string; onCancelarTroca: () => void; onEscolher: (n: NovaEntrada) => void;
}) {
  const [texto, setTexto] = useState('');
  const [proprio, setProprio] = useState(false);
  const achados = useMemo(() => buscarAlimentos(texto, 12), [texto]);
  const buscou = texto.trim().length > 1;
  const escolher = (n: NovaEntrada) => { setTexto(''); setProprio(false); onEscolher(n); };

  return (
    <Cartao>
      <Text style={tipo.subtitulo}>{trocando ? `Trocar "${trocando}" por` : 'Buscar alimento'}</Text>
      {trocando ? null : <Text style={tipo.apoio}>Para o que você pesou: escolha o alimento e informe os gramas.</Text>}
      <Campo accessibilityLabel="Buscar alimento" value={texto} onChangeText={setTexto} placeholder="Ex.: arroz cozido, frango grelhado" autoCorrect={false} />
      {buscou ? (
        <View>
          {achados.map((a, i) => (
            <View key={a.id}>
              {i ? <Separador /> : null}
              <Linha titulo={a.nome} detalhe={`${kcal(a.por100g.kcal)} em 100 g · proteína ${Math.round(a.por100g.proteinaG)} g`} onPress={() => escolher({ nome: a.nome, por100g: a.por100g, alimentoId: a.id, gramas: '' })} />
            </View>
          ))}
          {achados.length ? null : <Text style={tipo.apoio}>Nada encontrado com esse nome.</Text>}
        </View>
      ) : recentes.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
          {recentes.map((r) => (
            <Chip key={r.alimentoId ?? r.nome} texto={r.nome} onPress={() => escolher({ nome: r.nome, por100g: por100gDe(r), alimentoId: r.alimentoId, gramas: r.estimado ? '' : String(r.gramas).replace('.', ',') })} />
          ))}
        </View>
      ) : null}
      {proprio ? <AlimentoProprio nomeInicial={texto} onPronto={escolher} /> : <Botao compacto variante="fantasma" titulo="Usar os valores do rótulo" icone="pricetag" onPress={() => setProprio(true)} />}
      {trocando ? <Botao compacto variante="fantasma" titulo="Cancelar troca" onPress={onCancelarTroca} /> : null}
      <Text style={tipo.nota}>Valores: TACO, 4ª edição (NEPA/UNICAMP), e USDA FoodData Central.</Text>
    </Cartao>
  );
}

function AlimentoProprio({ nomeInicial, onPronto }: { nomeInicial: string; onPronto: (n: NovaEntrada) => void }) {
  const [nome, setNome] = useState(nomeInicial);
  const [valores, setValores] = useState({ kcal: '', proteinaG: '', carboidratoG: '', gorduraG: '' });
  const [erro, setErro] = useState<string | null>(null);
  function pronto() {
    const v = { kcal: lerNumero(valores.kcal), proteinaG: lerNumero(valores.proteinaG || '0'), carboidratoG: lerNumero(valores.carboidratoG || '0'), gorduraG: lerNumero(valores.gorduraG || '0') };
    if (!nome.trim()) return setErro('Dê um nome ao alimento.');
    if (v.kcal === null || v.kcal > 900) return setErro('Informe as calorias em 100 g (até 900).');
    if (v.proteinaG === null || v.carboidratoG === null || v.gorduraG === null || v.proteinaG + v.carboidratoG + v.gorduraG > 100) return setErro('Confira os nutrientes: em 100 g, a soma não passa de 100 g.');
    onPronto({ nome: nome.trim().slice(0, 100), por100g: { kcal: v.kcal, proteinaG: v.proteinaG, carboidratoG: v.carboidratoG, gorduraG: v.gorduraG }, gramas: '' });
  }
  return (
    <View style={{ gap: espaco.m }}>
      <Text style={tipo.rotulo}>Valores em 100 g, como no rótulo</Text>
      <Campo accessibilityLabel="Nome do alimento" value={nome} onChangeText={setNome} placeholder="Nome do alimento" maxLength={100} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
        {([['kcal', 'Calorias (kcal)'], ['proteinaG', 'Proteína (g)'], ['carboidratoG', 'Carboidrato (g)'], ['gorduraG', 'Gordura (g)']] as const).map(([k, rotulo]) => (
          <View key={k} style={{ flexGrow: 1, flexBasis: 120, gap: espaco.xs }}>
            <Text style={tipo.nota}>{rotulo}</Text>
            <Campo accessibilityLabel={rotulo} value={valores[k]} onChangeText={(t) => setValores((v) => ({ ...v, [k]: t }))} inputMode="decimal" placeholder="0" />
          </View>
        ))}
      </View>
      {erro ? <Aviso texto={erro} /> : null}
      <Botao variante="secundario" titulo="Adicionar alimento" onPress={pronto} />
    </View>
  );
}

const PRATOS = [[19, 'Sobremesa'], [26, 'Raso comum'], [30, 'Grande']] as const;

export function EstimarComIA({ onEstimar }: { onEstimar: (n: NovaEntrada[]) => void }) {
  const { logado } = useApp();
  const { media } = useTamanho();
  const [foto, setFoto] = useState<Foto | null>(null);
  const [descricao, setDescricao] = useState('');
  const [pratoCm, setPratoCm] = useState<number | undefined>();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function tentar(fn: () => Promise<void>) {
    setErro(null);
    try { await fn(); } catch (e) { setErro(e instanceof Error ? e.message.charAt(0).toUpperCase() + e.message.slice(1) : 'Algo deu errado.'); }
  }
  const pegar = (origem: 'camera' | 'galeria') => tentar(async () => { const f = await obterFoto(origem); if (f) setFoto(f); });
  const estimar = () => tentar(async () => {
    setOcupado(true);
    try {
      const { itens } = await pedirEstimativa({ ...(foto ? { imagem: foto.base64 } : {}), ...(descricao.trim() ? { descricao: descricao.trim() } : {}), ...(pratoCm ? { pratoCm } : {}) });
      onEstimar(itens.map((i) => ({ nome: i.nome, por100g: i.por100g, alimentoId: i.alimentoId, gramas: String(i.gramas), estimado: true, faixa: [i.minimo, i.maximo] as const })));
      setFoto(null);
      setDescricao('');
    } finally { setOcupado(false); }
  });

  return (
    <Cartao>
      <Text style={tipo.subtitulo}>Não pesou? A IA estima</Text>
      <Text style={tipo.apoio}>Fotografe o prato um pouco de lado, inteiro, com um garfo ou faca junto: isso dá a noção de tamanho.</Text>
      {logado ? null : <Botao variante="secundario" titulo="Entre com sua conta para usar a IA" icone="person" onPress={() => router.push('/conta')} />}
      {foto ? <Image source={{ uri: foto.uri }} accessibilityLabel="Foto do prato" resizeMode="cover" style={{ width: '100%', height: 220, borderRadius: raio.bloco, backgroundColor: cores.superficieElevada }} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
        {media ? null : <Botao style={{ flexGrow: 1 }} variante="secundario" titulo={foto ? 'Tirar outra' : 'Tirar foto'} icone="camera" desabilitado={ocupado} onPress={() => pegar('camera')} />}
        <Botao style={{ flexGrow: 1 }} variante="secundario" titulo="Escolher foto" icone="image" desabilitado={ocupado} onPress={() => pegar('galeria')} />
      </View>
      {foto ? (
        <View style={{ gap: espaco.s }}>
          <Text style={tipo.rotulo}>Tamanho do prato (opcional)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
            {PRATOS.map(([cm, nome]) => <Chip key={cm} texto={`${nome} · ${cm} cm`} ativo={pratoCm === cm} onPress={() => setPratoCm(pratoCm === cm ? undefined : cm)} />)}
          </View>
        </View>
      ) : null}
      <View style={{ gap: espaco.s }}>
        <Text style={tipo.rotulo}>{foto ? 'O que a foto não mostra (opcional)' : 'Ou descreva o prato'}</Text>
        <Campo accessibilityLabel="Descrição do prato" value={descricao} onChangeText={setDescricao} maxLength={400} multiline placeholder="Ex.: 4 colheres de arroz, 1 concha de feijão, bife grelhado com pouco óleo" style={{ minHeight: 76, paddingVertical: espaco.m, textAlignVertical: 'top' }} />
      </View>
      {erro ? <Aviso texto={erro} /> : null}
      <Botao titulo={ocupado ? 'Analisando…' : 'Estimar calorias'} icone="sparkles" desabilitado={ocupado || (!foto && !descricao.trim())} onPress={estimar} />
      {ocupado ? <ActivityIndicator color={cores.acento} /> : null}
      <Text style={tipo.nota}>É uma estimativa: confira os alimentos e os pesos antes de salvar. A foto vai para a IA da Cloudflare e não fica guardada no Forja.</Text>
    </Cartao>
  );
}
