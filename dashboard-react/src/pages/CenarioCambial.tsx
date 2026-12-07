import React from 'react';
import { Layout } from '../components/ui/Layout';
import { Card, KPICard } from '../components/ui/Card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAgro } from '../agro/store';
import { curvaDolar, anosProjetados } from '../agro/projection';
import { formatNum } from '../agro/format';

const campo =
  'w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-sm text-white focus:ring-1 focus:ring-primary-500 outline-none';
const rotulo = 'block text-xs font-medium text-slate-400 mb-1';

export const CenarioCambial = () => {
  const { cenario, setCenario } = useAgro();
  const curva = curvaDolar(cenario);
  const anos = anosProjetados(cenario);

  const dolarInicio = curva[0]?.dolar ?? cenario.dolarBase;
  const dolarFim = curva[curva.length - 1]?.dolar ?? cenario.dolarBase;
  const variacaoPct = ((dolarFim / dolarInicio - 1) * 100).toFixed(1);
  const correcaoPct = ((cenario.fatorCorrecaoMensal - 1) * 100).toFixed(2);

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-50">Cenário cambial</h1>
        <p className="text-slate-400 mt-2">
          O dólar é projetado a partir de uma taxa base corrigida por um fator mensal. É esse
          cenário que converte os preços em US$ para R$ nas projeções.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <Card title="Parâmetros">
            <div className="space-y-4">
              <div>
                <label className={rotulo}>Dólar base (R$)</label>
                <input
                  type="number"
                  step="any"
                  className={campo}
                  value={cenario.dolarBase}
                  onChange={(e) => setCenario({ dolarBase: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className={rotulo}>Mês/ano base</label>
                <input
                  type="month"
                  className={campo}
                  value={cenario.dataBase.slice(0, 7)}
                  onChange={(e) => setCenario({ dataBase: `${e.target.value}-01` })}
                />
              </div>
              <div>
                <label className={rotulo}>
                  Fator de correção mensal <span className="text-slate-500">({correcaoPct}%/mês)</span>
                </label>
                <input
                  type="number"
                  step="any"
                  className={campo}
                  value={cenario.fatorCorrecaoMensal}
                  onChange={(e) => setCenario({ fatorCorrecaoMensal: Number(e.target.value) })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={rotulo}>Ano inicial</label>
                  <input
                    type="number"
                    className={campo}
                    value={cenario.anoInicial}
                    onChange={(e) => setCenario({ anoInicial: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={rotulo}>Anos</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    className={campo}
                    value={cenario.anos}
                    onChange={(e) =>
                      setCenario({ anos: Math.max(1, Math.min(15, Number(e.target.value))) })
                    }
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-800">
                Horizonte: {anos[0]}–{anos[anos.length - 1]} · {anos.length * 12} meses projetados.
              </p>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KPICard label={`Dólar jan/${anos[0]}`} value={`R$ ${formatNum(dolarInicio, 4)}`} />
            <KPICard
              label={`Dólar dez/${anos[anos.length - 1]}`}
              value={`R$ ${formatNum(dolarFim, 4)}`}
            />
            <KPICard label="Variação no horizonte" value={`+${variacaoPct}%`} />
          </div>

          <Card title="Curva projetada do dólar" subtitle="R$ por US$, mês a mês">
            <div className="h-[360px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={curva} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradDolar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="rotulo"
                    stroke="#64748b"
                    fontSize={11}
                    interval={5}
                    tickMargin={8}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={12}
                    domain={['auto', 'auto']}
                    tickFormatter={(v: number) => formatNum(v, 2)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      color: '#f8fafc',
                    }}
                    formatter={(v: number) => [`R$ ${formatNum(v, 4)}`, 'Dólar']}
                  />
                  <Area
                    type="monotone"
                    dataKey="dolar"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    fill="url(#gradDolar)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </Layout>
  );
};
