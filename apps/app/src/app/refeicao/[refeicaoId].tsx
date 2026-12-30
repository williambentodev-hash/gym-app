// Registrar ou editar uma refeição (ADR-0021): busca na tabela com o peso, foto/descrição pela IA ou alimento próprio.
import { alimentoPorId, alimentosRecentes, excluirRefeicao, por100gDe, porcao, salvarRefeicao, somar, tipoPeloHorario, TIPOS_REFEICAO, type ItemRefeicao, type Refeicao } from '@gym/domain';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../../aplicacao/contexto';
import { lerData } from '../../aplicacao/corrida';
import { novoId } from '../../aplicacao/motor';
import { kcal, lerNumero, NOMES_REFEICAO } from '../../aplicacao/refeicao';
import { Aviso, Botao, Campo, Cartao, Chip, confirmar, Secao, Tela, Vazio } from '../../ui/componentes';
import { BuscaAlimento, EstimarComIA, ItemEditavel, type Entrada, type NovaEntrada } from '../../ui/refeicao';
import { espaco, tipo } from '../../ui/tema';

const deItem = (item: ItemRefeicao): Entrada => ({ chave: novoId(), nome: item.nome, por100g: por100gDe(item), alimentoId: item.alimentoId, estimado: item.estimado, gramas: String(item.gramas).replace('.', ','), original: item });

/** Peso não mexido mantém os valores gravados: uma tabela atualizada não reescreve o passado. */
function paraItem(e: Entrada): ItemRefeicao | null {
  const gramas = lerNumero(e.gramas);
  if (!gramas) return null;
  if (e.original?.gramas === gramas) return e.original;
  return porcao(e.nome, e.por100g, gramas, { ...(e.alimentoId ? { alimentoId: e.alimentoId } : {}), ...(e.estimado ? { estimado: true } : {}) });
}

export default function TelaRefeicao() {
  const { refeicaoId, dia, modo, copiar } = useLocalSearchParams<{ refeicaoId: string; dia?: string; modo?: string; copiar?: string }>();
  const { estado, pronto } = useApp();
  if (!pronto) return <Tela><Stack.Screen options={{ title: '' }} />{null}</Tela>;
  const existente = estado.nutricao.refeicoes[refeicaoId];
  if (refeicaoId !== 'nova' && !existente) return <Tela titulo="Refeição"><Vazio icone="restaurant" titulo="Refeição não encontrada" texto="Ela pode ter sido excluída em outro aparelho." /></Tela>;
  return <Editor key={`${refeicaoId}${copiar ?? ''}`} existente={existente} modelo={copiar ? estado.nutricao.refeicoes[copiar] : undefined} dia={dia} comFoto={modo === 'foto'} />;
}

