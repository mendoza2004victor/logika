export const TOKEN_TYPES = {
  T_DATO:        'Palabra Reservada (Tipo de Dato)',
  T_LOGICO:      'Valor Lógico',
  T_ID:          'Identificador',
  T_ENTERO:      'Número Entero',
  T_DECIMAL:     'Número Decimal',
  T_TEXTO:       'Cadena de Texto',
  T_OP_ARIT:     'Operador Aritmético',
  T_OP_REL:      'Operador Relacional',
  T_OP_LOG:      'Operador Lógico',
  T_ASIGNACION:  'Operador Asignación',
  T_PAR_ABRE:    'Paréntesis Abre',
  T_PAR_CIERRA:  'Paréntesis Cierra',
  T_LLAVE_ABRE:  'Llave Abre',
  T_LLAVE_CIERRA:'Llave Cierra',
  T_DOSPUNTOS:   'Dos Puntos',
  T_FIN:         'Fin de Sentencia',
  T_COMENTARIO:  'Comentario',
  T_SI:          'Palabra Reservada (si)',
  T_SINO:        'Palabra Reservada (sino)',
  T_SEGUN:       'Palabra Reservada (segun)',
  T_CASO:        'Palabra Reservada (caso)',
  T_ROMPER:      'Palabra Reservada (romper)',
  T_DEFECTO:     'Palabra Reservada (defecto)',
  T_PARA:        'Palabra Reservada (para)',
  T_MIENTRAS:    'Palabra Reservada (mientras)',
  T_HACER:       'Palabra Reservada (hacer)',
  T_IMPRIMIR:    'Palabra Reservada (imprimir)',
};

const RULES = [
  { type: 'T_COMENTARIO', regex: /^\/\/.*/ },
  { type: 'T_TEXTO',      regex: /^"[^"]*"/ },
  { type: 'T_SI',         regex: /^si\b/ },
  { type: 'T_SINO',       regex: /^sino\b/ },
  { type: 'T_SEGUN',      regex: /^segun\b/ },
  { type: 'T_CASO',       regex: /^caso\b/ },
  { type: 'T_ROMPER',     regex: /^romper\b/ },
  { type: 'T_DEFECTO',    regex: /^defecto\b/ },
  { type: 'T_PARA',       regex: /^para\b/ },
  { type: 'T_MIENTRAS',   regex: /^mientras\b/ },
  { type: 'T_HACER',      regex: /^hacer\b/ },
  { type: 'T_IMPRIMIR',   regex: /^imprimir\b/ },
  { type: 'T_DATO',       regex: /^(entero|decimal|texto|logico)\b/ },
  { type: 'T_LOGICO',     regex: /^(verdadero|falso)\b/ },
  { type: 'T_DECIMAL',    regex: /^[0-9]+\.[0-9]+/ },
  { type: 'T_ENTERO',     regex: /^[0-9]+/ },
  { type: 'T_OP_REL',     regex: /^(>=|<=|==|!=|>|<)/ },
  { type: 'T_OP_LOG',     regex: /^(&&|\|\||!)/ },
  { type: 'T_OP_ARIT',    regex: /^(\+|-|\*|\/|%)/ },
  { type: 'T_ASIGNACION', regex: /^=/ },
  { type: 'T_DOSPUNTOS',  regex: /^:/ },
  { type: 'T_FIN',        regex: /^;/ },
  { type: 'T_PAR_ABRE',   regex: /^\(/ },
  { type: 'T_PAR_CIERRA', regex: /^\)/ },
  { type: 'T_LLAVE_ABRE', regex: /^\{/ },
  { type: 'T_LLAVE_CIERRA',regex: /^\}/ },
  { type: 'T_ID',         regex: /^[a-zA-Z][a-zA-Z0-9]*/ },
];

export function tokenize(code) {
  const tokens  = [];
  const errors  = [];
  let cur       = 0;
  let order     = 1;
  let errOrder  = 1;
  let line      = 1;

  while (cur < code.length) {
    const ch = code[cur];

    // saltos de línea
    if (ch === '\n') { line++; cur++; continue; }
    // espacios
    if (/\s/.test(ch)) { cur++; continue; }

    const remaining = code.slice(cur);
    let matched = false;

    for (const rule of RULES) {
      const m = remaining.match(rule.regex);
      if (m) {
        // contar líneas dentro del match (para comentarios multilínea etc.)
        const newlines = m[0].split('\n').length - 1;
        tokens.push({
          order: order++,
          value: m[0],
          type:  TOKEN_TYPES[rule.type],
          rawType: rule.type,
          line
        });
        line += newlines;
        cur  += m[0].length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      let bad = '';
      let tmp = cur;
      while (tmp < code.length && !/\s/.test(code[tmp]) && !isStart(code.slice(tmp))) {
        bad += code[tmp]; tmp++;
      }
      if (bad === '') { bad = code[cur]; tmp++; }
      errors.push({
        order: errOrder++,
        value: bad,
        line,
        description: `Lexema '${bad}' no reconocido por LÓGIKA.`,
        suggestion: getSuggestion(bad)
      });
      cur = tmp;
    }
  }

  return { tokens, errors };
}

function isStart(rem) {
  return RULES.some(r => r.regex.test(rem));
}

function getSuggestion(tok) {
  if (tok.startsWith('"') && !tok.endsWith('"'))
    return 'Cierre la cadena de texto con comillas dobles (").';
  if (/^[0-9][a-zA-Z]/.test(tok))
    return 'Los identificadores no pueden comenzar con número.';
  if (tok === '&' || tok === '|')
    return `¿Quiso decir '${tok}${tok}'?`;
  return 'Verifique la ortografía o caracteres especiales no permitidos.';
}
