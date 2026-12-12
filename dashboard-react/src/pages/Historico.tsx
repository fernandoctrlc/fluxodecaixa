import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/ui/Layout';
import { Card, KPICard } from '../components/ui/Card';
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';
import { useAgro } from '../agro/store';
import { PontoHistorico } from '../agro/historicoSeed';
import { MESES_ABREV, anosProjetados, precoBrl } from '../agro/projection';
import { formatBRL, formatNum } from '../agro/format';

const HIST_INICIO = 2000;

function mapaHistorico(serie: PontoHistorico[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const [ano, mes, preco] of serie) m.set(`${ano}-${mes}`, preco);
  return m;
}

export const Historico = () => {
  const { indicadores, cenario, historico } = useAgro();
  // Só indicadores que têm histórico real disponível.
  const comHistorico = indicadores.filter((i) => historico[i.id]?.length);
  const [selId, setSelId] = useState<string>(comHistorico[0]?.id ?? '');
  const indicador = comHistorico.find((i) => i.id === selId) ?? comHistorico[0];

  const anosProj = anosProjetados(cenario);
  const anoFim = anosProj[anosProj.length - 1];

  const { serie, ultimoReal, projFim } = useMemo(() => {
    if (!indicador) return { serie: [], ultimoReal: 0, projFim: 0 };
    const hist = mapaHistorico(historico[indicador.id] ?? []);
    const pontos: { rotulo: string; real: number | null; projetado: number | null }[] = [];
    let ultimoReal = 0;
    let ultimaChaveReal = '';
    for (let ano = HIST_INICIO; ano <= anoFim; ano++) {
      for (let mes = 1; mes <= 12; mes++) {
        const real = hist.get(`${ano}-${mes}`);
        const temProj = ano >= cenario.anoInicial;
        if (real !== undefined) {
          ultimoReal = real;
          ultimaChaveReal = `${ano}-${mes}`;
        }
        pontos.push({
          rotulo: `${MESES_ABREV[mes - 1]}/${String(ano).slice(2)}`,
          real: real ?? null,
          projetado: temProj ? precoBrl(indicador, cenario, ano, mes) : null,
        });
      }
    }
    // Conecta visualmente o fim do histórico ao início da projeção.
    const idxBridge = pontos.findIndex(
      (_, i) =>
        `${HIST_INICIO + Math.floor(i / 12)}-${(i % 12) + 1}` === ultimaChaveReal,
    );
    if (idxBridge >= 0 && pontos[idxBridge].projetado === null) {
      pontos[idxBridge].projetado = ultimoReal;
    }
    const projFim = pontos[pontos.length - 1]?.projetado ?? 0;
    return { serie: pontos, ultimoReal, projFim };
  }, [indicador, cenario, anoFim, historico]);

  if (!indicador) {
    return (
      <Layout>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-50">Histórico × Projeção</h1>
        </div>
        <Card>
          <div className="py-10 text-center text-slate-400">
            Nenhum indicador com histórico disponível. O histórico real acompanha soja, algodão e
            boi;{' '}
            <Link to="/indicadores" className="text-primary-400 hover:underline">
              cadastre/importe
            </Link>{' '}
            séries para outros.
          </div>
        </Card>
      </Layout>
    );
  }

  const variacaoHist = (() => {
    const serieReal = historico[indicador.id] ?? [];
    const primeiro = serieReal[0]?.[2] ?? 0;
    return primeiro ? (((ultimoReal - primeiro) / primeiro) * 100).toFixed(0) : '0';
  })();

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-50">Histórico × Projeção</h1>
        <p className="text-slate-400 mt-2">
          Preço real de mercado em R$ por {indicador.unidadeVenda} (2000–2026) e a projeção do{' '}
          <Link to="/cambio" className="text-primary-400 hover:underline">
            cenário cambial
          </Link>{' '}
          ({cenario.anoInicial}–{anoFim}).
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {comHistorico.map((ind) => (
          <button
            key={ind.id}
            onClick={() => setSelId(ind.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              ind.id === indicador.id
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {ind.nome}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <KPICard label="Último real (2026)" value={formatBRL(ultimoReal)} subValue={`por ${indicador.unidadeVenda}`} />
        <KPICard
          label={`Projeção dez/${anoFim}`}
          value={formatBRL(projFim)}
          subValue={`por ${indicador.unidadeVenda}`}
        />
        <KPICard label="Variação real 2000→2026" value={`+${variacaoHist}%`} />
      </div>

      <Card
        title={`${indicador.nome} — real e projetado`}
        subtitle={`R$ por ${indicador.unidadeVenda} · praça ${indicador.praca || '—'}`}
      >
        <div className="h-[420px] w-full mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={serie} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="rotulo" stroke="#64748b" fontSize={11} interval={23} tickMargin={8} />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                domain={['auto', 'auto']}
                tickFormatter={(v: number) => `R$ ${formatNum(v, 0)}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#1e293b',
                  color: '#f8fafc',
                }}
                formatter={(v: number, nome: string) => [formatBRL(v), nome]}
              />
              <Legend verticalAlign="top" height={36} />
              <ReferenceLine
                x={`${MESES_ABREV[0]}/${String(cenario.anoInicial).slice(2)}`}
                stroke="#64748b"
                strokeDasharray="4 4"
                label={{ value: 'projeção', fill: '#94a3b8', fontSize: 11, position: 'insideTopRight' }}
              />
              <Line
                type="monotone"
                name="Real"
                dataKey="real"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                name="Projetado"
                dataKey="projetado"
                stroke="#f59e0b"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-slate-500 mt-4">
          Histórico: preços reais de mercado importados. Projeção: preço em US$ do indicador ×
          dólar projetado — não é previsão do preço em dólar da commodity.
        </p>
      </Card>
    </Layout>
  );
};
