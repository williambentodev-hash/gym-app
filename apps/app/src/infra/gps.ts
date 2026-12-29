// Porta para o GPS e a tela ligada. Na web usa o navegador direto: o expo-location de lá ignora a alta precisão
// e engole os erros do watchPosition (permissão negada pareceria "procurando sinal" para sempre).
import type { LeituraGps } from '@gym/domain';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type ErroGps = 'negado' | 'indisponivel';

/** Pede permissão e acompanha a posição. Devolve a função que para de acompanhar. */
export async function acompanharPosicao(aoLer: (l: LeituraGps) => void, aoFalhar: (e: ErroGps) => void): Promise<() => void> {
  if (Platform.OS === 'web') {
    if (!('geolocation' in navigator)) {
      aoFalhar('indisponivel');
      return () => undefined;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords: c }) => aoLer({ lat: c.latitude, lon: c.longitude, precisaoM: c.accuracy, alt: c.altitude }),
      (e) => aoFalhar(e.code === e.PERMISSION_DENIED ? 'negado' : 'indisponivel'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) {
    aoFalhar('negado');
    return () => undefined;
  }
  try {
    const sub = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
      ({ coords: c }) => aoLer({ lat: c.latitude, lon: c.longitude, precisaoM: c.accuracy, alt: c.altitude }),
      () => aoFalhar('indisponivel'),
    );
    return () => sub.remove();
  } catch {
    aoFalhar('indisponivel');
    return () => undefined;
  }
}

/** Com a tela apagada o navegador para o GPS: mantém a tela ligada durante a corrida (se o aparelho permitir). */
export const manterTelaLigada = () => activateKeepAwakeAsync('corrida').catch(() => undefined);
export const liberarTela = () => deactivateKeepAwake('corrida').catch(() => undefined);
