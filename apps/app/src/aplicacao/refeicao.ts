// Refeições no app: foto, pedido à IA (ADR-0021) e formatação. As contas ficam em @gym/domain.
import { EstimativaRefeicao, type PedidoEstimativa } from '@gym/contracts';
import type { TipoRefeicao } from '@gym/domain';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { fetchAutenticado } from '../infra/auth-client';

export const NOMES_REFEICAO: Record<TipoRefeicao, string> = { cafe: 'Café da manhã', almoco: 'Almoço', lanche: 'Lanche', jantar: 'Jantar', outro: 'Outra' };

export const kcal = (n: number) => `${Math.round(n).toLocaleString('pt-BR')} kcal`;

/** "150", "12,5" → número positivo; senão null. */
export function lerNumero(texto: string): number | null {
  const s = texto.trim().replace(',', '.');
  return /^\d{1,4}(\.\d{1,2})?$/.test(s) ? Number(s) : null;
}

export type Foto = { uri: string; base64: string };
const LADO_MAXIMO = 1024;

/** Abre a câmera ou a galeria. Devolve a foto reduzida e regravada, o que descarta local e demais metadados. */
export async function obterFoto(origem: 'camera' | 'galeria'): Promise<Foto | null> {
  // Na web o próprio navegador cuida da permissão ao abrir a câmera.
  if (origem === 'camera' && Platform.OS !== 'web' && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
    throw new Error('Permita o uso da câmera nas configurações do celular ou escolha uma foto da galeria.');
  const abrir = origem === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const r = await abrir({ mediaTypes: ['images'], quality: 1 });
  const foto = r.canceled ? undefined : r.assets[0];
  if (!foto) return null;
  const contexto = ImageManipulator.manipulate(foto.uri);
  if (Math.max(foto.width, foto.height) > LADO_MAXIMO) contexto.resize(foto.width >= foto.height ? { width: LADO_MAXIMO } : { height: LADO_MAXIMO });
  const salva = await (await contexto.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!salva.base64) throw new Error('Não foi possível ler a foto.');
  return { uri: salva.uri, base64: salva.base64.replace(/^data:[^,]*,/, '') };
}

export async function pedirEstimativa(pedido: PedidoEstimativa): Promise<EstimativaRefeicao> {
  const r = await fetchAutenticado('/api/ia/estimar-refeicao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido) });
  if (r.status === 401) throw new Error('Entre com sua conta para usar a IA.');
  if (r.status === 429) throw new Error('Muitos pedidos seguidos. Aguarde um minuto e tente de novo.');
  const corpo = (await r.json().catch(() => null)) as unknown;
  if (!r.ok) throw new Error((corpo as { erro?: string } | null)?.erro ?? `erro ${r.status}`);
  return EstimativaRefeicao.parse(corpo);
}
