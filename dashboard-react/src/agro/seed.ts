import { CenarioCambial, Indicador } from './types';

// Dados semente extraídos da planilha "Tabela de preços corrigidos pelo dólar.xlsx".
// Validado: dólarBase x fator^n reproduz toda a planilha (erro ~1e-13).

export const cenarioSeed: CenarioCambial = {
  id: 'cenario-base',
  nome: 'Cenário base (planilha)',
  dolarBase: 5.5708,
  dataBase: '2026-12-01',
  fatorCorrecaoMensal: 1.0058,
  anoInicial: 2027,
  anos: 6, // 2027..2032
};

export const indicadoresSeed: Indicador[] = [
  {
    id: 'soja',
    nome: 'Soja',
    unidadeVenda: 'sc',
    unidadeCotacao: 'US$/sc',
    precoUsd: 22,
    fatorConversao: 1,
    praca: 'Montividiu',
    ativo: true,
  },
  {
    id: 'algodao',
    nome: 'Algodão',
    unidadeVenda: '@',
    unidadeCotacao: 'US$/lb',
    precoUsd: 0.76,
    fatorConversao: 33.069, // libras por arroba (back-out exato da planilha)
    praca: 'Montividiu',
    ativo: true,
  },
  {
    id: 'boi',
    nome: 'Boi',
    unidadeVenda: '@',
    unidadeCotacao: 'US$/@',
    precoUsd: 70.00789832699074,
    fatorConversao: 1,
    praca: 'Barra do Garças',
    ativo: true,
  },
];
