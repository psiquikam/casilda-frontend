import { construirDireccion } from './construir-direccion';

describe('construirDireccion', () => {
  const partes = { viaPrincipal: 'Calle', numeroVia: '45', letraVia: 'A Sur', numeroCruce: '72', placa: '10', barrio: 'El Poblado', complemento: 'Apto 301' };

  it('arma el mismo texto que Equipo de Atención, con el barrio dentro', () => {
    expect(construirDireccion(partes)).toBe('Calle 45 A Sur #72-10, Barrio El Poblado, Apto 301');
  });

  it('sin barrio en el texto, para los módulos que lo guardan aparte', () => {
    expect(construirDireccion(partes, { incluirBarrio: false })).toBe('Calle 45 A Sur #72-10, Apto 301');
  });

  it('omite las piezas opcionales vacías y normaliza los espacios', () => {
    expect(construirDireccion({ viaPrincipal: ' Carrera ', numeroVia: '50', letraVia: '', numeroCruce: ' 10 ', placa: '20', barrio: null, complemento: '   ' })).toBe('Carrera 50 #10-20');
  });
});
