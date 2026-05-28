import React, { useState } from 'react';

const NODE_COLORS = {
  '<declaracion>':        { label: '#AFA9EC', bg: '#26215C', border: '#534AB7' },
  '<asignacion>':         { label: '#5DCAA5', bg: '#04342C', border: '#0F6E56' },
  '<condicional>':        { label: '#EF9F27', bg: '#412402', border: '#854F0B' },
  '<estructura_segun>':   { label: '#F0997B', bg: '#4A1B0C', border: '#993C1D' },
  '<ciclo_para>':         { label: '#97C459', bg: '#173404', border: '#3B6D11' },
  '<ciclo_mientras>':     { label: '#5DCAA5', bg: '#085041', border: '#1D9E75' },
  '<ciclo_hacer>':        { label: '#9FE1CB', bg: '#04342C', border: '#0F6E56' },
  '<imprimir>':           { label: '#ED93B1', bg: '#4B1528', border: '#993556' },
  '<bloque>':             { label: '#B4B2A9', bg: '#2C2C2A', border: '#5F5E5A' },
  '<expresion>':          { label: '#F0997B', bg: 'transparent', border: 'transparent' },
  '<condicion>':          { label: '#FAC775', bg: 'transparent', border: 'transparent' },
  '<init>':               { label: '#C0DD97', bg: 'transparent', border: 'transparent' },
  '<incremento>':         { label: '#97C459', bg: 'transparent', border: 'transparent' },
  '<caso_rama>':          { label: '#F5C4B3', bg: 'transparent', border: 'transparent' },
  '<defecto_rama>':       { label: '#FAC775', bg: 'transparent', border: 'transparent' },
};

const ROOT_LABELS = [
  '<declaracion>', '<asignacion>', '<condicional>', '<estructura_segun>',
  '<ciclo_para>', '<ciclo_mientras>', '<ciclo_hacer>', '<imprimir>'
];

const STRUCTURE_NAMES = {
  '<declaracion>':       'Declaración',
  '<asignacion>':        'Asignación',
  '<condicional>':       'Condicional si/sino',
  '<estructura_segun>':  'Estructura segun',
  '<ciclo_para>':        'Ciclo para',
  '<ciclo_mientras>':    'Ciclo mientras',
  '<ciclo_hacer>':       'Ciclo hacer-mientras',
  '<imprimir>':          'Función imprimir',
};

function getNodeColor(label) {
  return NODE_COLORS[label] || null;
}

function isNonTerminal(label) {
  return label.startsWith('<') && label.endsWith('>');
}

function getFirstLine(node) {
  if (!node) return null;
  if (node.line) return node.line;
  for (const c of (node.children || [])) {
    const l = getFirstLine(c);
    if (l) return l;
  }
  return null;
}

