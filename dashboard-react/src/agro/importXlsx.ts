import * as XLSX from 'xlsx';
import { PontoHistorico } from './historicoSeed';
import { UnidadeVenda } from './types';

// Interpreta planilhas no layout "Tabela de preços corrigidos pelo dólar":
// linha de parâmetros (data-base, dólar, "correção", fator), bloco Dólar e
// blocos de commodities (nome | cotação US$ | descrição; depois anos e 12 meses).

export interface BlocoImportado {
  nome: string;
  descricao: string;
  cotacaoLabel: string; // "US$/sc", "US$/lb", "US$/@"
  precoUsdCotacao: number | null; // valor da 2ª coluna do cabeçalho (22, 0.76, 70.0079)
  unidadeVenda: UnidadeVenda;
  anos: number[];
  pontos: PontoHistorico[]; // [ano, mes, valorBRL]
}

export interface ParametrosCambio {
  dolarBase: number;
  fatorCorrecaoMensal: number;
  dataBase: string; // YYYY-MM-01
}

export interface ResultadoImport {
  cambio: ParametrosCambio | null;
  blocos: BlocoImportado[]; // commodities (exclui o bloco Dólar)
  dolar: PontoHistorico[]; // matriz do bloco Dólar
  avisos: string[];
}

export interface ParametrosIndicador {
  precoUsd: number;
  fatorConversao: number;
  unidadeCotacao: string;
}

type Celula = unknown;
type Linha = Celula[];

