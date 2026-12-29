// Peças das telas de corrida.
import { decodificarPercurso, type Corrida } from '@gym/domain';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { tempo } from '../aplicacao/consultas';
import { ESFORCOS, km, nomeEsforco, quando, ritmoMedio } from '../aplicacao/corrida';
import { Campo, Cartao, Chip } from './componentes';
import { Percurso } from './percurso';
import { espaco, tipo } from './tema';

export function Metrica({ titulo, valor, unidade }: { titulo: string; valor: string; unidade?: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: 84 }}>
      <Text style={tipo.nota}>{titulo}</Text>
      <Text style={[tipo.titulo, { fontVariant: ['tabular-nums'] }]}>{valor}{unidade ? <Text style={tipo.nota}> {unidade}</Text> : null}</Text>
    </View>
  );
}

/** Cartão de atividade: o percurso, quando existe, vem primeiro. */
export function CartaoCorrida({ corrida: c }: { corrida: Corrida }) {
  const percurso = useMemo(() => (c.percurso?.length ? decodificarPercurso(c.percurso) : null), [c.percurso]);
  return (
    <Cartao onPress={() => router.push({ pathname: '/corrida/[corridaId]', params: { corridaId: c.corridaId } })}>
      <View style={{ gap: 2 }}>
        <Text style={tipo.nota}>{quando(c.inicioEm)}{c.origem === 'manual' ? ' · registrada à mão' : ''}</Text>
        <Text style={tipo.titulo} numberOfLines={2}>{c.titulo}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.m }}>
        <Metrica titulo="Distância" valor={km(c.distanciaM)} unidade="km" />
        <Metrica titulo="Ritmo" valor={ritmoMedio(c)} unidade="/km" />
        <Metrica titulo="Tempo" valor={tempo(c.duracaoSeg)} />
      </View>
      {percurso ? <Percurso percurso={percurso} altura={150} espessura={3} /> : null}
    </Cartao>
  );
}

export type AnotacoesCorrida = { titulo: string; esforco: number | undefined; nota: string };

export function CamposAnotacoes({ valor, onChange }: { valor: AnotacoesCorrida; onChange: (v: AnotacoesCorrida) => void }) {
  return (
    <>
      <View style={{ gap: espaco.s }}>
        <Text style={tipo.rotulo}>Nome</Text>
        <Campo accessibilityLabel="Nome da corrida" value={valor.titulo} onChangeText={(titulo) => onChange({ ...valor, titulo })} maxLength={80} />
      </View>
      <View style={{ gap: espaco.s }}>
        <Text style={tipo.rotulo}>Esforço (opcional)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
          {ESFORCOS.map(([n, nome]) => {
            const ativo = valor.esforco !== undefined && nomeEsforco(valor.esforco) === nome;
            return <Chip key={n} texto={nome} ativo={ativo} onPress={() => onChange({ ...valor, esforco: ativo ? undefined : n })} />;
          })}
        </View>
      </View>
      <View style={{ gap: espaco.s }}>
        <Text style={tipo.rotulo}>Anotação (opcional)</Text>
        <Campo accessibilityLabel="Anotação" value={valor.nota} onChangeText={(nota) => onChange({ ...valor, nota })} placeholder="Como foi?" maxLength={500} multiline style={{ minHeight: 88, paddingTop: 12, textAlignVertical: 'top' }} />
      </View>
    </>
  );
}

/** Só os campos preenchidos entram no evento. */
export const anotacoesParaEvento = (a: AnotacoesCorrida) => ({
  titulo: a.titulo.trim(),
  ...(a.esforco !== undefined ? { esforco: a.esforco } : {}),
  ...(a.nota.trim() ? { nota: a.nota.trim() } : {}),
});
