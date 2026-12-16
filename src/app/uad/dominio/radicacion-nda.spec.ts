import { mensajeLimiteEnvios, construirRadicacionNda, validarRadicacionNda } from './radicacion-nda';

describe('UAD · queja anónima (reglas)', () => {
  it('arma el cuerpo con vacíos en null y sin campos de identidad ni contacto', () => {
    const cuerpo = construirRadicacionNda({ descripcionHechos: '  Relato ficticio con detalle suficiente.  ', lugarOcurrencia: ' ', vinculacionDeclarada: '' });
    expect(cuerpo).toEqual({
      descripcionHechos: 'Relato ficticio con detalle suficiente.',
      lugarOcurrencia: null,
      presuntoResponsable: null,
      vinculacionDeclarada: null
    });
    expect(Object.keys(cuerpo)).not.toContain('correo');
    expect(Object.keys(cuerpo)).not.toContain('numeroDocumento');
  });

  it('exige un relato mínimo y respeta los límites', () => {
    expect(validarRadicacionNda(construirRadicacionNda({ descripcionHechos: 'corto' }))['descripcionHechos']).toBeTruthy();
    expect(validarRadicacionNda(construirRadicacionNda({ descripcionHechos: 'x'.repeat(4001) }))['descripcionHechos']).toBeTruthy();
    expect(validarRadicacionNda(construirRadicacionNda({ descripcionHechos: 'Relato ficticio suficiente.', lugarOcurrencia: 'x'.repeat(301) }))['lugarOcurrencia']).toBeTruthy();
  });

  it('la vinculación es opcional; «No sé» y «No tiene vínculo» son válidas', () => {
    expect(validarRadicacionNda(construirRadicacionNda({ descripcionHechos: 'Relato ficticio suficiente.' }))).toEqual({});
    expect(validarRadicacionNda(construirRadicacionNda({ descripcionHechos: 'Relato ficticio suficiente.', vinculacionDeclarada: 'NO_SE' }))).toEqual({});
    expect(validarRadicacionNda(construirRadicacionNda({ descripcionHechos: 'Relato ficticio suficiente.', vinculacionDeclarada: 'NO_TIENE_VINCULO' }))).toEqual({});
  });
});

describe('UAD · mensaje del límite de envíos de la NDA', () => {
  it('dice cuánto esperar según Retry-After', () => {
    expect(mensajeLimiteEnvios(30)).toContain('en menos de un minuto');
    expect(mensajeLimiteEnvios(60)).toContain('en un minuto');
    expect(mensajeLimiteEnvios(600)).toContain('en unos 10 minutos');
    expect(mensajeLimiteEnvios(3600)).toContain('en una hora');
    expect(mensajeLimiteEnvios(7200)).toContain('en unas 2 horas');
  });

  it('sin Retry-After habla de unos minutos y recuerda que lo escrito sigue en pantalla', () => {
    const texto = mensajeLimiteEnvios(null);
    expect(texto).toContain('en unos minutos');
    expect(texto).toContain('sigue en pantalla');
  });
});
