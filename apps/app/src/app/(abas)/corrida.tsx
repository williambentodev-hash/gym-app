// Corrida (ADR-0019): semana vs. meta, evolução semanal, recordes e atividades.
import { corridasRecentes, definirMetaCorrida, recordesDeCorrida, semanasDeCorrida } from '@gym/domain';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { tempo } from '../../aplicacao/consultas';
import { useApp } from '../../aplicacao/contexto';
import { km, quando, ritmo } from '../../aplicacao/corrida';
import { useRastreio } from '../../aplicacao/rastreio';
import { Ajustador, avisar, Botao, Cartao, Colunas, Destaque, Linha, Medidor, Secao, Separador, Tela, Vazio } from '../../ui/componentes';
import { CartaoCorrida } from '../../ui/corrida';
import { GraficoEvolucao } from '../../ui/grafico-evolucao';
import { cores, espaco, tipo } from '../../ui/tema';

const POR_PAGINA = 10;
const abrir = (corridaId: string) => router.push({ pathname: '/corrida/[corridaId]', params: { corridaId } });

export default function Corridas() {
  const { estado, executar } = useApp();
  const { rastreio } = useRastreio();
  const [visiveis, setVisiveis] = useState(POR_PAGINA);
  const [metaEditada, setMetaEditada] = useState<number | null>(null);
  const meta = estado.corrida.metaKmPorSemana;
  const hoje = new Date().toDateString();
  const semanas = useMemo(() => semanasDeCorrida(estado.corrida, new Date(hoje), 8), [estado.corrida, hoje]);
  const lista = useMemo(() => corridasRecentes(estado.corrida), [estado.corrida]);
  const recordes = useMemo(() => recordesDeCorrida(estado.corrida), [estado.corrida]);
  const semana = semanas.at(-1)!;
  const falta = meta * 1000 - semana.distanciaM;

  async function salvarMeta() {
    const erro = await executar(definirMetaCorrida(metaEditada ?? 0));
    if (erro) return avisar('Não foi possível salvar', erro);
    setMetaEditada(null);
  }

  const acoes = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
      <Botao variante="secundario" titulo="Registrar à mão" onPress={() => router.push('/corrida/manual')} />
      <Botao titulo={rastreio ? 'Voltar à corrida' : 'Iniciar corrida'} icone="play" onPress={() => router.push('/corrida/gravar')} />
    </View>
  );

  return (
    <Tela painel sobrelinha="Esta semana" titulo="Corrida" acao={acoes}>
      <Destaque
        rotulo="Distância na semana"
        valor={km(semana.distanciaM, 1)}
        unidade="km"
        blocos={[['Corridas', String(semana.corridas)], ['Tempo', tempo(semana.duracaoSeg)], ['Ritmo médio', semana.distanciaM ? `${ritmo((semana.duracaoSeg / semana.distanciaM) * 1000)} /km` : '–']]}
      >
        {meta ? (
          <View style={{ gap: espaco.s }}>
            <Medidor fracao={semana.distanciaM / (meta * 1000)} rotulo="Meta semanal de corrida" />
            <Text style={tipo.nota}>{falta > 0 ? `Faltam ${km(falta, 1)} km para a meta de ${meta} km` : `Meta de ${meta} km cumprida`}</Text>
          </View>
        ) : null}
      </Destaque>

      <Colunas
        principal={
          <Secao titulo="Atividades">
            {lista.length === 0 ? (
              <Vazio icone="walk" titulo="Nenhuma corrida ainda" texto="Grave com o GPS do celular ou registre à mão uma corrida na esteira ou feita com outro aparelho." />
            ) : null}
            {lista.slice(0, visiveis).map((c) => <CartaoCorrida key={c.corridaId} corrida={c} />)}
            {lista.length > visiveis ? <Botao variante="secundario" titulo="Ver mais" onPress={() => setVisiveis((n) => n + POR_PAGINA)} /> : null}
          </Secao>
        }
        lateral={
          <>
            <Cartao>
              <Text style={tipo.subtitulo}>Meta semanal</Text>
              {metaEditada === null ? (
                <>
                  <Text style={tipo.apoio}>{meta ? `${meta} km por semana, de segunda a domingo.` : 'Defina quantos quilômetros quer correr por semana.'}</Text>
                  <Botao compacto variante="secundario" titulo={meta ? 'Alterar meta' : 'Definir meta'} onPress={() => setMetaEditada(meta || 15)} />
                </>
              ) : (
                <>
                  <Ajustador rotulo="Quilômetros" sufixo="por semana (0 = sem meta)" valor={metaEditada} passo={1} min={0} max={500} onChange={setMetaEditada} />
                  <Botao titulo="Salvar meta" onPress={salvarMeta} />
                  <Botao variante="fantasma" compacto titulo="Cancelar" onPress={() => setMetaEditada(null)} />
                </>
              )}
            </Cartao>
            {lista.length ? (
              <Cartao>
                <Text style={tipo.subtitulo}>Últimas 8 semanas</Text>
                <GraficoEvolucao
                  baseZero
                  unidade="semanas"
                  formatar={(m) => `${km(m, 1)} km`}
                  pontos={semanas.map((s) => ({
                    chave: s.inicio.toISOString(), valor: s.distanciaM,
                    rotulo: s.inicio.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                    detalhe: `${s.corridas} corrida${s.corridas === 1 ? '' : 's'}`,
                  }))}
                />
              </Cartao>
            ) : null}
            {recordes.maisLonga ? (
              <Cartao style={{ gap: 0 }}>
                <Text style={[tipo.subtitulo, { marginBottom: espaco.s }]}>Recordes</Text>
                <Linha titulo="Mais longa" detalhe={quando(recordes.maisLonga.inicioEm)} onPress={() => abrir(recordes.maisLonga!.corridaId)} direita={<Text style={[tipo.numero, { color: cores.acento }]}>{km(recordes.maisLonga.distanciaM)} km</Text>} />
                {recordes.tempos.map((r) => (
                  <View key={r.nome}>
                    <Separador />
                    <Linha titulo={r.nome} detalhe={`${ritmo((r.duracaoSeg / r.metros) * 1000)} /km`} onPress={() => abrir(r.corridaId)} direita={<Text style={[tipo.numero, { color: cores.acento }]}>{tempo(r.duracaoSeg)}</Text>} />
                  </View>
                ))}
              </Cartao>
            ) : null}
          </>
        }
      />
    </Tela>
  );
}
