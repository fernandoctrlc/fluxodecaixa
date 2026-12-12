import React, { createContext, useContext, useEffect, useState } from 'react';
import { CenarioCambial, Indicador } from './types';
import { cenarioSeed, indicadoresSeed } from './seed';
import { historicoSeed, PontoHistorico } from './historicoSeed';

const STORAGE_KEY = 'agro-store-v2';

interface AgroState {
  indicadores: Indicador[];
  cenario: CenarioCambial;
  historico: Record<string, PontoHistorico[]>;
}

// Carga de importação do Excel, aplicada atomicamente.
export interface ImportPayload {
  cambio?: { dolarBase: number; fatorCorrecaoMensal: number; dataBase: string };
  // Upsert por nome: atualiza o indicador existente (merge) ou cria um novo.
  upserts?: { nome: string; patch: Partial<Omit<Indicador, 'id'>> }[];
  // Séries de histórico ancoradas pelo nome do indicador.
  historicoPorNome?: { nome: string; pontos: PontoHistorico[] }[];
}

interface AgroContextValue extends AgroState {
  addIndicador: (ind: Omit<Indicador, 'id'>) => void;
  updateIndicador: (id: string, patch: Partial<Indicador>) => void;
  removeIndicador: (id: string) => void;
  setCenario: (patch: Partial<CenarioCambial>) => void;
  // Substitui (por indicador) as séries de histórico informadas, mantendo as demais.
  substituirHistorico: (map: Record<string, PontoHistorico[]>) => void;
  aplicarImport: (payload: ImportPayload) => void;
  resetTudo: () => void;
}

function normNome(v: string): string {
  return v
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

const INDICADOR_PADRAO: Omit<Indicador, 'id' | 'nome'> = {
  unidadeVenda: 'sc',
  unidadeCotacao: 'US$',
  precoUsd: 0,
  fatorConversao: 1,
  praca: '',
  ativo: true,
};

const AgroContext = createContext<AgroContextValue | null>(null);

function carregar(): AgroState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AgroState>;
        if (parsed.indicadores && parsed.cenario) {
          return {
            indicadores: parsed.indicadores,
            cenario: parsed.cenario,
            historico: parsed.historico ?? historicoSeed,
          };
        }
      }
    } catch {
      // ignora storage corrompido e cai no seed
    }
  }
  return { indicadores: indicadoresSeed, cenario: cenarioSeed, historico: historicoSeed };
}

function novoId(nome: string): string {
  const base = nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${base || 'indicador'}-${Date.now().toString(36)}`;
}

export const AgroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AgroState>(carregar);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage indisponível: estado segue só em memória
    }
  }, [state]);

  const value: AgroContextValue = {
    ...state,
    addIndicador: (ind) =>
      setState((s) => ({ ...s, indicadores: [...s.indicadores, { ...ind, id: novoId(ind.nome) }] })),
    updateIndicador: (id, patch) =>
      setState((s) => ({
        ...s,
        indicadores: s.indicadores.map((i) => (i.id === id ? { ...i, ...patch } : i)),
      })),
    removeIndicador: (id) =>
      setState((s) => ({ ...s, indicadores: s.indicadores.filter((i) => i.id !== id) })),
    setCenario: (patch) => setState((s) => ({ ...s, cenario: { ...s.cenario, ...patch } })),
    substituirHistorico: (map) =>
      setState((s) => ({ ...s, historico: { ...s.historico, ...map } })),
    aplicarImport: (p) =>
      setState((s) => {
        let indicadores = s.indicadores;
        let cenario = s.cenario;
        const historico = { ...s.historico };
        if (p.cambio) cenario = { ...cenario, ...p.cambio };

        const idPorNome = new Map<string, string>(
          indicadores.map((i) => [normNome(i.nome), i.id]),
        );

        for (const u of p.upserts ?? []) {
          const chave = normNome(u.nome);
          const existente = idPorNome.get(chave);
          if (existente) {
            indicadores = indicadores.map((i) =>
              i.id === existente ? { ...i, ...u.patch } : i,
            );
          } else {
            const id = novoId(u.nome);
            indicadores = [...indicadores, { ...INDICADOR_PADRAO, nome: u.nome, ...u.patch, id }];
            idPorNome.set(chave, id);
          }
        }

        for (const h of p.historicoPorNome ?? []) {
          const chave = normNome(h.nome);
          let id = idPorNome.get(chave);
          if (!id) {
            id = novoId(h.nome);
            indicadores = [...indicadores, { ...INDICADOR_PADRAO, nome: h.nome, id }];
            idPorNome.set(chave, id);
          }
          historico[id] = h.pontos;
        }

        return { indicadores, cenario, historico };
      }),
    resetTudo: () =>
      setState({ indicadores: indicadoresSeed, cenario: cenarioSeed, historico: historicoSeed }),
  };

  return <AgroContext.Provider value={value}>{children}</AgroContext.Provider>;
};

export function useAgro(): AgroContextValue {
  const ctx = useContext(AgroContext);
  if (!ctx) throw new Error('useAgro deve ser usado dentro de <AgroProvider>');
  return ctx;
}
