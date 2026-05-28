/**
 * parser.js — Analizador Sintáctico y Semántico para LÓGIKA
 * Reconoce: declaracion, asignacion, si/sino, segun/caso,
 *           para, mientras, hacer-mientras, imprimir, comentarios
 */

// ─── UTILIDAD: obtener número de línea de un token ───────────────────────────
function getLine(code, charIndex) {
  if (charIndex === undefined || charIndex === null) return '?';
  return code.slice(0, charIndex).split('\n').length;
}

// ─── TOKENIZE CON POSICIÓN ───────────────────────────────────────────────────
// (el lexer original no guarda posición, así que el parser
//  recibe los tokens ya enriquecidos desde App via tokenizeWithLines)

export function parse(tokens, rawCode = '') {
  const syntacticErrors = [];
  const semanticErrors  = [];
  const symbolTable     = [];   // array de entradas visibles
  const symbolMap       = {};   // { nombre: { tipo, linea } }
  const treeRoot        = { label: '<programa>', children: [] };

  // Filtrar comentarios
  const toks = tokens.filter(t => t.rawType !== 'T_COMENTARIO');
  let cur = 0;

  // ── helpers ────────────────────────────────────────────────────────────────
  function peek(offset = 0) { return toks[cur + offset] || null; }
  function consume()        { return toks[cur++] || null; }
  function atEnd()          { return cur >= toks.length; }

  function expect(type, msg) {
    const t = peek();
    if (t && t.rawType === type) return consume();
    const line = t ? (t.line || '?') : '?';
    syntacticErrors.push({
      order: syntacticErrors.length + 1,
      value: t ? t.value : 'EOF',
      line,
      description: msg,
      suggestion: t
        ? `Se encontró '${t.value}' en la línea ${line}. Verifique la estructura.`
        : 'Asegúrese de cerrar todas las sentencias correctamente.'
    });
    return null;
  }

  function syncToNext() {
    while (!atEnd()) {
      const t = peek();
      if (t.rawType === 'T_FIN') { consume(); return; }
      if (['T_DATO','T_LLAVE_CIERRA','T_ID','T_SI','T_SINO',
           'T_SEGUN','T_PARA','T_MIENTRAS','T_HACER','T_IMPRIMIR']
           .includes(t.rawType)) return;
      consume();
    }
  }

  // ── tabla de símbolos ──────────────────────────────────────────────────────
  function declareSymbol(name, dataType, structure, line) {
    if (symbolMap[name]) {
      semanticErrors.push({
        order: semanticErrors.length + 1,
        value: name, line,
        description: `Variable '${name}' ya fue declarada (línea ${symbolMap[name].line}).`,
        suggestion: 'Use un nombre diferente o elimine la declaración duplicada.'
      });
    } else {
      symbolMap[name] = { dataType, structure, line };
      symbolTable.push({
        order: symbolTable.length + 1,
        lexema: name,
        token: 'T_ID',
        dataType,
        structure,
        line
      });
    }
  }

  function checkDeclared(name, line) {
    if (!symbolMap[name]) {
      semanticErrors.push({
        order: semanticErrors.length + 1,
        value: name, line,
        description: `Variable '${name}' usada sin declarar.`,
        suggestion: `Declare la variable antes de usarla (ej: entero ${name};)`
      });
      return null;
    }
    return symbolMap[name].dataType;
  }

  // ── expresión: consume tokens hasta ';' o ')' o '{' ───────────────────────
  function parseExpression(stopTypes = ['T_FIN','T_LLAVE_ABRE']) {
    const node = { label: '<expresion>', children: [] };
    let depth = 0;
    while (!atEnd()) {
      const t = peek();
      if (t.rawType === 'T_PAR_ABRE') depth++;
      if (t.rawType === 'T_PAR_CIERRA') {
        if (depth === 0) break;
        depth--;
      }
      if (depth === 0 && stopTypes.includes(t.rawType)) break;
      const tk = consume();
      node.children.push({ label: tk.value, children: [] });
      // semántico: identificadores en expresión deben estar declarados
      if (tk.rawType === 'T_ID') checkDeclared(tk.value, tk.line || '?');
    }
    return node;
  }

  // ── tipo inferido de una expresión ────────────────────────────────────────
  function inferType(exprNode) {
    const labels = exprNode.children.map(c => c.label);
    for (const lbl of labels) {
      if (/^"/.test(lbl))                    return 'texto';
      if (/^(verdadero|falso)$/.test(lbl))   return 'logico';
      if (/^\d+\.\d+$/.test(lbl))            return 'decimal';
      if (/^\d+$/.test(lbl))                 return 'entero';
      if (symbolMap[lbl])                    return symbolMap[lbl].dataType;
    }
    // si tiene op relacional → logico
    if (labels.some(l => ['>=','<=','==','!=','>','<','&&','||','!'].includes(l)))
      return 'logico';
    return 'unknown';
  }

  function checkTypeCompat(expected, actual, tokenValue, line) {
    if (actual === 'unknown' || expected === actual) return;
    if (expected === 'decimal' && actual === 'entero') return;
    semanticErrors.push({
      order: semanticErrors.length + 1,
      value: tokenValue, line,
      description: `Tipo incompatible: variable tipo '${expected}', expresión tipo '${actual}'.`,
      suggestion: `Asegúrese de asignar un valor compatible con '${expected}'.`
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // PARSERS POR ESTRUCTURA
  // ══════════════════════════════════════════════════════════════════════════

  function parseBloque(parentNode) {
    const node = { label: '<bloque>', children: [] };
    expect('T_LLAVE_ABRE', "Se esperaba '{' para iniciar el bloque.");
    node.children.push({ label: '{', children: [] });
    while (!atEnd() && peek().rawType !== 'T_LLAVE_CIERRA') {
      const s = parseStatement();
      if (s) node.children.push(s);
    }
    if (!atEnd()) {
      consume(); // '}'
      node.children.push({ label: '}', children: [] });
    } else {
      syntacticErrors.push({
        order: syntacticErrors.length + 1,
        value: '}', line: '?',
        description: "Falta '}' para cerrar el bloque.",
        suggestion: "Asegúrese de cerrar cada bloque abierto con '}'."
      });
    }
    parentNode.children.push(node);
    return node;
  }

  function parseCondicion(node) {
    const cNode = { label: '<condicion>', children: [] };
    expect('T_PAR_ABRE', "Se esperaba '(' antes de la condición.");
    cNode.children.push({ label: '(', children: [] });
    const expr = parseExpression(['T_PAR_CIERRA']);
    cNode.children.push(expr);
    expect('T_PAR_CIERRA', "Se esperaba ')' para cerrar la condición.");
    cNode.children.push({ label: ')', children: [] });
    node.children.push(cNode);
    return cNode;
  }

  // ── DECLARACIÓN ───────────────────────────────────────────────────────────
  function parseDeclaracion() {
    const typeToken = consume();
    const node = { label: '<declaracion>', children: [
      { label: typeToken.value, children: [] }
    ]};
    const idTok = expect('T_ID', 'Se esperaba un identificador después del tipo de dato.');
    if (!idTok) { syncToNext(); return node; }
    node.children.push({ label: idTok.value, children: [] });
    declareSymbol(idTok.value, typeToken.value, 'Declaración', idTok.line || '?');

    if (peek() && peek().rawType === 'T_ASIGNACION') {
      consume();
      node.children.push({ label: '=', children: [] });
      const expr = parseExpression(['T_FIN']);
      node.children.push(expr);
      // semántico: tipo
      checkTypeCompat(typeToken.value, inferType(expr), idTok.value, idTok.line || '?');
    }
    expect('T_FIN', "Falta ';' al final de la declaración.");
    node.children.push({ label: ';', children: [] });
    return node;
  }

  // ── ASIGNACIÓN ────────────────────────────────────────────────────────────
  function parseAsignacion() {
    const idTok = consume();
    const node  = { label: '<asignacion>', children: [
      { label: idTok.value, children: [] }
    ]};
    const varType = checkDeclared(idTok.value, idTok.line || '?');
    expect('T_ASIGNACION', "Se esperaba '=' en la asignación.");
    node.children.push({ label: '=', children: [] });
    const expr = parseExpression(['T_FIN']);
    node.children.push(expr);
    if (varType) checkTypeCompat(varType, inferType(expr), idTok.value, idTok.line || '?');
    expect('T_FIN', "Falta ';' al final de la asignación.");
    node.children.push({ label: ';', children: [] });
    return node;
  }

  // ── IMPRIMIR ──────────────────────────────────────────────────────────────
  function parseImprimir() {
    const kw   = consume(); // 'imprimir'
    const node = { label: '<imprimir>', children: [{ label: kw.value, children: [] }] };
    expect('T_PAR_ABRE', "Se esperaba '(' después de 'imprimir'.");
    node.children.push({ label: '(', children: [] });
    const arg = parseExpression(['T_PAR_CIERRA']);
    node.children.push(arg);
    expect('T_PAR_CIERRA', "Se esperaba ')' para cerrar 'imprimir'.");
    node.children.push({ label: ')', children: [] });
    expect('T_FIN', "Falta ';' al final de 'imprimir'.");
    node.children.push({ label: ';', children: [] });
    return node;
  }

  // ── CONDICIONAL SI ────────────────────────────────────────────────────────
  function parseCondicional() {
    const kw   = consume(); // 'si'
    const node = { label: '<condicional>', children: [{ label: kw.value, children: [] }] };
    parseCondicion(node);
    parseBloque(node);
    if (!atEnd() && peek().rawType === 'T_SINO') {
      node.children.push({ label: consume().value, children: [] }); // 'sino'
      parseBloque(node);
    }
    return node;
  }

  // ── SEGUN ─────────────────────────────────────────────────────────────────
  function parseSegun() {
    const kw   = consume(); // 'segun'
    const node = { label: '<estructura_segun>', children: [{ label: kw.value, children: [] }] };
    expect('T_PAR_ABRE', "Se esperaba '(' después de 'segun'.");
    node.children.push({ label: '(', children: [] });
    const idTok = expect('T_ID', "Se esperaba un identificador en 'segun'.");
    if (idTok) {
      node.children.push({ label: idTok.value, children: [] });
      checkDeclared(idTok.value, idTok.line || '?');
    }
    expect('T_PAR_CIERRA', "Se esperaba ')' después del identificador en 'segun'.");
    node.children.push({ label: ')', children: [] });
    expect('T_LLAVE_ABRE', "Se esperaba '{' para abrir 'segun'.");
    node.children.push({ label: '{', children: [] });

    while (!atEnd() && peek().rawType !== 'T_LLAVE_CIERRA') {
      const t = peek();
      if (t.rawType === 'T_CASO') {
        const casoNode = { label: '<caso_rama>', children: [] };
        casoNode.children.push({ label: consume().value, children: [] }); // 'caso'
        if (!atEnd() && peek().rawType !== 'T_DOSPUNTOS') {
          casoNode.children.push({ label: consume().value, children: [] });
        }
        expect('T_DOSPUNTOS', "Se esperaba ':' después del valor del caso.");
        casoNode.children.push({ label: ':', children: [] });
        while (!atEnd() && !['T_ROMPER','T_CASO','T_DEFECTO','T_LLAVE_CIERRA'].includes(peek().rawType)) {
          const s = parseStatement();
          if (s) casoNode.children.push(s);
        }
        if (!atEnd() && peek().rawType === 'T_ROMPER') {
          casoNode.children.push({ label: consume().value, children: [] });
          expect('T_FIN', "Falta ';' después de 'romper'.");
          casoNode.children.push({ label: ';', children: [] });
        }
        node.children.push(casoNode);
      } else if (t.rawType === 'T_DEFECTO') {
        const defNode = { label: '<defecto_rama>', children: [] };
        defNode.children.push({ label: consume().value, children: [] }); // 'defecto'
        expect('T_DOSPUNTOS', "Se esperaba ':' después de 'defecto'.");
        defNode.children.push({ label: ':', children: [] });
        while (!atEnd() && peek().rawType !== 'T_LLAVE_CIERRA') {
          const s = parseStatement();
          if (s) defNode.children.push(s);
        }
        node.children.push(defNode);
      } else {
        syntacticErrors.push({
          order: syntacticErrors.length + 1,
          value: t.value, line: t.line || '?',
          description: `Se esperaba 'caso' o 'defecto' dentro de 'segun', se encontró '${t.value}'.`,
          suggestion: "Cada rama dentro de 'segun' debe iniciar con 'caso valor:' o 'defecto:'."
        });
        consume();
      }
    }
    if (!atEnd()) consume(); // '}'
    node.children.push({ label: '}', children: [] });
    return node;
  }

  // ── CICLO PARA ────────────────────────────────────────────────────────────
  function parsePara() {
    const kw   = consume(); // 'para'
    const node = { label: '<ciclo_para>', children: [{ label: kw.value, children: [] }] };
    expect('T_PAR_ABRE', "Se esperaba '(' después de 'para'.");
    node.children.push({ label: '(', children: [] });

    // init: puede ser declaración o asignación (sin ';' final se maneja igual)
    const initNode = { label: '<init>', children: [] };
    if (!atEnd() && peek().rawType === 'T_DATO') {
      const tp = consume();
      initNode.children.push({ label: tp.value, children: [] });
      const id = expect('T_ID', "Se esperaba identificador en la inicialización del 'para'.");
      if (id) {
        initNode.children.push({ label: id.value, children: [] });
        declareSymbol(id.value, tp.value, 'Ciclo para (init)', id.line || '?');
        if (!atEnd() && peek().rawType === 'T_ASIGNACION') {
          consume();
          initNode.children.push({ label: '=', children: [] });
          initNode.children.push(parseExpression(['T_FIN']));
        }
      }
    } else if (!atEnd() && peek().rawType === 'T_ID') {
      const id = consume();
      initNode.children.push({ label: id.value, children: [] });
      checkDeclared(id.value, id.line || '?');
      if (!atEnd() && peek().rawType === 'T_ASIGNACION') {
        consume();
        initNode.children.push({ label: '=', children: [] });
        initNode.children.push(parseExpression(['T_FIN']));
      }
    }
    node.children.push(initNode);
    expect('T_FIN', "Se esperaba ';' después de la inicialización en 'para'.");
    node.children.push({ label: ';', children: [] });

    // condición
    const condNode = { label: '<condicion>', children: [] };
    condNode.children.push(parseExpression(['T_FIN']));
    node.children.push(condNode);
    expect('T_FIN', "Se esperaba ';' después de la condición en 'para'.");
    node.children.push({ label: ';', children: [] });

    // incremento
    const incrNode = { label: '<incremento>', children: [] };
    incrNode.children.push(parseExpression(['T_PAR_CIERRA']));
    node.children.push(incrNode);
    expect('T_PAR_CIERRA', "Se esperaba ')' para cerrar el encabezado de 'para'.");
    node.children.push({ label: ')', children: [] });

    parseBloque(node);
    return node;
  }

  // ── CICLO MIENTRAS ────────────────────────────────────────────────────────
  function parseMientras() {
    const kw   = consume(); // 'mientras'
    const node = { label: '<ciclo_mientras>', children: [{ label: kw.value, children: [] }] };
    parseCondicion(node);
    parseBloque(node);
    return node;
  }

  // ── CICLO HACER-MIENTRAS ──────────────────────────────────────────────────
  function parseHacer() {
    const kw   = consume(); // 'hacer'
    const node = { label: '<ciclo_hacer>', children: [{ label: kw.value, children: [] }] };
    parseBloque(node);
    expect('T_MIENTRAS', "Se esperaba 'mientras' después del bloque 'hacer'.");
    node.children.push({ label: 'mientras', children: [] });
    parseCondicion(node);
    expect('T_FIN', "Falta ';' al final de 'hacer-mientras'.");
    node.children.push({ label: ';', children: [] });
    return node;
  }

  // ── DISPATCHER ────────────────────────────────────────────────────────────
  function parseStatement() {
    if (atEnd()) return null;
    const t = peek();
    try {
      if (t.rawType === 'T_DATO')        return parseDeclaracion();
      if (t.rawType === 'T_ID')          return parseAsignacion();
      if (t.rawType === 'T_IMPRIMIR')    return parseImprimir();
      if (t.rawType === 'T_SI')          return parseCondicional();
      if (t.rawType === 'T_SEGUN')       return parseSegun();
      if (t.rawType === 'T_PARA')        return parsePara();
      if (t.rawType === 'T_MIENTRAS')    return parseMientras();
      if (t.rawType === 'T_HACER')       return parseHacer();
      if (t.rawType === 'T_LLAVE_ABRE' || t.rawType === 'T_LLAVE_CIERRA') {
        consume(); return null;
      }
      // Token inesperado
      syntacticErrors.push({
        order: syntacticErrors.length + 1,
        value: t.value, line: t.line || '?',
        description: `Estructura inesperada: '${t.value}' en la línea ${t.line || '?'}.`,
        suggestion: "Verifique que las instrucciones comiencen con un tipo de dato, identificador o palabra reservada válida."
      });
      consume();
      return null;
    } catch(e) {
      syncToNext();
      return null;
    }
  }

  // ── PROGRAMA ──────────────────────────────────────────────────────────────
  while (!atEnd()) {
    const s = parseStatement();
    if (s) treeRoot.children.push(s);
  }

  return { syntacticErrors, semanticErrors, symbolTable, treeRoot };
}
