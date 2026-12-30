// Hoje (01-dominio §6, "Hoje"): treino em andamento + próximo treino de cada ficha ativa (rotação).
import { corridasRecentes, totalDoDia, inicioDaSemana, iniciarSessao, semanasDeCorrida, sessaoEmAndamento, type Ficha, type Treino } from '@gym/domain';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../../aplicacao/contexto';
import { garantirMidia } from '../../infra/midias-offline';
import { dataCurta, duracaoSessao, nomeDoTreino, proximoTreino, snapshotDoTreino, tempo, ultimaSessaoDoTreino } from '../../aplicacao/consultas';
import { km, quando, ritmoMedio } from '../../aplicacao/corrida';
import { novoId } from '../../aplicacao/motor';
import { kcal } from '../../aplicacao/refeicao';
import { useRastreio } from '../../aplicacao/rastreio';
import { avisar, Botao, Cartao, Chip, Colunas, Destaque, Linha, Medidor, Secao, Tela, Vazio } from '../../ui/componentes';
import { cores, espaco, tipo } from '../../ui/tema';

export default function Hoje() {
  const { estado, catalogo, executar, pronto } = useApp();
  const emAndamento = sessaoEmAndamento(estado.execucao);
  const ativas = Object.values(estado.planejamento.fichas).filter((f) => f.ativa && !f.arquivada);
  const { rastreio } = useRastreio();
  const agora = new Date();
  const hoje = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const segunda = inicioDaSemana(agora).getTime();
  const treinos = Object.values(estado.execucao.sessoes).filter((s) => (s.status === 'concluida' || s.status === 'encerrada_inatividade') && Date.parse(s.iniciadaEm) >= segunda);
  const corrida = semanasDeCorrida(estado.corrida, agora, 1)[0]!;
  const ultimaCorrida = corridasRecentes(estado.corrida)[0];
  const meta = estado.corrida.metaKmPorSemana;
  const comido = totalDoDia(estado.nutricao, agora);
  const metaKcal = estado.nutricao.meta.kcalPorDia;
  const atividades = treinos.length + corrida.corridas;

  // QA-1 / ADR-0010: baixa antecipadamente as animações dos próximos treinos (ex.: em casa, no Wi-Fi).
  useEffect(() => {
    for (const f of ativas)
      for (const t of f.treinos)
        for (const b of t.blocos)
          for (const i of b.itens) {
            const url = catalogo.porId.get(i.exercicioId)?.animacaoUrl;
            if (url) garantirMidia(url).catch(() => undefined);
          }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativas.map((f) => f.fichaId).join(), catalogo.versao]);

  async function comecar(ficha: Ficha, treino: Treino) {
    const sessaoId = novoId();
    const erro = await executar(iniciarSessao(estado.execucao, { sessaoId, fichaId: ficha.fichaId, treinoId: treino.treinoId, snapshot: snapshotDoTreino(treino) }));
    if (erro) return avisar('Não foi possível começar', erro);
    router.push({ pathname: '/execucao/[sessaoId]', params: { sessaoId } });
  }

  return (
    <Tela painel sobrelinha={hoje} titulo="Hoje">
      {emAndamento ? (
        <Cartao destaque onPress={() => router.push({ pathname: '/execucao/[sessaoId]', params: { sessaoId: emAndamento.sessaoId } })}>
          <Text style={tipo.sobrelinha}>Em andamento · {tempo(duracaoSessao(emAndamento))}</Text>
          <Text style={tipo.titulo}>{nomeDoTreino(estado, emAndamento.fichaId, emAndamento.treinoId)}</Text>
          <Text style={tipo.apoio}>{emAndamento.series.length} séries registradas</Text>
          <Botao titulo="Continuar treino" icone="play" onPress={() => router.push({ pathname: '/execucao/[sessaoId]', params: { sessaoId: emAndamento.sessaoId } })} />
        </Cartao>
      ) : null}

      {rastreio ? (
        <Cartao destaque onPress={() => router.push('/corrida/gravar')}>
          <Text style={tipo.sobrelinha}>{rastreio.status === 'gravando' ? 'Corrida em andamento' : 'Corrida pausada'}</Text>
          <Text style={tipo.titulo}>{km(rastreio.distanciaM)} km</Text>
          <Botao titulo="Voltar à corrida" icone="play" onPress={() => router.push('/corrida/gravar')} />
        </Cartao>
      ) : null}

      <Destaque
        rotulo="Atividades na semana"
        valor={String(atividades)}
        blocos={[
          ['Treinos', String(treinos.length)],
          ['Corrida', `${km(corrida.distanciaM, 1)} km`],
          ['Tempo ativo', tempo(treinos.reduce((s, t) => s + duracaoSessao(t), corrida.duracaoSeg))],
        ]}
      />

      <Colunas
        principal={
          <>
      {pronto && ativas.length === 0 ? (
        <Vazio icone="barbell" titulo="Nenhuma ficha ativa" texto="Monte sua ficha com os treinos da semana e ative-a para ver aqui o treino do dia.">
          <Botao titulo="Criar ficha" icone="add" onPress={() => router.push('/fichas')} />
        </Vazio>
      ) : null}

      {ativas.map((ficha) => (
        <ProximoTreino key={ficha.fichaId} ficha={ficha} desabilitado={!!emAndamento} onComecar={comecar} nomeExercicio={(id) => catalogo.porId.get(id)?.nome ?? 'Exercício'} />
      ))}
          </>
        }
        lateral={
          <>
          <Secao titulo="Refeições">
            <Cartao>
              <Text style={tipo.titulo}>{kcal(comido.kcal)}{metaKcal ? <Text style={tipo.apoio}> de {kcal(metaKcal)}</Text> : null}</Text>
              {metaKcal ? <Medidor fracao={comido.kcal / metaKcal} rotulo="Calorias de hoje" /> : null}
              <Text style={tipo.nota}>{comido.kcal ? `Proteína ${comido.proteinaG} g · Carboidrato ${comido.carboidratoG} g · Gordura ${comido.gorduraG} g` : 'Nenhuma refeição registrada hoje.'}</Text>
              <Botao variante="secundario" titulo="Registrar refeição" icone="restaurant" onPress={() => router.push({ pathname: '/refeicao/[refeicaoId]', params: { refeicaoId: 'nova' } })} />
            </Cartao>
          </Secao>
          <Secao titulo="Corrida">
            <Cartao>
              {meta ? (
                <>
                  <Text style={tipo.apoio}>{km(corrida.distanciaM, 1)} de {meta} km nesta semana</Text>
                  <Medidor fracao={corrida.distanciaM / (meta * 1000)} rotulo="Meta semanal de corrida" />
                </>
              ) : null}
              {ultimaCorrida ? (
                <Linha titulo={ultimaCorrida.titulo} detalhe={`${quando(ultimaCorrida.inicioEm)} · ${km(ultimaCorrida.distanciaM)} km · ${ritmoMedio(ultimaCorrida)} /km`} onPress={() => router.push({ pathname: '/corrida/[corridaId]', params: { corridaId: ultimaCorrida.corridaId } })} />
              ) : (
                <Text style={tipo.apoio}>Grave com o GPS ou registre à mão. Distância, ritmo e recordes aparecem na aba Corrida.</Text>
              )}
              {rastreio ? null : <Botao variante="secundario" titulo="Iniciar corrida" icone="walk" onPress={() => router.push('/corrida/gravar')} />}
            </Cartao>
          </Secao>
          </>
        }
      />
    </Tela>
  );
}

