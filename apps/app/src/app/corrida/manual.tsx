// Corrida registrada à mão: esteira, relógio de outra marca, ou o celular ficou em casa.
import { registrarCorrida } from '@gym/domain';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useApp } from '../../aplicacao/contexto';
import { lerData, lerKm, lerTempo, ritmoMedio } from '../../aplicacao/corrida';
import { novoId } from '../../aplicacao/motor';
import { Aviso, Botao, Campo, Cartao, Tela } from '../../ui/componentes';
import { anotacoesParaEvento, CamposAnotacoes, type AnotacoesCorrida } from '../../ui/corrida';
import { espaco, tipo } from '../../ui/tema';

export default function CorridaManual() {
  const { estado, executar } = useApp();
  const [corridaId] = useState(novoId); // fixo: tocar duas vezes em salvar não duplica
  const [distancia, setDistancia] = useState('');
  const [duracao, setDuracao] = useState('');
  const [data, setData] = useState(() => new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }));
  const [anotacoes, setAnotacoes] = useState<AnotacoesCorrida>({ titulo: 'Corrida', esforco: undefined, nota: '' });
  const [erro, setErro] = useState<string | null>(null);
  const distanciaM = lerKm(distancia);
  const duracaoSeg = lerTempo(duracao);

  async function salvar() {
    const agora = new Date();
    const inicio = lerData(data, agora);
    if (!distanciaM) return setErro('Informe a distância em km, por exemplo 5,2.');
    if (!duracaoSeg) return setErro('Informe o tempo, por exemplo 28:30 ou 1:05:20.');
    if (!inicio) return setErro('Informe a data no formato dia/mês/ano, por exemplo 29/12/2026.');
    const e = await executar(registrarCorrida(estado.corrida, { corridaId, origem: 'manual', inicioEm: inicio.toISOString(), distanciaM, duracaoSeg, ...anotacoesParaEvento(anotacoes) }, agora));
    if (e) return setErro(e.charAt(0).toUpperCase() + e.slice(1) + '.');
    router.replace({ pathname: '/corrida/[corridaId]', params: { corridaId } });
  }

  return (
    <Tela sobrelinha="Nova atividade" titulo="Registrar corrida">
      <Stack.Screen options={{ title: '' }} />
      <Cartao style={{ gap: espaco.l }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.m }}>
          <View style={{ flexGrow: 1, flexBasis: 130, gap: espaco.s }}>
            <Text style={tipo.rotulo}>Distância (km)</Text>
            <Campo accessibilityLabel="Distância em quilômetros" value={distancia} onChangeText={setDistancia} placeholder="5,2" inputMode="decimal" />
          </View>
          <View style={{ flexGrow: 1, flexBasis: 130, gap: espaco.s }}>
            <Text style={tipo.rotulo}>Tempo (min:seg)</Text>
            <Campo accessibilityLabel="Tempo" value={duracao} onChangeText={setDuracao} placeholder="28:30" />
          </View>
          <View style={{ flexGrow: 1, flexBasis: 130, gap: espaco.s }}>
            <Text style={tipo.rotulo}>Data</Text>
            <Campo accessibilityLabel="Data" value={data} onChangeText={setData} placeholder="29/12/2026" />
          </View>
        </View>
        {distanciaM && duracaoSeg ? <Text style={tipo.apoio}>Ritmo médio: {ritmoMedio({ distanciaM, duracaoSeg })} /km</Text> : null}
        <CamposAnotacoes valor={anotacoes} onChange={setAnotacoes} />
      </Cartao>
      {erro ? <Aviso texto={erro} /> : null}
      <Botao titulo="Salvar corrida" icone="checkmark" onPress={salvar} />
    </Tela>
  );
}
