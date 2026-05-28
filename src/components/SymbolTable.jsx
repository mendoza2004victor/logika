import React from 'react';

const SymbolTable = ({ symbols }) => {
  if (!symbols || symbols.length === 0) return null;

  return (
    <div className="mt-8 overflow-hidden rounded-xl border border-cyan-500/20 bg-cyan-500/5 shadow-lg shadow-cyan-500/10">
      <div className="px-6 py-4 border-b border-cyan-500/20 bg-cyan-500/10">
        <h2 className="text-xl font-bold text-cyan-400 flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-cyan-500 animate-pulse"></span>
          Tabla de Símbolos
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-cyan-500/5 text-slate-300 text-sm uppercase tracking-wider">
              <th className="px-4 py-4 font-medium"># Orden</th>
              <th className="px-4 py-4 font-medium">Lexema</th>
              <th className="px-4 py-4 font-medium">Token</th>
              <th className="px-4 py-4 font-medium">Tipo de Dato</th>
              <th className="px-4 py-4 font-medium">Tipo de Estructura</th>
              <th className="px-4 py-4 font-medium">Línea</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cyan-500/10">
            {symbols.map((sym) => (
              <tr key={sym.order} className="hover:bg-cyan-500/5 transition-colors">
                <td className="px-4 py-3 text-slate-400 font-mono text-sm">{sym.order}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 rounded bg-cyan-500/10 text-cyan-300 font-mono border border-cyan-500/20">
                    {sym.lexema}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-400 font-mono text-sm">{sym.token}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase
                    ${sym.dataType === 'entero'  ? 'bg-blue-500/20 text-blue-300'   : ''}
                    ${sym.dataType === 'decimal' ? 'bg-purple-500/20 text-purple-300': ''}
                    ${sym.dataType === 'texto'   ? 'bg-emerald-500/20 text-emerald-300':''}
                    ${sym.dataType === 'logico'  ? 'bg-amber-500/20 text-amber-300'  : ''}
                  `}>
                    {sym.dataType}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-300 text-sm">{sym.structure}</td>
                <td className="px-4 py-3 text-slate-400 font-mono text-sm">{sym.line}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SymbolTable;
