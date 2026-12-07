import React, { useState } from 'react';
import { Layout } from '../components/ui/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useAgro } from '../agro/store';
import { Indicador, UnidadeVenda } from '../agro/types';
import { precoUsdPorUnidadeVenda, precoBrl } from '../agro/projection';
import { formatBRL, formatUSD, formatNum } from '../agro/format';

const UNIDADES: UnidadeVenda[] = ['sc', '@', 'kg', 'ton', 'lb'];

type Rascunho = Omit<Indicador, 'id'>;

const vazio: Rascunho = {
  nome: '',
  unidadeVenda: 'sc',
  unidadeCotacao: 'US$/sc',
  precoUsd: 0,
  fatorConversao: 1,
  praca: '',
  ativo: true,
};

const campo =
  'w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-sm text-white focus:ring-1 focus:ring-primary-500 outline-none';
const rotulo = 'block text-xs font-medium text-slate-400 mb-1';

export const Indicadores = () => {
  const { indicadores, cenario, addIndicador, updateIndicador, removeIndicador } = useAgro();
  const [editId, setEditId] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [form, setForm] = useState<Rascunho>(vazio);

  const abrirNovo = () => {
    setForm(vazio);
    setEditId(null);
    setCriando(true);
  };
  const abrirEdicao = (ind: Indicador) => {
    const { id, ...resto } = ind;
    void id;
    setForm(resto);
    setEditId(ind.id);
    setCriando(true);
  };
  const fechar = () => {
    setCriando(false);
    setEditId(null);
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) updateIndicador(editId, form);
    else addIndicador(form);
    fechar();
  };

  const set = <K extends keyof Rascunho>(k: K, v: Rascunho[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  // Preview do preço no primeiro mês projetado.
  const previewUsdVenda = precoUsdPorUnidadeVenda({ ...form, id: '_' });
  const previewBrl = precoBrl({ ...form, id: '_' }, cenario, cenario.anoInicial, 1);

  return (
    <Layout>
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Indicadores</h1>
          <p className="text-slate-400 mt-2">
            Cadastre as commodities cotadas em dólar (soja, algodão, boi…). Cada preço em R$ é
            projetado pelo cenário cambial.
          </p>
        </div>
        <Button onClick={abrirNovo}>
          <Plus size={16} className="mr-2" /> Novo indicador
        </Button>
      </div>

      {criando && (
        <Card
          className="mb-8"
          title={editId ? 'Editar indicador' : 'Novo indicador'}
          action={
            <button onClick={fechar} className="text-slate-400 hover:text-white" aria-label="Fechar">
              <X size={18} />
            </button>
          }
        >
          <form onSubmit={salvar} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className={rotulo}>Nome</label>
              <input
                className={campo}
                required
                placeholder="ex.: Milho"
                value={form.nome}
                onChange={(e) => set('nome', e.target.value)}
              />
            </div>
            <div>
              <label className={rotulo}>Unidade de venda (R$/…)</label>
              <select
                className={campo}
                value={form.unidadeVenda}
                onChange={(e) => set('unidadeVenda', e.target.value as UnidadeVenda)}
              >
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={rotulo}>Rótulo da cotação US$</label>
              <input
                className={campo}
                placeholder="ex.: US$/sc"
                value={form.unidadeCotacao}
                onChange={(e) => set('unidadeCotacao', e.target.value)}
              />
            </div>
            <div>
              <label className={rotulo}>Preço em US$ (na cotação)</label>
              <input
                type="number"
                step="any"
                className={campo}
                required
                value={form.precoUsd}
                onChange={(e) => set('precoUsd', Number(e.target.value))}
              />
            </div>
            <div>
              <label className={rotulo}>Fator de conversão → unidade de venda</label>
              <input
                type="number"
                step="any"
                className={campo}
                required
                value={form.fatorConversao}
                onChange={(e) => set('fatorConversao', Number(e.target.value))}
              />
            </div>
            <div>
              <label className={rotulo}>Praça</label>
              <input
                className={campo}
                placeholder="ex.: Montividiu"
                value={form.praca}
                onChange={(e) => set('praca', e.target.value)}
              />
            </div>

            <div className="md:col-span-3 flex flex-wrap items-center gap-6 pt-2 border-t border-slate-800">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => set('ativo', e.target.checked)}
                  className="accent-primary-600 w-4 h-4"
                />
                Ativo
              </label>
              <div className="text-sm text-slate-400">
                Equivale a{' '}
                <span className="text-slate-200 font-medium">
                  {formatUSD(previewUsdVenda)} / {form.unidadeVenda}
                </span>{' '}
                → projetado em{' '}
                <span className="text-emerald-400 font-medium">
                  {formatBRL(previewBrl)} / {form.unidadeVenda}
                </span>{' '}
                (jan/{cenario.anoInicial})
              </div>
              <div className="ml-auto flex gap-3">
                <Button type="button" variant="outline" onClick={fechar}>
                  Cancelar
                </Button>
                <Button type="submit">{editId ? 'Salvar alterações' : 'Adicionar'}</Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      <Card title="Indicadores cadastrados" subtitle={`${indicadores.length} no total`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-800">
                <th className="py-3 pr-4 font-medium">Indicador</th>
                <th className="py-3 pr-4 font-medium">Cotação</th>
                <th className="py-3 pr-4 font-medium text-right">Preço US$</th>
                <th className="py-3 pr-4 font-medium text-right">Fator</th>
                <th className="py-3 pr-4 font-medium text-right">US$/un. venda</th>
                <th className="py-3 pr-4 font-medium">Praça</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 pr-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {indicadores.map((ind) => (
                <tr key={ind.id} className="border-b border-slate-800/60 hover:bg-slate-800/30">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-slate-100">{ind.nome}</div>
                    <div className="text-xs text-slate-500">R$ / {ind.unidadeVenda}</div>
                  </td>
                  <td className="py-3 pr-4 text-slate-300">{ind.unidadeCotacao}</td>
                  <td className="py-3 pr-4 text-right text-slate-300">{formatNum(ind.precoUsd, 4)}</td>
                  <td className="py-3 pr-4 text-right text-slate-300">{formatNum(ind.fatorConversao, 3)}</td>
                  <td className="py-3 pr-4 text-right text-slate-300">
                    {formatUSD(precoUsdPorUnidadeVenda(ind))}
                  </td>
                  <td className="py-3 pr-4 text-slate-300">{ind.praca || '—'}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        ind.ativo
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-slate-700/40 text-slate-400'
                      }`}
                    >
                      {ind.ativo ? 'ativo' : 'inativo'}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => abrirEdicao(ind)}
                        className="text-slate-400 hover:text-primary-400 p-1"
                        aria-label={`Editar ${ind.nome}`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Excluir o indicador "${ind.nome}"?`)) removeIndicador(ind.id);
                        }}
                        className="text-slate-400 hover:text-rose-400 p-1"
                        aria-label={`Excluir ${ind.nome}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {indicadores.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    Nenhum indicador cadastrado. Clique em “Novo indicador”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </Layout>
  );
};
