import { CasoDto, PrimerContactoLecturaDto, RegistroControlDto, SeguimientoDto } from '../../shared/types/alma-psicologia-dto';
import { numeroControlDe, numeroControlSiguiente, registroBaseParaControl } from './registro-control';

const persona = { tipoIdentificacion: 'CC', numeroIdentificacion: '100', nombres: 'Ana', apellidos: 'Ruiz' } as CasoDto['persona'];

function caso(parcial: Partial<CasoDto>): CasoDto {
  return {
    persona,
    valoracionRiesgo: { nivel: 'MEDIO', descripcion: 'Valoración del expediente.' },
    dimensiones: ['D1'],
    presuntoAgresor: null,
    seguimientos: [],
    numeroSeguimientos: 0,
    ...parcial
  } as CasoDto;
}

const seguimiento = (numero: number, registro?: RegistroControlDto): SeguimientoDto => ({ numeroSeguimiento: numero, registro }) as SeguimientoDto;

describe('registro de los controles (punto 7)', () => {
  it('el primer contacto es el control 1 y el primer seguimiento el 2', () => {
    expect(numeroControlSiguiente({ numeroSeguimientos: 0 })).toBe(2);
    expect(numeroControlSiguiente({ numeroSeguimientos: 3 })).toBe(5);
    expect(numeroControlDe(1)).toBe(2);
  });

  it('parte del último control que guardó registro', () => {
    const viejo: RegistroControlDto = { persona, valoracionRiesgo: { nivel: 'ALTO', descripcion: 'Control 2.' }, dimensiones: [], presuntoAgresor: null };
    const nuevo: RegistroControlDto = { ...viejo, valoracionRiesgo: { nivel: 'BAJO', descripcion: 'Control 3.' } };
    const base = registroBaseParaControl(caso({ seguimientos: [seguimiento(2, nuevo), seguimiento(1, viejo), seguimiento(3)] }));
    expect(base.valoracionRiesgo?.descripcion).toBe('Control 3.');
  });

  it('sin controles con registro parte del primer contacto, sin consentimiento ni acuerdos', () => {
    const primerContacto = {
      consentimiento: { otorgado: true },
      persona,
      valoracionRiesgo: { nivel: 'ALTO', descripcion: 'Primer contacto.' },
      dimensiones: ['D2'],
      presuntoAgresor: null,
      acuerdos: 'Acuerdos del primer contacto.',
      proximoControl: '2026-12-10T10:00:00.000Z',
      relacionadaConViolencias: true,
      tipologiaViolencias: [{ tipo: 'PSICOLOGICA', subtipos: [] }],
      contextoHechos: null,
      fechaRegistro: '2026-12-01T10:00:00.000Z',
      autor: 'psico'
    } as unknown as PrimerContactoLecturaDto;
    const base = registroBaseParaControl(caso({ primerContacto, seguimientos: [seguimiento(1)] })) as unknown as Record<string, unknown>;
    expect(base['dimensiones']).toEqual(['D2']);
    expect(base['relacionadaConViolencias']).toBe(true);
    expect(base['consentimiento']).toBeUndefined();
    expect(base['acuerdos']).toBeUndefined();
    expect(base['proximoControl']).toBeUndefined();
  });

  it('en un caso anterior al Formulario Violeta parte de lo que conserva el expediente', () => {
    const base = registroBaseParaControl(caso({}));
    expect(base.valoracionRiesgo?.nivel).toBe('MEDIO');
    expect(base.dimensiones).toEqual(['D1']);
    expect(base.relacionadaConViolencias).toBeUndefined();
  });
});
