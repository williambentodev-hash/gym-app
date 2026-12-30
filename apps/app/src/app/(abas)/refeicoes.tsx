// Refeições (ADR-0021): calorias e nutrientes do dia, meta e últimos 7 dias.
import { definirMetaNutricao, diasDeNutricao, refeicoesDoDia, somar, type MetaNutricao } from '@gym/domain';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../../aplicacao/contexto';
import { quando } from '../../aplicacao/corrida';
import { kcal, NOMES_REFEICAO } from '../../aplicacao/refeicao';
import { Ajustador, avisar, Botao, BotaoIcone, Cartao, Colunas, Destaque, Linha, Medidor, Secao, Separador, Tela, Vazio } from '../../ui/componentes';
import { GraficoEvolucao } from '../../ui/grafico-evolucao';
import { espaco, tipo } from '../../ui/tema';

export default function Refeicoes() {
  const { estado, executar } = useApp();
  const [diasAtras, setDiasAtras] = useState(0);
  const [metaEditada, setMetaEditada] = useState<MetaNutricao | null>(null);
  const { meta } = estado.nutricao;
  const hoje = new Date().toDateString();
  const dia = useMemo(() => { const d = new Date(hoje); d.setDate(d.getDate() - diasAtras); return d; }, [hoje, diasAtras]);
  const lista = refeicoesDoDia(estado.nutricao, dia);
  const total = somar(lista.flatMap((r) => r.itens));
  const semana = useMemo(() => diasDeNutricao(estado.nutricao, new Date(hoje), 7), [estado.nutricao, hoje]);
  const falta = meta.kcalPorDia - total.kcal;
  const nova = (modo?: 'foto') => router.push({ pathname: '/refeicao/[refeicaoId]', params: { refeicaoId: 'nova', ...(diasAtras ? { dia: dia.toISOString() } : {}), ...(modo ? { modo } : {}) } });

  async function salvarMeta() {
    if (!metaEditada) return;
    const erro = await executar(definirMetaNutricao(metaEditada));
    if (erro) return avisar('Não foi possível salvar', erro);
    setMetaEditada(null);
  }

  return (
    <Tela
      painel
      sobrelinha={diasAtras === 0 ? 'Hoje' : diasAtras === 1 ? 'Ontem' : quando(dia.toISOString())}
      titulo="Refeições"
      acao={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
          <Botao variante="secundario" titulo="Estimar por foto" icone="camera" onPress={() => nova('foto')} />
          <Botao titulo="Registrar" icone="add" onPress={() => nova()} />
        </View>
      }
    >
      <Destaque
        rotulo={diasAtras ? 'Calorias no dia' : 'Calorias de hoje'}
        valor={total.kcal.toLocaleString('pt-BR')}
        unidade="kcal"
        blocos={[['Proteína', `${total.proteinaG}${meta.proteinaPorDiaG ? ` / ${meta.proteinaPorDiaG}` : ''} g`], ['Carbo', `${total.carboidratoG} g`], ['Gordura', `${total.gorduraG} g`]]}
      >
        {meta.kcalPorDia ? (
          <View style={{ gap: espaco.s }}>
            <Medidor fracao={total.kcal / meta.kcalPorDia} rotulo="Meta diária de calorias" />
            <Text style={tipo.nota}>{falta >= 0 ? `Restam ${kcal(falta)} da meta de ${kcal(meta.kcalPorDia)}` : `${kcal(-falta)} acima da meta de ${kcal(meta.kcalPorDia)}`}</Text>
          </View>
        ) : null}
      </Destaque>

      <Colunas
        principal={
          <Secao
            titulo={diasAtras === 0 ? 'Refeições de hoje' : quando(dia.toISOString())}
            acao={
              <View style={{ flexDirection: 'row' }}>
                <BotaoIcone icone="chevron-back" rotulo="Dia anterior" onPress={() => setDiasAtras((d) => d + 1)} />
                {diasAtras ? <BotaoIcone icone="chevron-forward" rotulo="Dia seguinte" onPress={() => setDiasAtras((d) => d - 1)} /> : null}
              </View>
            }
          >
            {lista.length ? (
              <Cartao style={{ paddingVertical: espaco.s, gap: 0 }}>
                {lista.map((r, i) => (
                  <View key={r.refeicaoId}>
                    {i ? <Separador /> : null}
                    <Linha
                      titulo={NOMES_REFEICAO[r.tipo]}
                      detalhe={r.itens.map((x) => x.nome).join(' · ')}
                      direita={<Text style={tipo.numero}>{r.itens.some((x) => x.estimado) ? '≈ ' : ''}{kcal(somar(r.itens).kcal)}</Text>}
                      onPress={() => router.push({ pathname: '/refeicao/[refeicaoId]', params: { refeicaoId: r.refeicaoId } })}
                    />
                  </View>
                ))}
              </Cartao>
            ) : (
              <Vazio icone="restaurant" titulo="Nenhuma refeição neste dia" texto="Pesou a comida? Busque o alimento e informe os gramas. Não pesou? Fotografe o prato e a IA estima." />
            )}
          </Secao>
        }
        lateral={
          <>
            <Cartao>
              <Text style={tipo.subtitulo}>Meta diária</Text>
              {metaEditada === null ? (
                <>
                  <Text style={tipo.apoio}>{meta.kcalPorDia || meta.proteinaPorDiaG ? [meta.kcalPorDia ? kcal(meta.kcalPorDia) : '', meta.proteinaPorDiaG ? `${meta.proteinaPorDiaG} g de proteína` : ''].filter(Boolean).join(' e ') : 'Defina quantas calorias e quanta proteína quer comer por dia.'}</Text>
                  <Botao compacto variante="secundario" titulo={meta.kcalPorDia || meta.proteinaPorDiaG ? 'Alterar meta' : 'Definir meta'} onPress={() => setMetaEditada({ kcalPorDia: meta.kcalPorDia || 2000, proteinaPorDiaG: meta.proteinaPorDiaG || 100 })} />
                </>
              ) : (
                <>
                  <Ajustador rotulo="Calorias" sufixo="kcal por dia (0 = sem meta)" valor={metaEditada.kcalPorDia} passo={50} max={10_000} onChange={(kcalPorDia) => setMetaEditada({ ...metaEditada, kcalPorDia })} />
                  <Ajustador rotulo="Proteína" sufixo="g por dia (0 = sem meta)" valor={metaEditada.proteinaPorDiaG} passo={5} max={500} onChange={(proteinaPorDiaG) => setMetaEditada({ ...metaEditada, proteinaPorDiaG })} />
                  <Botao titulo="Salvar meta" onPress={salvarMeta} />
                  <Botao variante="fantasma" compacto titulo="Cancelar" onPress={() => setMetaEditada(null)} />
                </>
              )}
            </Cartao>
            {semana.some((d) => d.refeicoes) ? (
              <Cartao>
                <Text style={tipo.subtitulo}>Últimos 7 dias</Text>
                <GraficoEvolucao
                  baseZero
                  unidade="dias"
                  formatar={kcal}
                  pontos={semana.map((d) => ({
                    chave: d.dia.toDateString(), valor: d.kcal,
                    rotulo: d.dia.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                    detalhe: d.refeicoes ? `${d.proteinaG} g de proteína` : 'sem registro',
                  }))}
                />
              </Cartao>
            ) : null}
          </>
        }
      />
    </Tela>
  );
}
