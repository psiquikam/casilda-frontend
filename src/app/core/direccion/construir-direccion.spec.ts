import { construirDireccion } from './construir-direccion';

/** El armado que tenían copiado `registro-caso`, `registro-atencion` y `atencion-pr` antes de usar la función compartida. */
function armadoAnterior(r: { viaPrincipal: string; numeroVia: string; letraVia: string; numeroCruce: string; placa: string; barrio: string; complemento: string }): string {
  const letra = r.letraVia ? ` ${r.letraVia}` : '';
  const comp = r.complemento ? `, ${r.complemento}` : '';
  const barr = r.barrio ? `, Barrio ${r.barrio}` : '';
  return `${r.viaPrincipal} ${r.numeroVia}${letra} #${r.numeroCruce}-${r.placa}${barr}${comp}`.replace(/\s+/g, ' ').trim();
}

describe('construirDireccion', () => {
  const partes = { viaPrincipal: 'Calle', numeroVia: '45', letraVia: 'A Sur', numeroCruce: '72', placa: '10', barrio: 'El Poblado', complemento: 'Apto 301' };

  it('arma el mismo texto que Equipo de Atención, con el barrio dentro', () => {
    expect(construirDireccion(partes)).toBe('Calle 45 A Sur #72-10, Barrio El Poblado, Apto 301');
  });

  it('sin barrio en el texto, para los módulos que lo guardan aparte', () => {
    expect(construirDireccion(partes, { incluirBarrio: false })).toBe('Calle 45 A Sur #72-10, Apto 301');
  });

  it('da el mismo texto que el armado anterior de Equipo de Atención, con y sin piezas opcionales', () => {
    const casos = [
      partes,
      { ...partes, letraVia: '' },
      { ...partes, barrio: '' },
      { ...partes, complemento: '' },
      { ...partes, letraVia: '', barrio: '', complemento: '' },
      { viaPrincipal: 'Avenida', numeroVia: 'El Poblado', letraVia: '', numeroCruce: '10 Sur', placa: '45', barrio: 'Barrio ficticio', complemento: 'Torre 2, Apto 301' }
    ];
    for (const caso of casos) expect(construirDireccion(caso)).withContext(JSON.stringify(caso)).toBe(armadoAnterior(caso));
  });

  it('a diferencia del armado anterior, no deja espacios sueltos junto a los signos ni un «Barrio» vacío', () => {
    const conEspacios = { ...partes, numeroCruce: ' 72 ', placa: '10 ', barrio: '  ', complemento: '' };
    expect(armadoAnterior(conEspacios)).toBe('Calle 45 A Sur # 72 -10 , Barrio');
    expect(construirDireccion(conEspacios)).toBe('Calle 45 A Sur #72-10');
  });

  it('omite las piezas opcionales vacías y normaliza los espacios', () => {
    expect(construirDireccion({ viaPrincipal: ' Carrera ', numeroVia: '50', letraVia: '', numeroCruce: ' 10 ', placa: '20', barrio: null, complemento: '   ' })).toBe('Carrera 50 #10-20');
  });
});
