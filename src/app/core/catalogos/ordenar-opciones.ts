export function ordenarOpciones<T>(opciones: readonly T[], nombre: (opcion: T) => string): T[] {
  const prioridad = (texto: string): number => {
    const normalizado = texto.trim().toLocaleLowerCase('es');
    if (normalizado === 'n/a' || normalizado === 'no aplica' || normalizado.startsWith('no ocurrió')) return 2;
    if (/^otr[oa]s?(\b|$)/.test(normalizado)) return 1;
    return 0;
  };
  return [...opciones].sort((a, b) =>
    prioridad(nombre(a)) - prioridad(nombre(b)) || nombre(a).localeCompare(nombre(b), 'es', { sensitivity: 'base' })
  );
}
