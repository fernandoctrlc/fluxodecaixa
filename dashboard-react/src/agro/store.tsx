import React, { createContext, useContext, useEffect, useState } from 'react';
import { CenarioCambial, Indicador } from './types';
import { cenarioSeed, indicadoresSeed } from './seed';

const STORAGE_KEY = 'agro-store-v1';

interface AgroState {
  indicadores: Indicador[];
  cenario: CenarioCambial;
}

interface AgroContextValue extends AgroState {
  addIndicador: (ind: Omit<Indicador, 'id'>) => void;
  updateIndicador: (id: string, patch: Partial<Indicador>) => void;
  removeIndicador: (id: string) => void;
  setCenario: (patch: Partial<CenarioCambial>) => void;
  resetTudo: () => void;
}

const AgroContext = createContext<AgroContextValue | null>(null);

function carregar(): AgroState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AgroState>;
        if (parsed.indicadores && parsed.cenario) {
          return { indicadores: parsed.indicadores, cenario: parsed.cenario };
        }
      }
    } catch {
      // ignora storage corrompido e cai no seed
    }
  }
  return { indicadores: indicadoresSeed, cenario: cenarioSeed };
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
    resetTudo: () => setState({ indicadores: indicadoresSeed, cenario: cenarioSeed }),
  };

  return <AgroContext.Provider value={value}>{children}</AgroContext.Provider>;
};

export function useAgro(): AgroContextValue {
  const ctx = useContext(AgroContext);
  if (!ctx) throw new Error('useAgro deve ser usado dentro de <AgroProvider>');
  return ctx;
}