const TreeNode = ({ node, depth = 0 }) => {
  const [collapsed, setCollapsed] = useState(false);
  const hasChildren = node.children && node.children.length > 0;
  const colorInfo = getNodeColor(node.label);
  const isNT = isNonTerminal(node.label);

  const labelStyle = colorInfo
    ? { color: colorInfo.label, fontStyle: isNT ? 'italic' : 'normal' }
    : isNT
      ? { color: '#B4B2A9', fontStyle: 'italic' }
      : { color: '#5DCAA5' };

  return (
    <div style={{ paddingLeft: depth > 0 ? '20px' : '0' }}>
      <div
        onClick={() => hasChildren && setCollapsed(!collapsed)}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '2px 4px', borderRadius: '4px', cursor: hasChildren ? 'pointer' : 'default',
          userSelect: 'none',
        }}
        onMouseEnter={e => { if (hasChildren) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
      >
        <span style={{ fontSize: '10px', color: '#5F5E5A', width: '14px', flexShrink: 0, textAlign: 'center' }}>
          {hasChildren ? (collapsed ? '▶' : '▼') : '◆'}
        </span>
        <span style={{ fontSize: '13px', fontFamily: 'var(--font-mono)', ...labelStyle }}>
          {node.label}
        </span>
      </div>

      {!collapsed && hasChildren && (
        <div style={{ borderLeft: '1.5px solid rgba(255,255,255,0.08)', marginLeft: '7px', paddingLeft: '6px' }}>
          {node.children.map((child, i) => (
            <TreeNode key={i} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

const SingleTree = ({ node, index, total }) => {
  const [collapsed, setCollapsed] = useState(false);
  const colorInfo = getNodeColor(node.label) || { label: '#AFA9EC', bg: '#26215C', border: '#534AB7' };
  const structureName = STRUCTURE_NAMES[node.label] || node.label;
  const firstLine = getFirstLine(node);

  return (
    <div style={{
      border: `0.5px solid ${colorInfo.border}`,
      borderRadius: 'var(--border-radius-lg)',
      overflow: 'hidden',
      marginBottom: '10px',
      background: 'var(--color-background-primary)',
    }}>
      {/* Header */}
      <div
        onClick={() => setCollapsed(!collapsed)}
        style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '8px 14px',
          background: 'var(--color-background-secondary)',
          borderBottom: collapsed ? 'none' : `0.5px solid ${colorInfo.border}`,
          cursor: 'pointer', userSelect: 'none',
        }}
      >
        <span style={{
          fontSize: '11px', fontWeight: '500',
          background: colorInfo.border, color: colorInfo.label,
          borderRadius: '4px', padding: '2px 8px', flexShrink: 0,
          fontFamily: 'var(--font-mono)',
        }}>
          {index} / {total}
        </span>

        <span style={{
          fontSize: '12px', fontStyle: 'italic',
          color: colorInfo.label, fontFamily: 'var(--font-mono)',
        }}>
          {node.label}
        </span>

        <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
          {structureName}
        </span>

        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px' }}>
          {firstLine && (
            <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-mono)' }}>
              línea {firstLine}
            </span>
          )}
          <span style={{ fontSize: '10px', color: 'var(--color-text-tertiary)' }}>
            {collapsed ? '▶' : '▼'}
          </span>
        </span>
      </div>

      {/* Tree body */}
      {!collapsed && (
        <div style={{ padding: '10px 14px', overflowX: 'auto' }}>
          <TreeNode node={node} depth={0} />
        </div>
      )}
    </div>
  );
};

const SyntaxTree = ({ treeRoot }) => {
  const [allCollapsed, setAllCollapsed] = useState(false);

  if (!treeRoot || treeRoot.children.length === 0) return null;

  const sentencias = treeRoot.children.filter(c => ROOT_LABELS.includes(c.label));
  const otros = treeRoot.children.filter(c => !ROOT_LABELS.includes(c.label));
  const total = sentencias.length;

  return (
    <div style={{
      border: '0.5px solid var(--color-border-tertiary)',
      borderRadius: 'var(--border-radius-lg)',
      overflow: 'hidden',
    }}>
      {/* Panel header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '10px',
        padding: '12px 16px',
        background: 'var(--color-background-secondary)',
        borderBottom: '0.5px solid var(--color-border-tertiary)',
      }}>
        <span style={{
          width: '10px', height: '10px', borderRadius: '50%',
          background: '#7F77DD', flexShrink: 0,
        }}></span>
        <span style={{ fontSize: '15px', fontWeight: '500', color: 'var(--color-text-primary)' }}>
          Árbol de análisis sintáctico
        </span>
        <span style={{
          fontSize: '12px', background: 'var(--color-background-tertiary)',
          color: 'var(--color-text-secondary)', borderRadius: '20px',
          padding: '2px 10px', fontFamily: 'var(--font-mono)',
        }}>
          {total} {total === 1 ? 'sentencia' : 'sentencias'}
        </span>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
              <span style={{ color: '#5DCAA5', fontFamily: 'var(--font-mono)' }}>texto</span> = terminal
            </span>
            <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginLeft: '8px' }}>
              <span style={{ color: '#AFA9EC', fontStyle: 'italic', fontFamily: 'var(--font-mono)' }}>&lt;regla&gt;</span> = no-terminal
            </span>
          </div>
        </div>
      </div>

      {/* Trees */}
      <div style={{ padding: '12px 14px', maxHeight: '600px', overflowY: 'auto' }}>
        {sentencias.map((node, i) => (
          <SingleTree key={i} node={node} index={i + 1} total={total} />
        ))}
        {otros.length > 0 && otros.map((node, i) => (
          <SingleTree key={`otro-${i}`} node={node} index={sentencias.length + i + 1} total={total} />
        ))}
      </div>
    </div>
  );
};

export default SyntaxTree;
