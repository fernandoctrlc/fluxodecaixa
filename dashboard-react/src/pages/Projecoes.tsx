import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/ui/Layout';
import { Card } from '../components/ui/Card';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useAgro } from '../agro/store';
import {
  MESES,
  MESES_ABREV,
  anosProjetados,
  precoBrl,
  precoUsdPorUnidadeVenda,
} from '../agro/projection';
import { formatBRL, formatUSD, formatNum } from '../agro/format';

// Paleta estável por ordem de indicador.
const CORES = ['#10b981', '#f59e0b', '#38bdf8', '#a78bfa', '#f472b6', '#f87171', '#facc15', '#2dd4bf'];

export const Projecoes = () => {
  const { indicadores, cenario } = useAgro();
  const ativos = indicadores.filter((i) => i.ativo);
  const corDe = (id: string) => CORES[Math.max(0, ativos.findIndex((i) => i.id === id)) % CORES.length];

  // Visibilidade por indicador (todos marcados por padrão).
  const [visiveis, setVisiveis] = useState<Record<string, boolean>>({});
  const estaVisivel = (id: string) => visiveis[id] ?? true;
  const toggle = (id: string) => setVisiveis((v) => ({ ...v, [id]: !(v[id] ?? true) }));

  const anos = anosProjetados(cenario);
  const selecionados = ativos.filter((i) => estaVisivel(i.id));

  // Série mensal única: cada ponto tem uma chave por indicador.
  const serie = useMemo(() => {
    const pontos: Record<string, number | string>[] = [];
    for (const ano of anos) {
      for (let mes = 1; mes <= 12; mes++) {
        const ponto: Record<string, number | string> = {
          rotulo: `${MESES_ABREV[mes - 1]}/${String(ano).slice(2)}`,
        };
        for (const ind of ativos) ponto[ind.id] = precoBrl(ind, cenario, ano, mes);
        pontos.push(ponto);
      }
    }
    return pontos;
  }, [ativos, cenario, anos]);

  const unico = selecionados.length === 1 ? selecionados[0] : null;

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-50">Projeções de preços</h1>
        <p className="text-slate-400 mt-2">
          Preço projetado em R$ por indicador, convertido do dólar pelo{' '}
          <Link to="/cambio" className="text-primary-400 hover:underline">
            cenário cambial
          </Link>{' '}
          ({anos[0]}–{anos[anos.length - 1]}).
        </p>
      </div>

      {ativos.length === 0 ? (
        <Card>
          <div className="py-10 text-center text-slate-400">
            Nenhum indicador ativo. Cadastre um em{' '}
            <Link to="/indicadores" className="text-primary-400 hover:underline">
              Indicadores
            </Link>
            .
          </div>
        </Card>
      ) : (
        <>
          {/* Checkboxes de visibilidade */}
          <Card className="mb-6">
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {ativos.map((ind) => (
                <label
                  key={ind.id}
                  className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={estaVisivel(ind.id)}
                    onChange={() => toggle(ind.id)}
                    className="w-4 h-4 rounded"
                    style={{ accentColor: corDe(ind.id) }}
                  />
                  <span
                    className="inline-block w-3 h-3 rounded-sm"
                    style={{ backgroundColor: corDe(ind.id) }}
                  />
                  {ind.nome}
                  <span className="text-slate-500 text-xs">R$/{ind.unidadeVenda}</span>
                </label>
              ))}
            </div>
          </Card>

          <Card
            title="Projeção comparada"
            subtitle="R$ por unidade de venda de cada indicador"
            className="mb-8"
          >
            <div className="h-[420px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={serie} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="rotulo" stroke="#64748b" fontSize={11} interval={5} tickMargin={8} />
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
                  {selecionados.map((ind) => (
                    <Line
                      key={ind.id}
                      type="monotone"
                      name={ind.nome}
                      dataKey={ind.id}
                      stroke={corDe(ind.id)}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {selecionados.length === 0 && (
              <p className="text-center text-slate-500 py-6">
                Marque ao menos um indicador para exibir a projeção.
              </p>
            )}
          </Card>

          {/* Resumo comparativo */}
          <Card title="Resumo" subtitle={`Projeção ${anos[0]}–${anos[anos.length - 1]}`} className="mb-8">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-800">
                    <th className="py-3 pr-4 font-medium">Indicador</th>
                    <th className="py-3 pr-4 font-medium text-right">Cotação US$</th>
                    <th className="py-3 pr-4 font-medium text-right">jan/{anos[0]}</th>
                    <th className="py-3 pr-4 font-medium text-right">dez/{anos[anos.length - 1]}</th>
                    <th className="py-3 pr-4 font-medium text-right">Variação</th>
                  </tr>
                </thead>
                <tbody>
                  {selecionados.map((ind) => {
                    const ini = precoBrl(ind, cenario, anos[0], 1);
                    const fim = precoBrl(ind, cenario, anos[anos.length - 1], 12);
                    const varPct = ini ? ((fim / ini - 1) * 100).toFixed(1) : '0';
                    return (
                      <tr key={ind.id} className="border-b border-slate-800/60">
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="inline-block w-3 h-3 rounded-sm"
                              style={{ backgroundColor: corDe(ind.id) }}
                            />
                            <span className="text-slate-100 font-medium">{ind.nome}</span>
                            <span className="text-slate-500 text-xs">R$/{ind.unidadeVenda}</span>
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-right text-slate-300">
                          {formatUSD(precoUsdPorUnidadeVenda(ind))}
                        </td>
                        <td className="py-3 pr-4 text-right text-slate-200 tabular-nums">{formatBRL(ini)}</td>
                        <td className="py-3 pr-4 text-right text-slate-200 tabular-nums">{formatBRL(fim)}</td>
                        <td className="py-3 pr-4 text-right text-emerald-400">+{varPct}%</td>
                      </tr>
                    );
                  })}
                  {selecionados.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        Nenhum indicador selecionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Tabela detalhada mês x ano quando há um único indicador selecionado */}
          {unico && (
            <Card
              title={`${unico.nome} — tabela detalhada`}
              subtitle={`R$ por ${unico.unidadeVenda} · mês × ano`}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-800">
                      <th className="py-3 pr-4 text-left font-medium">Mês</th>
                      {anos.map((a) => (
                        <th key={a} className="py-3 px-3 text-right font-medium">
                          {a}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MESES.map((nomeMes, i) => (
                      <tr key={nomeMes} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                        <td className="py-2.5 pr-4 text-slate-300 capitalize">{nomeMes}</td>
                        {anos.map((ano) => (
                          <td key={ano} className="py-2.5 px-3 text-right text-slate-200 tabular-nums">
                            {formatNum(precoBrl(unico, cenario, ano, i + 1), 2)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}
    </Layout>
  );
};
