// Gravação da corrida: números grandes, um botão por vez. Encerrar exige pausar antes (evita toque acidental).
import { compactarPercurso, registrarCorrida, ritmoAtual, tempoAtivoSeg, type Rastreio } from '@gym/domain';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { tempo } from '../../aplicacao/consultas';
import { useApp } from '../../aplicacao/contexto';
import { km, ritmo, tituloPadrao } from '../../aplicacao/corrida';
import { useRastreio, type SinalGps } from '../../aplicacao/rastreio';
import { Aviso, avisar, Botao, Cartao, Chip, confirmar, Tela, vibrar } from '../../ui/componentes';
import { anotacoesParaEvento, CamposAnotacoes, Metrica, type AnotacoesCorrida } from '../../ui/corrida';
import { Percurso } from '../../ui/percurso';
import { cores, espaco, tipo } from '../../ui/tema';

/** Só o app Android grava com a tela apagada (ADR-0020); no navegador o GPS para. */
const TELA_APAGADA = Platform.OS === 'android';

const sair = () => (router.canGoBack() ? router.back() : router.replace('/corrida'));

const SINAL: Record<SinalGps['estado'], [texto: string, cor: string]> = {
  procurando: ['Procurando sinal de GPS…', cores.alerta],
  ok: ['GPS com bom sinal', cores.sucesso],
  fraco: ['Sinal de GPS fraco: a distância só conta com sinal bom', cores.alerta],
  negado: ['Sem permissão para usar a localização', cores.erro],
  aproximado: ['A localização permitida é só a aproximada', cores.erro],
  indisponivel: ['GPS indisponível: confira se a localização está ligada', cores.erro],
};

export default function GravarCorrida() {
  const { pronto } = useApp();
  const { rastreio: r, sinal, recuperada, iniciar, pausar, retomar, encerrar } = useRastreio();
  const [finalizando, setFinalizando] = useState(false);
  const [agora, setAgora] = useState(Date.now());
  const gravando = r?.status === 'gravando';
  useEffect(() => {
    if (!gravando) return;
    const t = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(t);
  }, [gravando]);

  async function descartar() {
    if (!(await confirmar('Descartar corrida?', 'A distância e o percurso gravados serão perdidos.', 'Descartar'))) return;
    await encerrar();
    sair();
  }

  if (!r) {
    return (
      <Tela sobrelinha="Nova atividade" titulo="Pronto para correr?">
        <Stack.Screen options={{ title: '' }} />
        <Cartao>
          <Text style={tipo.apoio}>O Forja usa o GPS para medir distância e ritmo. Ao iniciar, permita o acesso à localização.</Text>
          {TELA_APAGADA ? (
            <Text style={tipo.apoio}>Pode bloquear o celular e correr: a gravação continua, com um aviso de corrida em andamento. Só não feche o Forja na lista de apps recentes.</Text>
          ) : (
            <Text style={tipo.apoio}>Deixe esta tela aberta durante a corrida: ela fica acesa sozinha. Se você bloquear o celular ou trocar de app, o GPS para e o trecho entra como linha reta quando você voltar. No aplicativo Android do Forja dá para gravar com a tela apagada.</Text>
          )}
          <Botao titulo="Iniciar" icone="play" desabilitado={!pronto} onPress={() => { vibrar('sucesso'); setAgora(Date.now()); iniciar(); }} />
        </Cartao>
        {TELA_APAGADA ? (
          <Cartao>
            <Text style={tipo.subtitulo}>A gravação parou com a tela apagada?</Text>
            <Text style={tipo.apoio}>Alguns celulares fecham apps para poupar bateria. Nas configurações do Forja, em Bateria, escolha “Sem restrições”.</Text>
            <Botao compacto variante="secundario" titulo="Abrir configurações do Forja" icone="settings-outline" onPress={() => Linking.openSettings()} />
          </Cartao>
        ) : null}
        <Botao variante="secundario" titulo="Corri na esteira: registrar à mão" onPress={() => router.replace('/corrida/manual')} />
      </Tela>
    );
  }

  if (finalizando) return <Finalizar rastreio={r} onVoltar={() => setFinalizando(false)} onDescartar={descartar} onSalva={encerrar} />;

  const ativo = tempoAtivoSeg(r, Math.max(agora, r.retomadaEmMs ?? 0));
  const [textoSinal, corSinal] = SINAL[sinal.estado];
  return (
    <Tela>
      <Stack.Screen options={{ title: gravando ? 'Gravando' : 'Pausada' }} />
      {recuperada ? <Aviso tom="alerta" texto="Esta corrida foi interrompida. Continue de onde parou ou encerre para salvar." /> : null}
      <Cartao style={{ alignItems: 'center', paddingVertical: espaco.xxl, gap: espaco.xl }}>
        <View style={{ alignItems: 'center' }}>
          <Text style={[tipo.numeroGrande, { fontSize: 84, lineHeight: 96 }]} adjustsFontSizeToFit numberOfLines={1}>{km(r.distanciaM)}</Text>
          <Text style={tipo.rotulo}>quilômetros</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.m, alignSelf: 'stretch' }}>
          <Metrica titulo="Tempo" valor={tempo(ativo)} />
          <Metrica titulo="Ritmo agora" valor={gravando ? ritmo(ritmoAtual(r, agora)) : '–:––'} unidade="/km" />
          <Metrica titulo="Ritmo médio" valor={ritmo(r.distanciaM >= 50 ? (ativo / r.distanciaM) * 1000 : undefined)} unidade="/km" />
        </View>
      </Cartao>
      {gravando ? (
        <View role="status" style={{ flexDirection: 'row', alignItems: 'center', gap: espaco.s }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: corSinal }} />
          <Text style={[tipo.nota, { flex: 1 }]}>{textoSinal}{sinal.precisaoM !== undefined && (sinal.estado === 'ok' || sinal.estado === 'fraco') ? ` (±${Math.round(sinal.precisaoM)} m)` : ''}</Text>
        </View>
      ) : null}
      {gravando && (sinal.estado === 'negado' || sinal.estado === 'aproximado') ? <Aviso texto={`Libere a localização ${sinal.estado === 'aproximado' ? 'precisa ' : ''}para o Forja nas configurações ${TELA_APAGADA ? 'do celular' : 'do navegador ou do celular'}, pause e continue. O tempo segue contando.`} /> : null}
      {gravando ? (
        <Botao titulo="Pausar" icone="pause" onPress={pausar} style={{ minHeight: 64 }} />
      ) : (
        <>
          <Botao titulo="Continuar" icone="play" onPress={() => { setAgora(Date.now()); retomar(); }} style={{ minHeight: 64 }} />
          <Botao variante="secundario" titulo="Encerrar corrida" icone="flag" onPress={() => setFinalizando(true)} />
        </>
      )}
      {r.trechos.some((t) => t.length > 1) ? <Percurso percurso={r.trechos} altura={200} /> : null}
    </Tela>
  );
}

