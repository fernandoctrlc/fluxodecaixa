import React from 'react';
import { Layout } from '../components/ui/Layout';
import { ArrowRight, Database, Workflow, Monitor, Layers } from 'lucide-react';

const TechBlock = ({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) => (
    <div className="flex gap-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
        <div className="p-3 bg-slate-900 rounded-lg h-fit border border-slate-700 text-primary-400">
            <Icon size={24} />
        </div>
        <div>
            <h4 className="font-semibold text-slate-200 mb-1">{title}</h4>
            <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
        </div>
    </div>
);

export const CaseStudy = () => {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto pb-20">
        {/* Header */}
        <div className="text-center mb-16 pt-8">
            <div className="inline-block px-3 py-1 rounded-full bg-primary-500/10 text-primary-400 text-xs font-bold uppercase tracking-widest mb-4">
                Estudo de Caso Técnico
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-50 mb-6 leading-tight">
                Como construímos um <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-emerald-400">Motor de Fluxo de Caixa de 90 Dias</span> com n8n & Supabase.
            </h1>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                Uma arquitetura de referência testada para previsões congeladas, cenários isolados e comparação histórica.
            </p>
        </div>

        {/* Problem */}
        <section className="mb-20">
            <h2 className="text-2xl font-bold text-white mb-6 border-l-4 border-rose-500 pl-4">O Problema: Voando às Cegas</h2>
            <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800">
                <ul className="space-y-4 text-slate-300">
                    <li className="flex gap-3">
                        <span className="text-rose-500 font-bold">•</span>
                        <span><strong>Consolidação manual:</strong> exports desconectados de banco, contas a receber, contas a pagar e folha geram entradas de previsão lentas e sujeitas a erro.</span>
                    </li>
                    <li className="flex gap-3">
                        <span className="text-rose-500 font-bold">•</span>
                        <span><strong>Modelos estáticos:</strong> "e se contratarmos 5 engenheiros?" exige refazer toda a cadeia de fórmulas da planilha.</span>
                    </li>
                    <li className="flex gap-3">
                        <span className="text-rose-500 font-bold">•</span>
                        <span><strong>Indicadores atrasados:</strong> a maioria dos gestores só percebe que o caixa está baixo quando o saldo do banco chega a zero.</span>
                    </li>
                </ul>
            </div>
        </section>

        {/* Solution & Architecture */}
        <section className="mb-20">
            <h2 className="text-2xl font-bold text-white mb-6 border-l-4 border-emerald-500 pl-4">A Solução: Arquitetura Componível</h2>
            
            <div className="grid md:grid-cols-2 gap-4 mb-8">
                <TechBlock 
                    icon={Workflow} 
                    title="n8n (Automação)"
                    desc="Orquestra ingestão, agendamentos, persistência e notificações, enquanto as regras financeiras determinísticas permanecem testáveis de forma independente."
                />
                <TechBlock 
                    icon={Database} 
                    title="Supabase (Postgres)"
                    desc="A fonte única de verdade. Armazena 'daily_actuals', 'forecast_runs' e 'scenarios'. O Row Level Security (RLS) garante a privacidade dos dados."
                />
                 <TechBlock 
                    icon={Monitor} 
                    title="React + Tailwind"
                    desc="Um painel de alto desempenho que renderiza séries temporais complexas com Recharts. Limpo, responsivo e rápido."
                />
                 <TechBlock 
                    icon={Layers} 
                    title="Camada de Lógica"
                    desc="Um pacote Python 3.11 concentra o comportamento de previsão, cenário, recorrência, moeda, autonomia, alerta e backtest."
                />
            </div>

            <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 overflow-x-auto">
                <h3 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wider text-center">Arquitetura do Fluxo de Dados</h3>
                <div className="flex items-center justify-center min-w-[600px] text-xs font-mono text-slate-300 gap-2">
                    <div className="p-4 border border-dashed border-slate-600 rounded bg-slate-900/50">
                        API de Bancos<br/>API Stripe<br/>Folha
                    </div>
                    <ArrowRight className="text-slate-600" />
                    <div className="p-4 border border-primary-500/50 rounded bg-primary-900/10 text-primary-300">
                        <strong className="block mb-2 text-primary-400">Fluxo n8n</strong>
                        1. Ingerir<br/>2. Normalizar<br/>3. Chamar o motor testado
                    </div>
                    <ArrowRight className="text-slate-600" />
                    <div className="p-4 border border-emerald-500/50 rounded bg-emerald-900/10 text-emerald-300">
                         <strong className="block mb-2 text-emerald-400">Supabase DB</strong>
                        Tabela: realizado<br/>Tabela: previsões<br/>Tabela: alertas
                    </div>
                    <ArrowRight className="text-slate-600" />
                    <div className="p-4 border border-indigo-500/50 rounded bg-indigo-900/10 text-indigo-300">
                         <strong className="block mb-2 text-indigo-400">App React</strong>
                        Painel<br/>Gráficos<br/>Cenários
                    </div>
                </div>
            </div>
        </section>

        {/* Value Prop */}
        <section className="mb-20">
             <h2 className="text-2xl font-bold text-white mb-6 border-l-4 border-primary-500 pl-4">Evidência</h2>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 text-center">
                     <div className="text-3xl font-bold text-white mb-2">Testado</div>
                     <div className="text-sm text-slate-400">Comportamento financeiro determinístico</div>
                 </div>
                 <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 text-center">
                     <div className="text-3xl font-bold text-white mb-2">Congelado</div>
                     <div className="text-sm text-slate-400">Datas-base e premissas</div>
                 </div>
                 <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 text-center">
                     <div className="text-3xl font-bold text-white mb-2">Sintético</div>
                     <div className="text-sm text-slate-400">Mecânica de backtest medida</div>
                 </div>
             </div>
        </section>

        {/* CTA */}
        <section className="text-center bg-gradient-to-b from-slate-900 to-slate-950 p-12 rounded-2xl border border-slate-800">
            <h3 className="text-2xl font-bold text-white mb-4">Quer construir isso você mesmo?</h3>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">Veja o código aberto ou leia o detalhamento de como configuramos os fluxos do n8n.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a href="https://github.com/Etherlabs-dev/cashflow-forecasting-engine" className="px-6 py-3 bg-white text-slate-900 font-bold rounded-lg hover:bg-slate-200 transition-colors flex items-center justify-center gap-2">
                    Ver no GitHub <ArrowRight size={18} />
                </a>
                <a href="https://github.com/Etherlabs-dev/cashflow-forecasting-engine/blob/main/docs/09-evidence.md" className="px-6 py-3 bg-slate-800 text-white font-medium rounded-lg hover:bg-slate-700 transition-colors border border-slate-700">
                    Ver Política de Evidências
                </a>
            </div>
        </section>
      </div>
    </Layout>
  );
};
