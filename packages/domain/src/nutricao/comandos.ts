import { aceitar, recusar, type Decisao } from '../comum/index';
import { MAX_ITENS_REFEICAO, type EstadoNutricao, type EventoNutricao, type MetaNutricao, type Refeicao } from './modelo';

type D = Decisao<EventoNutricao>;

/** Registra uma refeição nova ou substitui a que já existe. */
export function salvarRefeicao(e: EstadoNutricao, r: Refeicao, agora: Date): D {
  if (!r.itens.length) return recusar('adicione pelo menos um alimento');
  if (r.itens.length > MAX_ITENS_REFEICAO) return recusar(`são no máximo ${MAX_ITENS_REFEICAO} alimentos por refeição`);
  const semPeso = r.itens.find((i) => !(i.gramas > 0 && i.gramas <= 5000));
  if (semPeso) return recusar(`confira o peso de "${semPeso.nome}"`);
  if (Date.parse(r.em) > agora.getTime()) return recusar('a data da refeição está no futuro');
  return aceitar({ type: e.refeicoes[r.refeicaoId] ? 'RefeicaoEditada' : 'RefeicaoRegistrada', payload: r });
}

export function excluirRefeicao(e: EstadoNutricao, refeicaoId: string): D {
  return e.refeicoes[refeicaoId] ? aceitar({ type: 'RefeicaoExcluida', payload: { refeicaoId } }) : recusar('refeição não encontrada');
}

export function definirMetaNutricao(m: MetaNutricao): D {
  const ok = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
  return ok(m.kcalPorDia, 10_000) && ok(m.proteinaPorDiaG, 500) ? aceitar({ type: 'MetaNutricaoDefinida', payload: m }) : recusar('meta inválida');
}
