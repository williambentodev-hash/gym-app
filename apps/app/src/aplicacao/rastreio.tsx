// Corrida em gravação: vive acima das telas, então navegar pelo app não interrompe. Um rascunho local é salvo a cada
// poucos segundos; se o app fechar no meio, a corrida volta pausada, com tudo até o último salvamento.
import {
  codificarTrecho, decodificarTrecho, iniciarRastreio, pausarRastreio, registrarLeitura, retomarRastreio, type Rastreio,
} from '@gym/domain';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { acompanharPosicao, encerrarGravacaoOrfa, liberarTela, manterTelaLigada, type ErroGps } from '../infra/gps';
import { useApp } from './contexto';
import { novoId } from './motor';

const CHAVE = 'corrida';
const SALVAR_A_CADA_MS = 5000;

export type SinalGps = { estado: 'procurando' | 'ok' | 'fraco' | ErroGps; precisaoM?: number };

type Contexto = {
  rastreio: Rastreio | null;
  sinal: SinalGps;
  recuperada: boolean;
  iniciar: () => void;
  pausar: () => void;
  retomar: () => void;
  /** Depois de salvar ou descartar. */
  encerrar: () => Promise<void>;
};

const Ctx = createContext<Contexto | null>(null);

export function useRastreio(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error('useRastreio fora do RastreioProvider');
  return c;
}

/** O rascunho guarda sempre a versão PAUSADA no instante do salvamento: o tempo com o app fechado não conta. */
const serializar = (r: Rastreio): string => JSON.stringify({ ...pausarRastreio(r, Date.now()), trechos: r.trechos.map(codificarTrecho) });

function restaurar(texto: string | undefined): Rastreio | null {
  if (!texto) return null;
  try {
    const r = JSON.parse(texto) as Omit<Rastreio, 'trechos'> & { trechos: string[] };
    return { ...r, trechos: r.trechos.map(decodificarTrecho) };
  } catch {
    return null;
  }
}

export function RastreioProvider({ children }: { children: ReactNode }) {
  const { pronto, rascunhos } = useApp();
  const [rastreio, setRastreio] = useState<Rastreio | null>(null);
  const [recuperada, setRecuperada] = useState(false);
  const [sinal, setSinal] = useState<SinalGps>({ estado: 'procurando' });
  const atual = useRef<Rastreio | null>(null);

  const mudar = useCallback((r: Rastreio | null) => {
    atual.current = r;
    setRastreio(r);
  }, []);
  const salvoEm = useRef(0);
  const salvar = useCallback((r: Rastreio | null) => {
    salvoEm.current = Date.now();
    return rascunhos.gravar(CHAVE, r ? serializar(r) : '').catch(() => undefined);
  }, [rascunhos]);

  // O sistema pode ter fechado o app no meio de uma corrida e deixado o GPS ligado.
  useEffect(() => { encerrarGravacaoOrfa(); }, []);

  useEffect(() => {
    if (!pronto) return;
    rascunhos.ler(CHAVE).then((texto) => {
      const r = restaurar(texto);
      if (!r || atual.current) return;
      mudar(r);
      setRecuperada(true);
    }).catch(() => undefined);
  }, [pronto, rascunhos, mudar]);

  const gravando = rastreio?.status === 'gravando';
  useEffect(() => {
    if (!gravando) return;
    let parar: (() => void) | null = null;
    let encerrado = false;
    setSinal({ estado: 'procurando' });
    acompanharPosicao(
      (l, lidaEmMs) => {
        if (encerrado || !atual.current) return;
        setSinal({ estado: (l.precisaoM ?? 99) <= 35 ? 'ok' : 'fraco', ...(l.precisaoM === null ? {} : { precisaoM: l.precisaoM }) });
        const novo = registrarLeitura(atual.current, l, lidaEmMs);
        if (novo !== atual.current) mudar(novo);
        // Com a tela apagada o setInterval pode parar; a leitura do GPS continua chegando.
        if (Date.now() - salvoEm.current >= SALVAR_A_CADA_MS) salvar(atual.current);
      },
      (estado) => { if (!encerrado) setSinal({ estado }); },
    ).then((p) => { if (encerrado) p(); else parar = p; });
    manterTelaLigada();
    const relogio = setInterval(() => salvar(atual.current), SALVAR_A_CADA_MS);
    // O navegador solta a trava de tela quando a aba some; pede de novo ao voltar e salva ao sair.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') manterTelaLigada(); else salvar(atual.current); });
    return () => {
      encerrado = true;
      parar?.();
      clearInterval(relogio);
      sub.remove();
      liberarTela();
    };
  }, [gravando, mudar, salvar]);

  const aplicar = useCallback((fn: (r: Rastreio, agora: number) => Rastreio) => {
    if (!atual.current) return;
    mudar(fn(atual.current, Date.now()));
    salvar(atual.current);
  }, [mudar, salvar]);

  const valor = useMemo<Contexto>(() => ({
    rastreio, sinal, recuperada,
    iniciar: () => {
      if (atual.current) return;
      setRecuperada(false);
      mudar(iniciarRastreio(novoId(), Date.now()));
      salvar(atual.current);
    },
    pausar: () => aplicar(pausarRastreio),
    retomar: () => { setRecuperada(false); aplicar(retomarRastreio); },
    encerrar: async () => { mudar(null); setRecuperada(false); await salvar(null); },
  }), [rastreio, sinal, recuperada, mudar, salvar, aplicar]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
