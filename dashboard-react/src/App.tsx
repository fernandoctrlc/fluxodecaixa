import React, { Suspense } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AgroProvider } from './agro/store';
import { Projecoes } from './pages/Projecoes';
import { Historico } from './pages/Historico';
import { Indicadores } from './pages/Indicadores';
import { CenarioCambial } from './pages/CenarioCambial';
import { Dashboard } from './pages/Dashboard';
import { Scenarios } from './pages/Scenarios';
import { WorkingCapital } from './pages/WorkingCapital';
import { CaseStudy } from './pages/CaseStudy';

// Carrega a página de importação (e a lib xlsx) sob demanda.
const Importar = React.lazy(() => import('./pages/Importar').then((m) => ({ default: m.Importar })));

function App() {
  return (
    <AgroProvider>
      <Router>
        <Routes>
          {/* Cenários de preços agro (foco principal) */}
          <Route path="/" element={<Projecoes />} />
          <Route path="/historico" element={<Historico />} />
          <Route path="/indicadores" element={<Indicadores />} />
          <Route path="/cambio" element={<CenarioCambial />} />
          <Route
            path="/importar"
            element={
              <Suspense fallback={<div className="p-12 text-slate-400">Carregando…</div>}>
                <Importar />
              </Suspense>
            }
          />

          {/* Fluxo de caixa (secundário) */}
          <Route path="/fluxo-de-caixa" element={<Dashboard />} />
          <Route path="/scenarios" element={<Scenarios />} />
          <Route path="/working-capital" element={<WorkingCapital />} />

          <Route path="/case-study" element={<CaseStudy />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AgroProvider>
  );
}

export default App;
