import { ordenarOpciones } from './ordenar-opciones';

describe('ordenarOpciones', () => {
  it('ordena alfabéticamente y deja Otra antes de No aplica', () => {
    const opciones = ['No aplica', 'Otra', 'Beta', 'No ocurrió', 'Ámbito'];

    expect(ordenarOpciones(opciones, opcion => opcion)).toEqual([
      'Ámbito',
      'Beta',
      'No ocurrió',
      'Otra',
      'No aplica'
    ]);
  });
});
