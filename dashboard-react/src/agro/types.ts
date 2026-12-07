// Modelo de dados do módulo de cenários de preços agro.
// Fase 1: estado em memória (persistido em localStorage); sem backend ainda.

export type UnidadeVenda = 'sc' | '@' | 'kg' | 'ton' | 'lb';

export interface Indicador {
  id: string;
  nome: string; // Soja, Algodão, Boi...
  unidadeVenda: UnidadeVenda; // unidade em que o preço final é expresso (R$/unidade)
  unidadeCotacao: string; // rótulo da cotação em US$ (ex.: "US$/sc", "US$/lb", "US$/@")
  precoUsd: number; // preço na unidade de cotação (ex.: 0,76 para algodão em US$/lb)
  // Quantas unidades de cotação equivalem a 1 unidade de venda.
  // soja: US$/sc -> vende por sc  => 1
  // algodão: US$/lb -> vende por @ => 33,069 (lb por @)
  // boi: US$/@ -> vende por @      => 1
  fatorConversao: number;
  praca: string; // praça de retirada/referência (ex.: Montividiu)
  ativo: boolean;
}

// Cenário cambial: projeta o dólar mês a mês a partir de uma taxa base
// corrigida por um fator mensal, igual à planilha de referência.
export interface CenarioCambial {
  id: string;
  nome: string;
  dolarBase: number; // ex.: 5,5708
  dataBase: string; // 'YYYY-MM-01' (mês/ano da taxa base)
  fatorCorrecaoMensal: number; // ex.: 1,0058
  anoInicial: number; // primeiro ano projetado (ex.: 2027)
  anos: number; // quantidade de anos projetados (ex.: 6 => 2027..2032)
}

// Uma célula da matriz de projeção (um indicador, um mês/ano).
export interface CelulaProjecao {
  ano: number;
  mes: number; // 1..12
  dolar: number;
  precoBrl: number;
}
