import React, { useMemo, useState } from 'react';
import { Layout } from '../components/ui/Layout';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Upload, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { useAgro } from '../agro/store';
import {
  lerArquivoXlsx,
  derivarParametrosIndicador,
  historicoDoBloco,
  ResultadoImport,
} from '../agro/importXlsx';
import { formatNum } from '../agro/format';

export const Importar = () => {
  const { aplicarImport } = useAgro();
  const [nomeArquivo, setNomeArquivo] = useState('');
  const [resultado, setResultado] = useState<ResultadoImport | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [aplicado, setAplicado] = useState('');

  const [usarCambio, setUsarCambio] = useState(true);
  const [usarIndic, setUsarIndic] = useState(true);
  const [usarHist, setUsarHist] = useState(true);

  const analise = useMemo(() => {
    if (!resultado) return null;
    const cambio = resultado.cambio;
    const blocos = resultado.blocos.map((bloco) => ({
      bloco,
      params: cambio ? derivarParametrosIndicador(bloco, cambio) : null,
      historico: historicoDoBloco(bloco, cambio),
    }));
    return {
      cambio,
      blocos,
      temParams: blocos.some((b) => b.params),
      temHist: blocos.some((b) => b.historico.length),
    };
  }, [resultado]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErro('');
    setAplicado('');
    setCarregando(true);
    setNomeArquivo(file.name);
    try {
      const r = await lerArquivoXlsx(file);
      setResultado(r);
      setUsarCambio(!!r.cambio);
      const temParams = r.blocos.some((b) => r.cambio && derivarParametrosIndicador(b, r.cambio));
      const temHist = r.blocos.some((b) => historicoDoBloco(b, r.cambio).length);
      setUsarIndic(temParams);
      setUsarHist(temHist);
    } catch (err) {
      setResultado(null);
      setErro(err instanceof Error ? err.message : 'Falha ao ler o arquivo.');
    } finally {
      setCarregando(false);
      e.target.value = '';
    }
  };

  const aplicar = () => {
    if (!analise) return;
    const upserts =
      usarIndic && analise.cambio
        ? analise.blocos
            .filter((b) => b.params)
            .map((b) => ({
              nome: b.bloco.nome,
              patch: {
                precoUsd: b.params!.precoUsd,
                fatorConversao: b.params!.fatorConversao,
                unidadeCotacao: b.params!.unidadeCotacao,
                unidadeVenda: b.bloco.unidadeVenda,
              },
            }))
        : undefined;
    const historicoPorNome = usarHist
      ? analise.blocos
          .filter((b) => b.historico.length)
          .map((b) => ({ nome: b.bloco.nome, pontos: b.historico }))
      : undefined;

    aplicarImport({
      cambio: usarCambio && analise.cambio ? analise.cambio : undefined,
      upserts,
      historicoPorNome,
    });

    const partes: string[] = [];
    if (usarCambio && analise.cambio) partes.push('câmbio atualizado');
    if (upserts?.length) partes.push(`${upserts.length} indicador(es) atualizado(s)`);
    if (historicoPorNome?.length) partes.push(`histórico de ${historicoPorNome.length} indicador(es)`);
    setAplicado(partes.length ? `Aplicado: ${partes.join(' · ')}.` : 'Nada selecionado para aplicar.');
  };

  const check =
    'w-4 h-4 rounded accent-primary-600 disabled:opacity-40';

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-50">Importar Excel</h1>
        <p className="text-slate-400 mt-2">
          Carregue uma planilha no formato padrão (Dólar, Soja, Algodão, Boi…). O sistema detecta os
          parâmetros do câmbio, os preços em US$ e o histórico real automaticamente.
        </p>
      </div>

      <Card className="mb-6">
        <label className="flex flex-col items-center justify-center gap-3 py-10 border-2 border-dashed border-slate-700 rounded-lg cursor-pointer hover:border-primary-600 hover:bg-slate-800/30 transition-colors">
          <Upload size={32} className="text-slate-500" />
          <span className="text-slate-300 font-medium">Clique para escolher um arquivo .xlsx</span>
          <span className="text-xs text-slate-500">
            {nomeArquivo ? (
              <span className="inline-flex items-center gap-1 text-slate-400">
                <FileSpreadsheet size={14} /> {nomeArquivo}
              </span>
            ) : (
              'ou arraste para esta área'
            )}
          </span>
          <input type="file" accept=".xlsx,.xls" className="hidden" onChange={onFile} />
        </label>
      </Card>

      {carregando && <p className="text-slate-400 mb-6">Lendo planilha…</p>}

      {erro && (
        <Card className="mb-6 border-rose-800/60">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertTriangle size={18} /> {erro}
          </div>
        </Card>
      )}

      {analise && (
        <>
          <Card title="Prévia do que será importado" className="mb-6">
            {resultado?.avisos.length ? (
              <div className="mb-4 text-sm text-amber-400 flex items-start gap-2">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <div>{resultado.avisos.join(' ')}</div>
              </div>
            ) : null}

            {/* Câmbio */}
            <div className="mb-5">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <input
                  type="checkbox"
                  className={check}
                  checked={usarCambio}
                  disabled={!analise.cambio}
                  onChange={(e) => setUsarCambio(e.target.checked)}
                />
                Câmbio
              </label>
              <div className="text-sm text-slate-400 ml-6 mt-1">
                {analise.cambio ? (
                  <>
                    Dólar base <span className="text-slate-200">R$ {formatNum(analise.cambio.dolarBase, 4)}</span>{' '}
                    ({analise.cambio.dataBase.slice(0, 7)}) · correção{' '}
                    <span className="text-slate-200">
                      {formatNum((analise.cambio.fatorCorrecaoMensal - 1) * 100, 2)}%/mês
                    </span>
                  </>
                ) : (
                  'não detectado nesta planilha'
                )}
              </div>
            </div>

            {/* Indicadores (preços US$) */}
            <div className="mb-5">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <input
                  type="checkbox"
                  className={check}
                  checked={usarIndic}
                  disabled={!analise.temParams}
                  onChange={(e) => setUsarIndic(e.target.checked)}
                />
                Indicadores (preços em US$)
              </label>
              <div className="ml-6 mt-1">
                {analise.temParams ? (
                  <table className="text-sm mt-1">
                    <tbody>
                      {analise.blocos
                        .filter((b) => b.params)
                        .map((b) => (
                          <tr key={b.bloco.nome} className="text-slate-400">
                            <td className="pr-4 py-0.5 text-slate-200">{b.bloco.nome}</td>
                            <td className="pr-4 py-0.5">
                              {formatNum(b.params!.precoUsd, 4)} {b.params!.unidadeCotacao}
                            </td>
                            <td className="pr-4 py-0.5">
                              fator {formatNum(b.params!.fatorConversao, 3)} → R$/{b.bloco.unidadeVenda}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                ) : (
                  <span className="text-sm text-slate-500">
                    sem colunas de projeção para derivar preços em US$
                  </span>
                )}
              </div>
            </div>

            {/* Histórico */}
            <div className="mb-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <input
                  type="checkbox"
                  className={check}
                  checked={usarHist}
                  disabled={!analise.temHist}
                  onChange={(e) => setUsarHist(e.target.checked)}
                />
                Histórico real
              </label>
              <div className="ml-6 mt-1">
                {analise.temHist ? (
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                    {analise.blocos
                      .filter((b) => b.historico.length)
                      .map((b) => {
                        const anos = b.historico.map((p) => p[0]);
                        return (
                          <span key={b.bloco.nome}>
                            <span className="text-slate-200">{b.bloco.nome}</span>: {Math.min(...anos)}–
                            {Math.max(...anos)} ({b.historico.length} pts)
                          </span>
                        );
                      })}
                  </div>
                ) : (
                  <span className="text-sm text-slate-500">nenhuma série histórica detectada</span>
                )}
              </div>
            </div>
          </Card>

          <div className="flex items-center gap-4 mb-8">
            <Button onClick={aplicar}>Aplicar importação</Button>
            {aplicado && (
              <span className="inline-flex items-center gap-2 text-emerald-400 text-sm">
                <CheckCircle2 size={16} /> {aplicado}
              </span>
            )}
          </div>
        </>
      )}
    </Layout>
  );
};
