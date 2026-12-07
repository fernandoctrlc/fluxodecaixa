import { CelulaProjecao, CenarioCambial, Indicador } from './types';

export const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export const MESES_ABREV = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

// Ano/mês (1..12) da data-base do cenário, sem depender de fuso horário.
function parseDataBase(dataBase: string): { ano: number; mes: number } {
  const [ano, mes] = dataBase.split('-').map(Number);
  return { ano, mes };
}

// Nº de meses entre a data-base e (ano, mes). Jan do ano seguinte à base = 1.
export function mesesDesdeBase(cenario: CenarioCambial, ano: number, mes: number): number {
  const base = parseDataBase(cenario.dataBase);
  return (ano - base.ano) * 12 + (mes - base.mes);
}

// Dólar projetado para um mês/ano: base corrigida pelo fator mensal composto.
export function dolarProjetado(cenario: CenarioCambial, ano: number, mes: number): number {
  const n = mesesDesdeBase(cenario, ano, mes);
  return cenario.dolarBase * Math.pow(cenario.fatorCorrecaoMensal, n);
}

// Preço em US$ por unidade de venda (cotação x fator de conversão).
export function precoUsdPorUnidadeVenda(indicador: Indicador): number {
  return indicador.precoUsd * indicador.fatorConversao;
}

// Preço projetado em R$ por unidade de venda.
export function precoBrl(
  indicador: Indicador,
  cenario: CenarioCambial,
  ano: number,
  mes: number,
): number {
  return precoUsdPorUnidadeVenda(indicador) * dolarProjetado(cenario, ano, mes);
}

export function anosProjetados(cenario: CenarioCambial): number[] {
  return Array.from({ length: cenario.anos }, (_, i) => cenario.anoInicial + i);
}

// Matriz completa (12 meses x N anos) para um indicador.
export function matrizProjecao(
  indicador: Indicador,
  cenario: CenarioCambial,
): CelulaProjecao[] {
  const celulas: CelulaProjecao[] = [];
  for (const ano of anosProjetados(cenario)) {
    for (let mes = 1; mes <= 12; mes++) {
      const dolar = dolarProjetado(cenario, ano, mes);
      celulas.push({
        ano,
        mes,
        dolar,
        precoBrl: precoUsdPorUnidadeVenda(indicador) * dolar,
      });
    }
  }
  return celulas;
}

// Curva mensal do dólar ao longo de todo o horizonte (para gráfico).
export function curvaDolar(cenario: CenarioCambial): { rotulo: string; ano: number; mes: number; dolar: number }[] {
  const pontos: { rotulo: string; ano: number; mes: number; dolar: number }[] = [];
  for (const ano of anosProjetados(cenario)) {
    for (let mes = 1; mes <= 12; mes++) {
      pontos.push({
        rotulo: `${MESES_ABREV[mes - 1]}/${String(ano).slice(2)}`,
        ano,
        mes,
        dolar: dolarProjetado(cenario, ano, mes),
      });
    }
  }
  return pontos;
}
