// Porta para o GPS. Três caminhos:
// - Android: serviço em primeiro plano (ADR-0020), que continua com a tela apagada;
// - web: API do navegador, com a tela mantida acesa. O expo-location de lá ignora a alta precisão e engole os erros
//   do watchPosition (permissão negada pareceria "procurando sinal" para sempre);
// - iOS: só com o app aberto.
import type { LeituraGps } from '@gym/domain';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { PermissionsAndroid, Platform } from 'react-native';
import { cores } from '../ui/tema';

export type ErroGps = 'negado' | 'aproximado' | 'indisponivel';
type AoLer = (l: LeituraGps, lidaEmMs: number) => void;
type AoFalhar = (e: ErroGps) => void;

const TAREFA = 'forja-corrida';
const ANDROID = Platform.OS === 'android';
let ouvinte: { aoLer: AoLer; aoFalhar: AoFalhar } | null = null;

const entregar = (l: Location.LocationObject, aoLer: AoLer) =>
  aoLer({ lat: l.coords.latitude, lon: l.coords.longitude, precisaoM: l.coords.accuracy, alt: l.coords.altitude }, l.timestamp);

// Definida ao carregar o módulo: o Android entrega as posições a esta tarefa, com a tela acesa ou apagada.
if (ANDROID)
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TAREFA, async ({ data, error }) => {
    if (error) return ouvinte?.aoFalhar('indisponivel');
    for (const l of [...(data?.locations ?? [])].sort((a, b) => a.timestamp - b.timestamp)) if (ouvinte) entregar(l, ouvinte.aoLer);
  });

// Ligar e desligar são assíncronos: em fila, "pausar" seguido de "continuar" não termina desligado.
let fila: Promise<unknown> = Promise.resolve();
const enfileirar = <T,>(fn: () => Promise<T>): Promise<T> => {
  const p = fila.then(fn, fn);
  fila = p.catch(() => undefined);
  return p;
};
/** O Android só aceita iniciar o serviço com o app em primeiro plano, e isso demora um instante após o diálogo de permissão. */
const ligar = async (opcoes: Location.LocationTaskOptions, tentativas = 5): Promise<void> => {
  try {
    await Location.startLocationUpdatesAsync(TAREFA, opcoes);
  } catch (e) {
    if (tentativas <= 1) throw e;
    await new Promise((ok) => setTimeout(ok, 400));
    return ligar(opcoes, tentativas - 1);
  }
};
const desligar = async () => {
  if (await Location.hasStartedLocationUpdatesAsync(TAREFA)) await Location.stopLocationUpdatesAsync(TAREFA);
};

/** Desliga um GPS que ficou ativo de uma execução anterior do app. */
export function encerrarGravacaoOrfa(): void {
  if (ANDROID) enfileirar(async () => { if (!ouvinte) await desligar(); }).catch(() => undefined);
}

/** Pede permissão e acompanha a posição. Devolve a função que para de acompanhar. */
export async function acompanharPosicao(aoLer: AoLer, aoFalhar: AoFalhar): Promise<() => void> {
  const nada = () => undefined;
  if (Platform.OS === 'web') {
    if (!('geolocation' in navigator)) {
      aoFalhar('indisponivel');
      return nada;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords: c }) => aoLer({ lat: c.latitude, lon: c.longitude, precisaoM: c.accuracy, alt: c.altitude }, Date.now()),
      (e) => aoFalhar(e.code === e.PERMISSION_DENIED ? 'negado' : 'indisponivel'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }

  try {
    const permissao = await Location.requestForegroundPermissionsAsync();
    if (!permissao.granted || permissao.android?.accuracy === 'coarse') {
      aoFalhar(permissao.granted ? 'aproximado' : 'negado');
      return nada;
    }
    if (!(await Location.hasServicesEnabledAsync())) {
      aoFalhar('indisponivel');
      return nada;
    }
    if (!ANDROID) {
      const sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 }, (l) => entregar(l, aoLer), () => aoFalhar('indisponivel'));
      return () => sub.remove();
    }
    // Android 13+: sem esta permissão a gravação funciona, mas o aviso não aparece na barra.
    if (Number(Platform.Version) >= 33) await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS').catch(nada);
    const meu = { aoLer, aoFalhar };
    ouvinte = meu;
    await enfileirar(() =>
      ligar({
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 0,
        deferredUpdatesInterval: 3000, // tela apagada: entrega em pequenos lotes, sem perder pontos
        foregroundService: {
          notificationTitle: 'Corrida em andamento',
          notificationBody: 'O Forja está gravando distância e ritmo. Toque para abrir.',
          notificationColor: cores.acento,
          killServiceOnDestroy: true,
        },
      }),
    );
    return () => {
      if (ouvinte === meu) ouvinte = null;
      enfileirar(async () => { if (!ouvinte) await desligar(); }).catch(nada);
    };
  } catch {
    ouvinte = null;
    aoFalhar('indisponivel');
    return nada;
  }
}

/** Na web, com a tela apagada o GPS para: mantém acesa (se o aparelho permitir). No Android ela pode apagar. */
export const manterTelaLigada = () => (ANDROID ? Promise.resolve() : activateKeepAwakeAsync('corrida').catch(() => undefined));
export const liberarTela = () => (ANDROID ? Promise.resolve() : deactivateKeepAwake('corrida').catch(() => undefined));