const MESES_NORM = [
  'janeiro',
  'fevereiro',
  'marco',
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

function normalizar(v: unknown): string {
  return String(v ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function ehNumero(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function ehAno(v: unknown): v is number {
  return ehNumero(v) && Number.isInteger(v) && v >= 1990 && v <= 2100;
}

function mesIndice(v: unknown): number {
  return MESES_NORM.indexOf(normalizar(v));
}

function parseDataBase(v: unknown): string | null {
  if (v instanceof Date) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-01`;
  }
  const s = String(v ?? '');
  const m = s.match(/(\d{4})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-01`;
  return null;
}

function derivarUnidadeVenda(descricao: string, cotacao: string): UnidadeVenda {
  const d = normalizar(descricao) + ' ' + normalizar(cotacao);
  if (d.includes('@') || d.includes(' arroba')) return '@';
  if (d.includes('/sc') || d.includes(' sc') || d.includes('saca')) return 'sc';
  if (d.includes('kg')) return 'kg';
  if (d.includes('ton')) return 'ton';
  return 'sc';
}

function derivarCotacaoLabel(raw: string): string {
  const r = normalizar(raw);
  if (r.includes('sc')) return 'US$/sc';
  if (r.includes('lp') || r.includes('lb')) return 'US$/lb';
  if (r.includes('@')) return 'US$/@';
  return 'US$';
}

// A coluna dos rótulos (meses / nomes de bloco) varia: o SheetJS descarta
// colunas vazias à esquerda em algumas planilhas. Detecta pela 1ª ocorrência
// de um nome de mês.
function acharColunaRotulo(rows: Linha[]): number {
  for (const linha of rows) {
    for (let c = 0; c < linha.length; c++) {
      if (mesIndice(linha[c]) >= 0) return c;
    }
  }
  return 1;
}

// Lê os anos de uma linha, a partir da coluna após o rótulo.
function lerAnos(linha: Linha, colRotulo: number): number[] {
  const anos: number[] = [];
  for (let c = colRotulo + 1; c < linha.length; c++) {
    if (ehAno(linha[c])) anos.push(linha[c] as number);
    else if (anos.length) break;
  }
  return anos;
}

function lerMeses(
  rows: Linha[],
  primeiroMes: number,
  anos: number[],
  colRotulo: number,
): PontoHistorico[] {
  const pontos: PontoHistorico[] = [];
  for (let m = 0; m < 12; m++) {
    const linha = rows[primeiroMes + m];
    if (!linha || mesIndice(linha[colRotulo]) !== m) break; // tolera blocos incompletos
    for (let j = 0; j < anos.length; j++) {
      const v = linha[colRotulo + 1 + j];
      if (ehNumero(v)) pontos.push([anos[j], m + 1, v]);
    }
  }
  return pontos;
}

// Núcleo puro: recebe a matriz de células e devolve o resultado estruturado.
export function interpretarPlanilha(rows: Linha[]): ResultadoImport {
  const avisos: string[] = [];
  let cambio: ParametrosCambio | null = null;
  const blocos: BlocoImportado[] = [];
  let dolar: PontoHistorico[] = [];

  // 1) Linha de parâmetros: contém "correção".
  for (const linha of rows) {
    const k = linha.findIndex((c) => normalizar(c) === 'correcao');
    if (k >= 0) {
      const dataBase = parseDataBase(linha.find((c) => c instanceof Date) ?? linha[1]);
      const dolarBase = Number(linha[k - 1]);
      const fator = Number(linha[k + 1]);
      if (dataBase && ehNumero(dolarBase) && ehNumero(fator)) {
        cambio = { dolarBase, fatorCorrecaoMensal: fator, dataBase };
      }
      break;
    }
  }
  if (!cambio) avisos.push('Não encontrei a linha de parâmetros (dólar base / correção).');

  // 2) Blocos.
  const col = acharColunaRotulo(rows);
  let i = 0;
  while (i < rows.length) {
    const linha = rows[i];
    const rotulo = linha?.[col];
    const rotuloNorm = normalizar(rotulo);
    const ehRotulo =
      typeof rotulo === 'string' && rotuloNorm && mesIndice(rotulo) < 0 && rotuloNorm !== 'correcao';

    if (!ehRotulo) {
      i++;
      continue;
    }

    if (rotuloNorm === 'dolar') {
      // Cabeçalho e anos na MESMA linha; meses logo abaixo.
      const anos = lerAnos(linha, col);
      dolar = lerMeses(rows, i + 1, anos, col);
      i += 1 + 12;
      continue;
    }

    // Commodity: rótulo + cotação + descrição; anos na linha seguinte.
    const cotacaoRaw = String(linha[col + 1] ?? '');
    const descricao = String(linha[col + 2] ?? linha[col + 1] ?? '');
    const linhaAnos = rows[i + 1] ?? [];
    const anos = lerAnos(linhaAnos, col);
    const precoUsdCotacao = ehNumero(linhaAnos[col]) ? (linhaAnos[col] as number) : null;
    const pontos = lerMeses(rows, i + 2, anos, col);

    blocos.push({
      nome: String(rotulo).trim(),
      descricao,
      cotacaoLabel: derivarCotacaoLabel(cotacaoRaw),
      precoUsdCotacao,
      unidadeVenda: derivarUnidadeVenda(descricao, cotacaoRaw),
      anos,
      pontos,
    });
    i += 2 + 12;
  }

  if (!blocos.length) avisos.push('Nenhum bloco de indicador reconhecido.');

  return { cambio, blocos, dolar, avisos };
}

// Dólar projetado por parâmetros importados (sem depender do cenário atual).
function dolarEm(p: ParametrosCambio, ano: number, mes: number): number {
  const [by, bm] = p.dataBase.split('-').map(Number);
  const n = (ano - by) * 12 + (mes - bm);
  return p.dolarBase * Math.pow(p.fatorCorrecaoMensal, n);
}

// Back-out dos parâmetros do indicador a partir das células de PROJEÇÃO
// (anos > ano-base), onde valorBRL = (precoUsd x fator) x dólar projetado.
export function derivarParametrosIndicador(
  bloco: BlocoImportado,
  cambio: ParametrosCambio,
): ParametrosIndicador | null {
  const baseAno = Number(cambio.dataBase.split('-')[0]);
  const cel = bloco.pontos.find(([ano]) => ano > baseAno);
  if (!cel) return null;
  const [ano, mes, valor] = cel;
  const usdVenda = valor / dolarEm(cambio, ano, mes);
  if (bloco.precoUsdCotacao && bloco.precoUsdCotacao !== 0) {
    return {
      precoUsd: bloco.precoUsdCotacao,
      fatorConversao: usdVenda / bloco.precoUsdCotacao,
      unidadeCotacao: bloco.cotacaoLabel,
    };
  }
  return { precoUsd: usdVenda, fatorConversao: 1, unidadeCotacao: bloco.cotacaoLabel };
}

// Pontos de HISTÓRICO real: células com ano <= ano-base.
export function historicoDoBloco(bloco: BlocoImportado, cambio: ParametrosCambio | null): PontoHistorico[] {
  const baseAno = cambio ? Number(cambio.dataBase.split('-')[0]) : new Date().getFullYear();
  return bloco.pontos.filter(([ano]) => ano <= baseAno);
}

// Wrapper de browser: lê um File .xlsx e devolve o resultado estruturado.
export async function lerArquivoXlsx(file: File): Promise<ResultadoImport> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Linha>(ws, {
    header: 1,
    defval: null,
    blankrows: true,
    raw: true,
  });
  return interpretarPlanilha(rows);
}
