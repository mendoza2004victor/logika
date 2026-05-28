import React, { useState } from 'react';
import { tokenize } from './logic/lexer';
import { parse }    from './logic/parser';
import TokenTable      from './components/TokenTable';
import ErrorTable      from './components/ErrorTable';
import ExampleSelector from './components/ExampleSelector';
import SymbolTable     from './components/SymbolTable';
import SyntaxTree      from './components/SyntaxTree';

function App() {
  const [code, setCode]         = useState('');
  const [results, setResults]   = useState(null);
  const [activeTab, setActiveTab] = useState('tokens');

  const handleAnalyze = () => {
    const { tokens, errors: lexicalErrors } = tokenize(code);
    const { syntacticErrors, semanticErrors, symbolTable, treeRoot } = parse(tokens, code);
    setResults({ tokens, lexicalErrors, syntacticErrors, semanticErrors, symbolTable, treeRoot });
    setActiveTab('tokens');
  };

  const handleClear = () => {
    setCode('');
    setResults(null);
  };

  const totalErrors = results
    ? (results.lexicalErrors.length + results.syntacticErrors.length + results.semanticErrors.length)
    : 0;

  const tabs = [
    { id: 'tokens',   label: 'Tokens',     count: results?.tokens.length },
    { id: 'symbols',  label: 'Símbolos',   count: results?.symbolTable.length },
    { id: 'tree',     label: 'Árbol',      count: results?.treeRoot?.children.length },
    { id: 'errors',   label: 'Errores',    count: totalErrors, alert: totalErrors > 0 },
  ];

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 p-4 md:p-8 selection:bg-primary-500/30">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <header className="mb-10 text-center relative">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary-500/10 blur-[100px] -z-10 rounded-full"></div>
          <h1 className="text-5xl font-black mb-3 bg-gradient-to-r from-white via-primary-300 to-primary-600 bg-clip-text text-transparent">
            LÓGIKA
          </h1>
          <p className="text-slate-400 text-base max-w-2xl mx-auto">
            Analizador <span className="text-primary-400 font-semibold">Léxico · Sintáctico · Semántico</span> para el lenguaje de programación LÓGIKA.
          </p>
        </header>

        <main className="grid grid-cols-1 xl:grid-cols-12 gap-8">

          {/* ── Editor ── */}
          <section className="xl:col-span-5 flex flex-col">
            <ExampleSelector onSelect={setCode} />

            <div className="flex-1 rounded-2xl glass border border-white/10 overflow-hidden glow flex flex-col">
              <div className="bg-white/5 px-6 py-3 border-b border-white/10 flex justify-between items-center">
                <span className="text-sm font-mono text-slate-400">editor.logika</span>
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-500/50"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-500/50"></div>
                </div>
              </div>

              <textarea
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Escribe tu código LÓGIKA aquí..."
                className="w-full h-[420px] p-6 bg-transparent text-slate-100 font-mono text-sm resize-none focus:outline-none placeholder:text-slate-600"
                spellCheck="false"
              />

              <div className="p-4 bg-white/5 border-t border-white/10 flex gap-3">
                <button
                  onClick={handleAnalyze}
                  className="flex-1 bg-primary-600 hover:bg-primary-500 text-white font-bold py-3 px-6 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 group shadow-lg shadow-primary-900/20"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:rotate-12 transition-transform" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                  </svg>
                  Analizar
                </button>
                <button
                  onClick={handleClear}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-all"
                >
                  Limpiar
                </button>
              </div>
            </div>
          </section>

          {/* ── Resultados ── */}
          <section className="xl:col-span-7">
            {!results ? (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-3xl text-slate-500 bg-white/[0.02]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-lg">Los resultados aparecerán aquí</p>
                <p className="text-sm opacity-60">Ingresa código y presiona "Analizar"</p>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">

                {/* Tabs */}
                <div className="flex gap-2 mb-6 flex-wrap">
                  {tabs.map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2
                        ${activeTab === tab.id
                          ? 'bg-primary-600 text-white shadow-lg shadow-primary-900/30'
                          : 'bg-white/5 text-slate-400 hover:bg-white/10 border border-white/10'}`}
                    >
                      {tab.label}
                      {tab.count !== undefined && (
                        <span className={`px-2 py-0.5 rounded-full text-xs
                          ${tab.alert ? 'bg-red-500 text-white' : 'bg-white/10 text-slate-300'}`}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Contenido de cada tab */}
                {activeTab === 'tokens' && (
                  <TokenTable tokens={results.tokens} />
                )}

                {activeTab === 'symbols' && (
                  results.symbolTable.length > 0
                    ? <SymbolTable symbols={results.symbolTable} />
                    : <div className="text-center py-16 text-slate-500">No se declararon variables.</div>
                )}

                {activeTab === 'tree' && (
                  results.treeRoot?.children.length > 0
                    ? <SyntaxTree treeRoot={results.treeRoot} />
                    : <div className="text-center py-16 text-slate-500">No hay árbol generado.</div>
                )}

                {activeTab === 'errors' && (
                  <div className="space-y-6">
                    {totalErrors === 0 && (
                      <div className="text-center py-16 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 text-lg font-semibold">
                        ✅ Sin errores léxicos, sintácticos ni semánticos
                      </div>
                    )}
                    <ErrorTable errors={results.lexicalErrors}    title="Errores Léxicos"               type="lexical"    />
                    <ErrorTable errors={results.syntacticErrors}  title="Errores Sintácticos (Gramática)" type="syntactic"  />
                    <ErrorTable errors={results.semanticErrors}   title="Errores Semánticos (Tipos)"     type="semantic"   />
                  </div>
                )}

              </div>
            )}
          </section>
        </main>

        <footer className="mt-20 pt-8 border-t border-white/5 text-center text-slate-500 text-sm">
          <p>© 2026 LÓGIKA — Analizador Léxico · Sintáctico · Semántico</p>
          <p className="mt-1 text-xs">Victor Eduardo Mendoza Velásquez · Robinson Estuardo González Recinos</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