function Editor({ existente, modelo, dia, comFoto }: { existente?: Refeicao; modelo?: Refeicao; dia?: string; comFoto: boolean }) {
  const { estado, executar } = useApp();
  const [id] = useState(() => existente?.refeicaoId ?? novoId()); // fixo: tocar duas vezes em salvar não duplica
  const [tipoRefeicao, setTipoRefeicao] = useState(() => existente?.tipo ?? modelo?.tipo ?? tipoPeloHorario(new Date()));
  const [dataInicial] = useState(() => new Date(existente?.em ?? dia ?? Date.now()).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }));
  const [data, setData] = useState(dataInicial);
  const [entradas, setEntradas] = useState<Entrada[]>(() => (existente ?? modelo)?.itens.map(deItem) ?? []);
  const [trocando, setTrocando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const itens = entradas.map(paraItem);
  const total = somar(itens.filter((i) => i !== null));
  const estimados = entradas.filter((e) => e.estimado).length;

  const adicionar = (novas: NovaEntrada[]) => {
    setErro(null);
    setEntradas((l) => [...l, ...novas.map((n) => ({ ...n, chave: novoId() }))]);
  };
  const mudar = (chave: string, m: Partial<Entrada>) => setEntradas((l) => l.map((e) => (e.chave === chave ? { ...e, ...m } : e)));

  function escolher(n: NovaEntrada) {
    const alvo = trocando && entradas.find((e) => e.chave === trocando);
    if (!alvo) return adicionar([n]);
    // Trocar o alimento mantém o peso: serve para corrigir o que a IA confundiu.
    mudar(alvo.chave, { nome: n.nome, por100g: n.por100g, alimentoId: n.alimentoId, original: undefined });
    setTrocando(null);
  }

  async function salvar() {
    const agora = new Date();
    if (!entradas.length) return setErro('Adicione pelo menos um alimento.');
    const semPeso = entradas.find((_, i) => !itens[i]);
    if (semPeso) return setErro(`Informe o peso de "${semPeso.nome}" em gramas.`);
    const lida = lerData(data, agora);
    if (!lida) return setErro('Informe a data no formato dia/mês/ano, por exemplo 29/12/2026.');
    const em = existente && data === dataInicial ? existente.em : (lida.toDateString() === agora.toDateString() ? agora : lida).toISOString();
    const e = await executar(salvarRefeicao(estado.nutricao, { refeicaoId: id, em, tipo: tipoRefeicao, itens: itens.filter((i) => i !== null) }, agora));
    if (e) return setErro(e.charAt(0).toUpperCase() + e.slice(1) + '.');
    router.dismissTo('/refeicoes');
  }

  async function excluir() {
    if (!(await confirmar('Excluir esta refeição?', 'Ela sai do total do dia.', 'Excluir'))) return;
    const e = await executar(excluirRefeicao(estado.nutricao, id));
    if (e) return setErro(e);
    router.dismissTo('/refeicoes');
  }

  const busca = <BuscaAlimento key="busca" recentes={alimentosRecentes(estado.nutricao, 8)} trocando={entradas.find((e) => e.chave === trocando)?.nome} onCancelarTroca={() => setTrocando(null)} onEscolher={escolher} />;
  const ia = <EstimarComIA key="ia" onEstimar={adicionar} />;

  return (
    <Tela sobrelinha={existente ? 'Editar refeição' : 'Nova refeição'} titulo={NOMES_REFEICAO[tipoRefeicao]}>
      <Stack.Screen options={{ title: '' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
        {TIPOS_REFEICAO.map((t) => <Chip key={t} texto={NOMES_REFEICAO[t]} ativo={t === tipoRefeicao} onPress={() => setTipoRefeicao(t)} />)}
      </View>

      {entradas.length ? (
        <Secao titulo="No prato">
          <Cartao style={{ gap: espaco.l }}>
            {entradas.map((e, i) => (
              <ItemEditavel key={e.chave} entrada={e} item={itens[i] ?? null} tabela={e.alimentoId ? alimentoPorId(e.alimentoId)?.nome : undefined} trocando={e.chave === trocando}
                onGramas={(gramas) => mudar(e.chave, { gramas, estimado: undefined, faixa: undefined })}
                onTrocar={() => setTrocando(e.chave === trocando ? null : e.chave)}
                onRemover={() => { setEntradas((l) => l.filter((x) => x.chave !== e.chave)); if (e.chave === trocando) setTrocando(null); }} />
            ))}
          </Cartao>
          <Cartao destaque style={{ gap: espaco.xs }}>
            <Text style={tipo.rotulo}>Total da refeição</Text>
            <Text style={[tipo.numeroGrande, { fontSize: 34 }]}>{estimados ? '≈ ' : ''}{kcal(total.kcal)}</Text>
            <Text style={tipo.nota}>Proteína {total.proteinaG} g · Carboidrato {total.carboidratoG} g · Gordura {total.gorduraG} g</Text>
            {estimados ? <Text style={tipo.nota}>Os pesos marcados como estimados são da IA. Se souber algum, corrija os gramas: o total fica mais certo.</Text> : null}
          </Cartao>
        </Secao>
      ) : null}

      {trocando ? busca : comFoto ? [ia, busca] : [busca, ia]}

      <View style={{ gap: espaco.s }}>
        <Text style={tipo.rotulo}>Data</Text>
        <Campo accessibilityLabel="Data" value={data} onChangeText={setData} placeholder="29/12/2026" />
      </View>
      {erro ? <Aviso texto={erro} /> : null}
      <Botao titulo="Salvar refeição" icone="checkmark" onPress={salvar} />
      {existente ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
          <Botao style={{ flexGrow: 1 }} variante="secundario" titulo="Repetir hoje" icone="repeat" onPress={() => router.replace({ pathname: '/refeicao/[refeicaoId]', params: { refeicaoId: 'nova', copiar: existente.refeicaoId } })} />
          <Botao style={{ flexGrow: 1 }} variante="perigo" titulo="Excluir" icone="trash" onPress={excluir} />
        </View>
      ) : null}
    </Tela>
  );
}
