import { ContextoUsuarioUad } from '../contratos/uad-api.types';
import { esSoloConsulta, puedeVerBandejas, tieneLecturaGlobal } from './contexto-uad';

const EQUIPO_3: ContextoUsuarioUad = { equipos: ['EQUIPO_3'], coordinacion: false, capacidades: ['VER_NDI', 'VER_NDA', 'EVALUAR_NOTICIA', 'VER_CASOS', 'GESTIONAR_CASO'] };
const ADMIN: ContextoUsuarioUad = { ...EQUIPO_3, equipos: ['EQUIPO_3', 'EQUIPO_4'] };
const COORDINACION: ContextoUsuarioUad = { equipos: [], coordinacion: true, capacidades: ['VER_NDI', 'VER_NDA', 'VER_CASOS', 'LECTURA_GLOBAL'] };
const SIN_ROL: ContextoUsuarioUad = { equipos: [], coordinacion: false, capacidades: [] };

describe('UAD · lectura del contexto (contrato v1.1)', () => {
  it('coordinación: lectura global y solo consulta', () => {
    expect(tieneLecturaGlobal(COORDINACION)).toBeTrue();
    expect(esSoloConsulta(COORDINACION)).toBeTrue();
    expect(puedeVerBandejas(COORDINACION)).toBeTrue();
  });

  it('ADMIN con ambos equipos: lectura global y escritura', () => {
    expect(tieneLecturaGlobal(ADMIN)).toBeTrue();
    expect(esSoloConsulta(ADMIN)).toBeFalse();
  });

  it('un equipo: su bandeja, sin lectura global', () => {
    expect(tieneLecturaGlobal(EQUIPO_3)).toBeFalse();
    expect(esSoloConsulta(EQUIPO_3)).toBeFalse();
    expect(puedeVerBandejas(EQUIPO_3)).toBeTrue();
  });

  it('sin rol UAD o sin contexto: nada', () => {
    expect(puedeVerBandejas(SIN_ROL)).toBeFalse();
    expect(puedeVerBandejas(null)).toBeFalse();
    expect(esSoloConsulta(null)).toBeFalse();
  });
});
