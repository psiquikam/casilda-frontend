import { PrimerContactoLecturaDto } from '../../../shared/types/alma-psicologia-dto';
import { bloquesDelRegistro } from './registro-primer-contacto.component';

/** Lectura del primer contacto en el expediente (plan 2026-12-04, F6). Datos ficticios. */
describe('registro del primer contacto', () => {
  const base: PrimerContactoLecturaDto = {
    consentimiento: { otorgado: true, medio: 'VERBAL', fechaRegistro: '2026-12-04T10:00:00Z', versionTexto: 'v0' } as PrimerContactoLecturaDto['consentimiento'],
    persona: { correoPersonal: 'persona@ejemplo.test' },
    valoracionRiesgo: { nivel: 'MEDIO', descripcion: 'Valoración de prueba.' } as PrimerContactoLecturaDto['valoracionRiesgo'],
    dimensiones: [],
    presuntoAgresor: null,
    acuerdos: 'Acuerdos de prueba.',
    proximoControl: '2026-12-15T15:00:00Z',
    fechaRegistro: '2026-12-04T10:00:00Z',
    autor: 'Profesional de prueba'
  };
  const item = (codigo: string, etiqueta: string) => ({ codigo, etiqueta, activo: true });

  it('un registro sin bloques del Formulario Violeta no muestra nada', () => {
    expect(bloquesDelRegistro(base, {})).toEqual([]);
  });

  it('muestra solo los bloques diligenciados, con las etiquetas del catálogo', () => {
    const bloques = bloquesDelRegistro(
      {
        ...base,
        persona: { sexo: 'MUJER', barrio: 'Barrio ficticio', eps: null },
        relacionadaConViolencias: true,
        tipologiaViolencias: [{ tipo: 'PSICOLOGICA', subtipos: ['INTIMIDACION'] }],
        contextoHechos: { ambito: null, lugar: null, enActividadMisional: null, actividadMisional: null },
        evaluacion: { antecedentes: null, diagnosticoPrincipal: 'Z733', tipoDiagnostico: 'EN_ESTUDIO', analisis: null },
        diagnosticoPrincipalNombre: 'Diagnóstico de prueba'
      },
      { sexos: [item('MUJER', 'Mujer')], 'tipos-violencia': [item('PSICOLOGICA', 'Psicológica')], 'subtipos-violencia': [item('INTIMIDACION', 'Intimidación')] }
    );
    expect(bloques.map((b) => b.id)).toEqual(['caracterizacion', 'violencias', 'evaluacion']);
    expect(bloques[0].filas).toEqual([
      { etiqueta: 'Barrio', valor: 'Barrio ficticio' },
      { etiqueta: 'Sexo', valor: 'Mujer' }
    ]);
    expect(bloques[1].filas[1]).toEqual({ etiqueta: 'Violencia: Psicológica', valor: 'Intimidación', ancho: true });
    expect(bloques[2].filas[0].valor).toBe('Z733 · Diagnóstico de prueba');
    // Sin catálogo se muestra el código: el dato no se oculta.
    expect(bloques[2].filas[1].valor).toBe('EN_ESTUDIO');
  });

  it('«no» en violencias se muestra como respuesta, sin tipos', () => {
    const bloques = bloquesDelRegistro({ ...base, relacionadaConViolencias: false, tipologiaViolencias: [] }, {});
    expect(bloques).toEqual([{ id: 'violencias', titulo: 'Violencias', filas: [{ etiqueta: '¿Relacionada con violencias?', valor: 'No' }] }]);
  });
});
