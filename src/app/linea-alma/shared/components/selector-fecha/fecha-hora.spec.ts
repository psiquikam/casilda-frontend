import { diaDe, esHoraValida, etiquetaHora, momentoRedondeado, opcionesDeHora, partirValor, unirValor } from './fecha-hora';

/** Reglas del selector de fecha y hora de Línea Alma: calendario y lista, sin digitar. */
describe('fecha-hora (selector de Línea Alma)', () => {
  it('ofrece las horas del día cada 5 minutos, con etiqueta de 12 horas', () => {
    const opciones = opcionesDeHora();
    expect(opciones.length).toBe(288);
    expect(opciones[0]).toEqual({ valor: '00:00', etiqueta: '12:00 a. m.' });
    expect(opciones.find((o) => o.valor === '12:00')!.etiqueta).toBe('12:00 p. m.');
    expect(opciones.at(-1)).toEqual({ valor: '23:55', etiqueta: '11:55 p. m.' });
  });

  it('intercala en orden una hora guardada que no cae en el paso, sin alterarla', () => {
    const valores = opcionesDeHora(5, '10:37').map((o) => o.valor);
    expect(valores.length).toBe(289);
    expect(valores.slice(valores.indexOf('10:35'), valores.indexOf('10:35') + 3)).toEqual(['10:35', '10:37', '10:40']);
    expect(opcionesDeHora(5, '10:35').length).toBe(288);
    expect(opcionesDeHora(5, 'no es hora').length).toBe(288);
  });

  it('`etiquetaHora` y `esHoraValida`', () => {
    expect(etiquetaHora('09:05')).toBe('9:05 a. m.');
    expect(etiquetaHora('15:30')).toBe('3:30 p. m.');
    expect(esHoraValida('23:59')).toBeTrue();
    expect(esHoraValida('24:00')).toBeFalse();
    expect(esHoraValida('')).toBeFalse();
    expect(esHoraValida(null)).toBeFalse();
  });

  it('parte el valor en fecha local y hora', () => {
    expect(partirValor('2026-11-30T10:35')).toEqual({ fecha: new Date(2026, 10, 30), hora: '10:35' });
    expect(partirValor('2026-11-30')).toEqual({ fecha: new Date(2026, 10, 30), hora: '' });
    expect(partirValor('')).toEqual({ fecha: null, hora: '' });
    expect(partirValor(null)).toEqual({ fecha: null, hora: '' });
    expect(partirValor('2026-02-31T10:00')).toEqual({ fecha: null, hora: '' });
  });

  it('arma el valor solo cuando está completo', () => {
    const fecha = new Date(2026, 10, 30);
    expect(unirValor(fecha, '10:35', true)).toBe('2026-11-30T10:35');
    expect(unirValor(fecha, '', true)).toBe('');
    expect(unirValor(null, '10:35', true)).toBe('');
    expect(unirValor(fecha, '', false)).toBe('2026-11-30');
  });

  it('el día sale en hora local, también de noche', () => {
    expect(diaDe(new Date(2026, 10, 30, 23, 50))).toBe('2026-11-30');
    expect(diaDe(null)).toBe('');
  });

  it('redondea «ahora» hacia abajo para que no quede en el futuro', () => {
    expect(momentoRedondeado(new Date(2026, 10, 30, 10, 37))).toBe('2026-11-30T10:35');
    expect(momentoRedondeado(new Date(2026, 10, 30, 10, 35))).toBe('2026-11-30T10:35');
    expect(momentoRedondeado(new Date(2026, 10, 30, 23, 59))).toBe('2026-11-30T23:55');
    expect(momentoRedondeado(new Date(2026, 10, 30, 0, 4))).toBe('2026-11-30T00:00');
  });
});