function ProximoTreino({ ficha, desabilitado, onComecar, nomeExercicio }: { ficha: Ficha; desabilitado: boolean; onComecar: (f: Ficha, t: Treino) => void; nomeExercicio: (id: string) => string }) {
  const { estado } = useApp();
  const sugerido = proximoTreino(estado, ficha.fichaId);
  const [escolhidoId, setEscolhidoId] = useState<string | null>(null);
  const treinos = ficha.treinos.filter((t) => t.blocos.length > 0);
  const treino = treinos.find((t) => t.treinoId === escolhidoId) ?? sugerido;
  if (!treino) return null;
  const itens = treino.blocos.flatMap((b) => b.itens);
  const ultima = ultimaSessaoDoTreino(estado, treino.treinoId);

  return (
    <Secao titulo={ficha.nome}>
      <Cartao>
        {treinos.length > 1 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
            {treinos.map((t) => (
              <Chip key={t.treinoId} texto={t.nome} ativo={t.treinoId === treino.treinoId} onPress={() => setEscolhidoId(t.treinoId)} />
            ))}
          </View>
        ) : null}
        <View style={{ gap: 2 }}>
          <Text style={tipo.titulo}>{treino.nome}</Text>
          <Text style={tipo.nota}>
            {itens.length} exercícios{treino.treinoId === sugerido?.treinoId ? ' · próximo da rotação' : ''}{ultima ? ` · último em ${dataCurta(ultima.iniciadaEm)}` : ''}
          </Text>
        </View>
        <View style={{ gap: 6 }}>
          {treino.blocos.map((b) => (
            <Text key={b.blocoId} style={tipo.apoio} numberOfLines={1}>
              {b.itens.length > 1 ? '⇄ ' : '• '}
              {b.itens.map((i) => nomeExercicio(i.exercicioId)).join(' + ')}
            </Text>
          ))}
        </View>
        <Botao titulo="Começar treino" icone="play" desabilitado={desabilitado} onPress={() => onComecar(ficha, treino)} />
      </Cartao>
    </Secao>
  );
}
