import React from 'react';

const EXAMPLES = [
  {
    name: 'Declaración Básica',
    code: `entero edad = 20;
decimal precio = 3.14;
texto nombre = "Juan";
logico activo = verdadero;`
  },
  {
    name: 'Condicional SI',
    code: `entero edad = 20;
si (edad >= 18) {
    imprimir("Mayor de edad");
} sino {
    imprimir("Menor de edad");
}`
  },
  {
    name: 'Ciclo PARA',
    code: `para (entero i = 0; i < 5; i = i + 1) {
    imprimir(i);
}`
  },
  {
    name: 'Ciclo MIENTRAS',
    code: `entero contador = 0;
mientras (contador < 3) {
    contador = contador + 1;
    imprimir(contador);
}`
  },
  {
    name: 'Ciclo HACER',
    code: `entero n = 0;
hacer {
    n = n + 1;
    imprimir(n);
} mientras (n < 3);`
  },
  {
    name: 'SEGUN / CASO',
    code: `entero opcion = 2;
segun (opcion) {
    caso 1:
        imprimir("Uno");
        romper;
    caso 2:
        imprimir("Dos");
        romper;
    defecto:
        imprimir("Otro");
}`
  },
  {
    name: 'Errores de Prueba',
    code: `entero 1variable = 100;
texto sinCierre = "Cadena abierta;
decimal malFormado = 10.abc;
$caracter_invalido;`
  },
  {
    name: 'Programa Completo',
    code: `// Programa completo en LOGIKA
entero nota = 75;
texto nombre = "Estudiante";
logico aprobado = falso;

si (nota >= 60) {
    aprobado = verdadero;
    imprimir("APROBADO");
} sino {
    imprimir("REPROBADO");
}

para (entero i = 1; i <= 3; i = i + 1) {
    imprimir(i);
}

entero contador = 0;
mientras (contador < 2) {
    contador = contador + 1;
}

hacer {
    imprimir(nota);
} mientras (aprobado == verdadero);`
  }
];

const ExampleSelector = ({ onSelect }) => {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">
        Ejemplos de Prueba
      </h3>
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example.name}
            onClick={() => onSelect(example.code)}
            className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-primary-500/10 hover:border-primary-500/30 text-slate-300 hover:text-primary-400 transition-all text-sm font-medium"
          >
            {example.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ExampleSelector;
