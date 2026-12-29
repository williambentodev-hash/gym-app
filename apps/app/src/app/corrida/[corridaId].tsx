// Detalhe da corrida: percurso, métricas, parciais por km e anotações.
import { decodificarPercurso, DISTANCIAS_RECORDE, editarCorrida, excluirCorrida, ganhoElevacao, parciaisPorKm, tempoNaDistancia } from '@gym/domain';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { tempo } from '../../aplicacao/consultas';
import { useApp } from '../../aplicacao/contexto';
import { km, nomeEsforco, quando, ritmo, ritmoMedio } from '../../aplicacao/corrida';
import { avisar, Botao, Cartao, confirmar, Linha, Separador, Tela, Vazio } from '../../ui/componentes';
import { anotacoesParaEvento, CamposAnotacoes, Metrica, type AnotacoesCorrida } from '../../ui/corrida';
import { Percurso } from '../../ui/percurso';
import { cores, espaco, raio, tipo } from '../../ui/tema';

export default function DetalheCorrida() {
  const { corridaId } = useLocalSearchParams<{ corridaId: string }>();
  const { estado, executar, pronto } = useApp();
  const c = estado.corrida.corridas[corridaId];
  const [mapa, setMapa] = useState(false);
  const [edicao, setEdicao] = useState<AnotacoesCorrida | null>(null);
  const analise = useMemo(() => {
    if (!c) return null;
    const percurso = decodificarPercurso(c.percurso ?? []);
    return {
      percurso,
      parciais: parciaisPorKm(percurso, c.distanciaM, c.duracaoSeg),
      elevacao: ganhoElevacao(percurso),
      melhores: c.percurso?.length ? DISTANCIAS_RECORDE.flatMap(({ nome, metros }) => { const t = tempoNaDistancia(c, metros); return t === undefined ? [] : [{ nome, metros, t }]; }) : [],
    };
  }, [c]);

  if (!c || !analise) return <Tela><Stack.Screen options={{ title: '' }} />{pronto ? <Vazio icone="alert-circle" titulo="Corrida não encontrada" texto="Ela pode ter sido excluída ou ainda não ter sincronizado neste aparelho." /> : null}</Tela>;

  const { percurso, parciais, elevacao, melhores } = analise;
  const temPercurso = percurso.some((t) => t.length > 1);
  const ritmos = parciais.map((p) => (p.duracaoSeg / p.distanciaM) * 1000);
  const maisRapido = Math.min(...ritmos);

  async function salvar() {
    const erro = await executar(editarCorrida(estado.corrida, { corridaId, ...anotacoesParaEvento(edicao!) }));
    if (erro) return avisar('Não foi possível salvar', erro);
    setEdicao(null);
  }

  async function excluir() {
    if (!(await confirmar('Excluir corrida?', 'Ela sai do histórico, dos totais e dos recordes.', 'Excluir'))) return;
    const erro = await executar(excluirCorrida(estado.corrida, corridaId));
    if (erro) return avisar('Não foi possível excluir', erro);
    if (router.canGoBack()) router.back();
    else router.replace('/corrida');
  }

  return (
    <Tela sobrelinha={c.origem === 'gps' ? 'Corrida com GPS' : 'Corrida registrada à mão'} titulo={c.titulo} subtitulo={`${quando(c.inicioEm)}${c.origem === 'gps' ? `, ${new Date(c.inicioEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}`}>
      <Stack.Screen options={{ title: '' }} />
      {temPercurso ? (
        <View style={{ gap: espaco.s }}>
          <Percurso percurso={percurso} altura={300} mapa={mapa} />
          <Botao compacto variante="secundario" icone={mapa ? 'eye-off-outline' : 'map-outline'} titulo={mapa ? 'Ocultar mapa' : 'Ver no mapa'} onPress={() => setMapa((m) => !m)} />
          {mapa ? null : <Text style={tipo.nota}>O mapa é carregado do OpenStreetMap, que fica sabendo a região exibida.</Text>}
        </View>
      ) : null}

      <Cartao style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.l }}>
        <Metrica titulo="Distância" valor={km(c.distanciaM)} unidade="km" />
        <Metrica titulo="Tempo" valor={tempo(c.duracaoSeg)} />
        <Metrica titulo="Ritmo médio" valor={ritmoMedio(c)} unidade="/km" />
        {elevacao !== undefined ? <Metrica titulo="Subida" valor={String(elevacao)} unidade="m" /> : null}
        {c.esforco !== undefined ? <Metrica titulo="Esforço" valor={nomeEsforco(c.esforco)} /> : null}
      </Cartao>

      {parciais.length ? (
        <Cartao>
          <Text style={tipo.subtitulo}>Parciais</Text>
          {parciais.map((p, i) => {
            const r = ritmos[i]!;
            return (
              <View key={p.km} style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.m }}>
                <Text style={[tipo.numero, { width: 44, color: cores.textoSecundario }]}>{p.distanciaM < 999.5 ? km(p.distanciaM) : p.km}</Text>
                <View style={{ flex: 1, height: 10, borderRadius: raio.pilula, backgroundColor: cores.superficieElevada }}>
                  {/* Barra maior = mais rápido, em relação ao melhor km da corrida. */}
                  <View style={{ width: `${Math.round((maisRapido / r) * 100)}%`, height: 10, borderRadius: raio.pilula, backgroundColor: cores.acento, opacity: r === maisRapido ? 1 : 0.55 }} />
                </View>
                <Text style={[tipo.numero, { width: 56, textAlign: 'right' }]}>{ritmo(r)}</Text>
              </View>
            );
          })}
          <Text style={tipo.nota}>Ritmo em min/km. A barra mais longa é o quilômetro mais rápido.</Text>
        </Cartao>
      ) : null}

      {melhores.length ? (
        <Cartao style={{ gap: 0 }}>
          <Text style={[tipo.subtitulo, { marginBottom: espaco.s }]}>Melhores trechos</Text>
          {melhores.map((m, i) => (
            <View key={m.nome}>
              {i > 0 ? <Separador /> : null}
              <Linha titulo={m.nome} detalhe={`${ritmo((m.t / m.metros) * 1000)} /km`} direita={<Text style={tipo.numero}>{tempo(m.t)}</Text>} />
            </View>
          ))}
        </Cartao>
      ) : null}

      {edicao ? (
        <Cartao style={{ gap: espaco.l }}>
          <CamposAnotacoes valor={edicao} onChange={setEdicao} />
          <Botao titulo="Salvar alterações" icone="checkmark" onPress={salvar} />
          <Botao variante="fantasma" compacto titulo="Cancelar" onPress={() => setEdicao(null)} />
        </Cartao>
      ) : (
        <>
          {c.nota ? <Cartao><Text style={tipo.subtitulo}>Anotação</Text><Text style={tipo.apoio}>{c.nota}</Text></Cartao> : null}
          <Botao variante="secundario" titulo="Editar" icone="create-outline" onPress={() => setEdicao({ titulo: c.titulo, esforco: c.esforco, nota: c.nota ?? '' })} />
          <Botao variante="perigo" titulo="Excluir corrida" icone="trash-outline" onPress={excluir} />
        </>
      )}
    </Tela>
  );
}