function Finalizar({ rastreio: r, onVoltar, onDescartar, onSalva }: { rastreio: Rastreio; onVoltar: () => void; onDescartar: () => void; onSalva: () => Promise<void> }) {
  const { estado, executar } = useApp();
  const [anotacoes, setAnotacoes] = useState<AnotacoesCorrida>({ titulo: tituloPadrao(new Date(r.inicioEm)), esforco: undefined, nota: '' });
  const [guardarPercurso, setGuardarPercurso] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const distanciaM = Math.round(r.distanciaM);
  const duracaoSeg = Math.round(r.ativoAntesSeg);
  const percurso = compactarPercurso(r.trechos);
  const semDistancia = distanciaM < 1;

  async function salvar() {
    if (salvando) return;
    setSalvando(true);
    try {
      const erro = await executar(registrarCorrida(estado.corrida, {
        corridaId: r.corridaId, origem: 'gps', inicioEm: r.inicioEm, distanciaM, duracaoSeg,
        ...(guardarPercurso && percurso.length ? { percurso } : {}),
        ...anotacoesParaEvento(anotacoes),
      }, new Date()));
      if (erro) return avisar('Não foi possível salvar', erro);
      vibrar('sucesso');
      router.replace({ pathname: '/corrida/[corridaId]', params: { corridaId: r.corridaId } });
      await onSalva();
    } catch (e) {
      avisar('Não foi possível salvar', e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Tela sobrelinha="Encerrar" titulo="Salvar corrida">
      <Stack.Screen options={{ title: '' }} />
      <Cartao style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Metrica titulo="Distância" valor={km(distanciaM)} unidade="km" />
        <Metrica titulo="Tempo" valor={tempo(duracaoSeg)} />
        <Metrica titulo="Ritmo" valor={ritmo(distanciaM ? (duracaoSeg / distanciaM) * 1000 : undefined)} unidade="/km" />
      </Cartao>
      {semDistancia ? <Aviso tom="alerta" texto="O GPS não mediu distância. Volte e continue a corrida, ou descarte e registre à mão." /> : null}
      <Cartao style={{ gap: espaco.l }}>
        <CamposAnotacoes valor={anotacoes} onChange={setAnotacoes} />
        {percurso.length ? (
          <View style={{ gap: espaco.s }}>
            <Text style={tipo.rotulo}>Percurso</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s }}>
              <Chip texto="Salvar percurso" ativo={guardarPercurso} onPress={() => setGuardarPercurso(true)} />
              <Chip texto="Só distância e tempo" ativo={!guardarPercurso} onPress={() => setGuardarPercurso(false)} />
            </View>
            <Text style={tipo.nota}>O percurso mostra por onde você correu e permite ver parciais por km e recordes. Fica só na sua conta.</Text>
          </View>
        ) : null}
      </Cartao>
      <Botao titulo="Salvar" icone="checkmark" desabilitado={semDistancia || salvando} onPress={salvar} />
      <Botao variante="secundario" titulo="Voltar para a corrida" onPress={onVoltar} />
      <Botao variante="perigo" titulo="Descartar corrida" icone="trash-outline" onPress={onDescartar} />
    </Tela>
  );
}
