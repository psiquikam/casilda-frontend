import { BLOQUES_FORMULARIO_VIOLETA, SIN_BLOQUES } from '../shared/bloques/bloques-alma';
import { construirPersona, crearGrupoCaracterizacion } from '../shared/components/caracterizacion-form/caracterizacion-campos';
import { AtencionAphDto, DerivacionInternaDto, RutaExternaDto } from '../shared/types/alma-dto';
import { CasoDto, DiagnosticoDto, NovedadPsicologiaDto, PrimerContactoRespuestaDto } from '../shared/types/alma-psicologia-dto';
import { almaMockStore } from './alma-mock-store';
import { RespuestaMock } from './alma-mock-tipos';
import { RUTAS_MOCK_APH } from './aph.handlers';
import { RUTAS_MOCK_PSICOLOGIA } from './psicologia.handlers';

/**
 * Formulario Violeta en el servidor simulado (plan 2026-12-04, contrato propuesto §6): lista cerrada
 * de campos, reglas del §6.2, lectura en el expediente y remisiones. Todos los datos son ficticios.
 */
describe('manejadores mock del Formulario Violeta', () => {
  const PROFESIONAL = 'Profesional de prueba';
  const anio = new Date().getFullYear();
  const NOVEDAD = `ALMA-${anio}-000003`;
  const consentimiento = { otorgado: true, medio: 'VERBAL', fechaRegistro: new Date().toISOString(), versionTexto: 'v0-provisional' };

  function llamar(metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', ruta: string, cuerpo?: unknown, query = ''): RespuestaMock {
    const candidata = [...RUTAS_MOCK_PSICOLOGIA, ...RUTAS_MOCK_APH].find((r) => r.metodo === metodo && r.patron.test(ruta));
    if (!candidata) throw new Error(`Sin manejador para ${metodo} ${ruta}`);
    return candidata.manejador(
      { metodo, ruta, query: new URLSearchParams(query), cuerpo, usuario: PROFESIONAL, parametros: (ruta.match(candidata.patron) ?? []).slice(1) },
      almaMockStore
    );
  }

  const detalles = (r: RespuestaMock): Record<string, string> => (r.cuerpo as { detalles: Record<string, string> }).detalles;

  function tomar(): number {
    const actual = llamar('GET', `/psicologia/novedades/${NOVEDAD}`).cuerpo as NovedadPsicologiaDto;
    const r = llamar('POST', `/bandeja/psicologia/${NOVEDAD}/tomar`, { version: actual.version });
    expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(200);
    return (r.cuerpo as NovedadPsicologiaDto).version;
  }

  /** Primer contacto con solo los campos de siempre. */
  function base(version: number, extra: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      version,
      consentimiento,
      persona: { correoPersonal: 'persona@ejemplo.test' },
      valoracionRiesgo: { nivel: 'MEDIO', descripcion: 'Valoración clínica de prueba suficiente.' },
      dimensiones: ['ANSIEDAD', 'DUELOS'],
      presuntoAgresor: null,
      acuerdos: 'Acuerdos de prueba con la persona atendida.',
      proximoControl: new Date(Date.now() + 48 * 3_600_000).toISOString(),
      ...extra
    };
  }

  const primerContacto = (cuerpo: unknown): RespuestaMock => llamar('POST', `/psicologia/novedades/${NOVEDAD}/primer-contacto`, cuerpo);

  /** Registro completo, con los cuatro bloques. */
  function completo(version: number): Record<string, unknown> {
    return base(version, {
      persona: {
        correoPersonal: 'persona@ejemplo.test',
        vinculoUniversidad: 'ESTUDIANTE_PREGRADO',
        telefonoAdicional: '6040000000',
        departamento: '05',
        municipio: '05001',
        direccion: 'Dirección ficticia 1',
        barrio: 'Barrio ficticio',
        sexo: 'MUJER',
        unidadAcademica: 'UA_DEMO_1',
        programa: 'PRG_DEMO_11',
        discapacidades: ['CIEGA', 'OTRA'],
        discapacidadOtra: 'Condición de prueba'
      },
      relacionadaConViolencias: true,
      tipologiaViolencias: [{ tipo: 'PSICOLOGICA', subtipos: ['CONSTRENIMIENTO_ILEGAL'] }],
      contextoHechos: { ambito: null, lugar: 'DENTRO_UDEA', enActividadMisional: true, actividadMisional: 'DOCENCIA' },
      presuntoAgresor: { nombres: 'Persona', apellidos: 'Ficticia', vinculo: 'OTRO', vinculoOtro: 'Vecino de prueba', vinculoUdea: 'EXTERNO', convivencia: false, observaciones: null },
      evaluacion: { antecedentes: 'Antecedentes de prueba suficientes.', diagnosticoPrincipal: 'Z733', tipoDiagnostico: 'EN_ESTUDIO', analisis: null }
    });
  }

  beforeEach(() => {
    almaMockStore.reiniciar();
    almaMockStore.bloques = BLOQUES_FORMULARIO_VIOLETA;
  });

  afterEach(() => almaMockStore.reiniciar());

  describe('con los bloques apagados (producción)', () => {
    beforeEach(() => (almaMockStore.bloques = SIN_BLOQUES));

    it('el cuerpo de siempre se sigue aceptando y el caso no trae bloques nuevos', () => {
      const r = primerContacto(base(tomar()));
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      const caso = llamar('GET', `/casos/${(r.cuerpo as PrimerContactoRespuestaDto).numeroCaso}`).cuerpo as CasoDto;
      expect(caso.primerContacto?.relacionadaConViolencias).toBeUndefined();
      expect(caso.primerContacto?.evaluacion).toBeUndefined();
    });

    it('rechaza con 400 cualquier campo del Formulario Violeta, como hace el backend con su lista cerrada', () => {
      const r = primerContacto(completo(tomar()));
      expect(r.estado).toBe(400);
      const claves = Object.keys(detalles(r));
      expect(claves).toEqual(jasmine.arrayContaining(['relacionadaConViolencias', 'tipologiaViolencias', 'contextoHechos', 'evaluacion', 'persona.sexo', 'persona.municipio', 'presuntoAgresor.vinculoUdea']));
      expect(detalles(r)['evaluacion']).toBe('Campo no permitido.');
    });

    it('no admite remitir a especialistas por convenio ni «¿cuál?» en la ruta externa', () => {
      const caso = [...almaMockStore.casos.keys()][0];
      const interna = llamar('POST', '/derivaciones/internas', { tipoContexto: 'CASO', idContexto: caso, destino: 'TELEPSIQUIATRIA', motivo: 'Motivo de prueba', consentimiento });
      expect(interna.estado).toBe(400);
      const externa = llamar('POST', '/rutas-externas', { tipoContexto: 'CASO', idContexto: caso, entidad: 'OTRA', entidadOtra: 'Entidad ficticia', motivo: 'Motivo de prueba', fechaActivacion: '2026-12-04', consentimiento });
      expect(detalles(externa)['entidadOtra']).toBe('Campo no permitido.');
    });
  });

  describe('primer contacto ampliado', () => {
    it('guarda los cuatro bloques y el expediente los devuelve con la misma forma', () => {
      const r = primerContacto(completo(tomar()));
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      const caso = llamar('GET', `/casos/${(r.cuerpo as PrimerContactoRespuestaDto).numeroCaso}`).cuerpo as CasoDto;
      const registro = caso.primerContacto!;
      expect(registro.relacionadaConViolencias).toBeTrue();
      expect(registro.tipologiaViolencias).toEqual([{ tipo: 'PSICOLOGICA', subtipos: ['CONSTRENIMIENTO_ILEGAL'] }]);
      expect(registro.contextoHechos?.actividadMisional).toBe('DOCENCIA');
      expect(registro.presuntoAgresor?.vinculoOtro).toBe('Vecino de prueba');
      expect(registro.presuntoAgresor?.vinculoUdea).toBe('EXTERNO');
      expect(registro.evaluacion?.diagnosticoPrincipal).toBe('Z733');
      expect(registro.diagnosticoPrincipalNombre).toBeTruthy();
      expect(registro.persona.sexo).toBe('MUJER');
      expect(registro.persona.discapacidades).toEqual(['CIEGA', 'OTRA']);
      expect(registro.autor).toBe(PROFESIONAL);
    });

    it('la caracterización ampliada no vuelve a la atención de APH', () => {
      const r = primerContacto(completo(tomar()));
      expect(r.estado).toBe(201);
      const atencion = llamar('GET', `/atenciones-aph/${NOVEDAD}`).cuerpo as AtencionAphDto;
      expect(atencion.persona.sexo).toBeUndefined();
      expect(atencion.persona.discapacidades).toBeUndefined();
      expect(atencion.persona.correoPersonal).toBe('persona@ejemplo.test');
    });

    it('guarda lo que arma `construirPersona()`, con correo institucional o sin él', () => {
      const version = tomar();
      const formulario = crearGrupoCaracterizacion();
      formulario.patchValue({ telefonoPrincipal: '3000000000', correoInstitucional: '' });
      const sinCorreo = primerContacto(base(version, { relacionadaConViolencias: false, persona: construirPersona(formulario.getRawValue(), true) }));
      expect(sinCorreo.estado).withContext(JSON.stringify(sinCorreo.cuerpo)).toBe(201);
    });

    it('el correo institucional se guarda con el resto del formulario y exige el dominio de la UdeA', () => {
      const version = tomar();
      const formulario = crearGrupoCaracterizacion();
      formulario.patchValue({ telefonoPrincipal: '3000000000', correoInstitucional: 'persona.ficticia@udea.edu.co' });
      const persona = construirPersona(formulario.getRawValue(), true);

      const ajeno = primerContacto(base(version, { relacionadaConViolencias: false, persona: { ...persona, correoInstitucional: 'persona@ejemplo.test' } }));
      expect(Object.keys(detalles(ajeno))).toEqual(['persona.correoInstitucional']);

      const r = primerContacto(base(version, { relacionadaConViolencias: false, persona }));
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      const caso = llamar('GET', `/casos/${(r.cuerpo as PrimerContactoRespuestaDto).numeroCaso}`).cuerpo as CasoDto;
      expect(caso.primerContacto?.persona.correoInstitucional).toBe('persona.ficticia@udea.edu.co');
    });

    it('la discapacidad es una lista: valida catálogo, repetidos y que «No tiene discapacidad» vaya sola', () => {
      const version = tomar();
      const con = (persona: Record<string, unknown>): Record<string, string> => detalles(primerContacto(base(version, { relacionadaConViolencias: false, persona })));
      expect(con({ discapacidades: ['NO_EXISTE'] })['persona.discapacidades']).toContain('catálogo');
      expect(con({ discapacidades: 'CIEGA' })['persona.discapacidades']).toContain('catálogo');
      expect(con({ discapacidades: ['CIEGA', 'CIEGA'] })['persona.discapacidades']).toContain('repetida');
      expect(con({ discapacidades: ['SIN_DISCAPACIDAD', 'CIEGA'] })['persona.discapacidades']).toContain('no se combina');
      expect(con({ discapacidad: 'CIEGA' })['persona.discapacidad']).toBe('Campo no permitido.');
      expect(primerContacto(base(version, { relacionadaConViolencias: false, persona: { discapacidades: [] } })).estado).toBe(201);
    });

    it('un campo desconocido es 400, en cualquier nivel', () => {
      const version = tomar();
      expect(detalles(primerContacto(base(version, { relacionadaConViolencias: false, campoInventado: 1 })))['campoInventado']).toBe('Campo no permitido.');
      expect(detalles(primerContacto(base(version, { relacionadaConViolencias: false, persona: { edad: 30 } })))['persona.edad']).toBe('Campo no permitido.');
      const conContexto = base(version, { relacionadaConViolencias: true, tipologiaViolencias: [{ tipo: 'FISICA', subtipos: [] }], contextoHechos: { otro: 'x' } });
      expect(detalles(primerContacto(conContexto))['contextoHechos.otro']).toBe('Campo no permitido.');
    });

    it('exige responder si la atención está relacionada con violencias', () => {
      const r = primerContacto(base(tomar()));
      expect(r.estado).toBe(400);
      expect(Object.keys(detalles(r))).toEqual(['relacionadaConViolencias']);
    });

    it('con «no», no admite tipología, contexto ni presunto ofensor', () => {
      const r = primerContacto(
        base(tomar(), {
          relacionadaConViolencias: false,
          tipologiaViolencias: [{ tipo: 'FISICA', subtipos: [] }],
          contextoHechos: { ambito: null, lugar: 'DENTRO_UDEA', enActividadMisional: null, actividadMisional: null },
          presuntoAgresor: { nombres: 'Persona', apellidos: null, vinculo: null, convivencia: null, observaciones: null }
        })
      );
      expect(r.estado).toBe(400);
      expect(Object.keys(detalles(r)).sort()).toEqual(['contextoHechos', 'presuntoAgresor', 'tipologiaViolencias']);
    });

    it('con «sí» pide al menos un tipo y valida subtipos contra su tipo', () => {
      const version = tomar();
      expect(detalles(primerContacto(base(version, { relacionadaConViolencias: true, tipologiaViolencias: [] })))['tipologiaViolencias']).toContain('al menos un tipo');
      const ajeno = base(version, { relacionadaConViolencias: true, tipologiaViolencias: [{ tipo: 'FISICA', subtipos: ['CONSTRENIMIENTO_ILEGAL'] }] });
      expect(detalles(primerContacto(ajeno))['tipologiaViolencias']).toContain('no pertenece');
      const combinado = base(version, { relacionadaConViolencias: true, tipologiaViolencias: [{ tipo: 'PSICOLOGICA', subtipos: ['NO_APLICA', 'CONSTRENIMIENTO_ILEGAL'] }] });
      expect(detalles(primerContacto(combinado))['tipologiaViolencias']).toContain('No aplica');
    });

    it('valida las reglas condicionales de la caracterización, el contexto, el ofensor y la evaluación', () => {
      const r = primerContacto(
        base(tomar(), {
          persona: {
            vinculoUniversidad: 'EXTERNO',
            telefonoAdicional: 'abc',
            departamento: '11',
            municipio: '05001',
            sede: 'CIUDAD_UNIVERSITARIA',
            unidadAcademica: 'UA_DEMO_2',
            programa: 'PRG_DEMO_11',
            sexo: 'NO_EXISTE',
            discapacidades: ['OTRA'],
            discapacidadOtra: 'x'
          },
          relacionadaConViolencias: true,
          tipologiaViolencias: [{ tipo: 'FISICA', subtipos: [] }],
          contextoHechos: { ambito: null, lugar: null, enActividadMisional: true, actividadMisional: null },
          presuntoAgresor: { nombres: null, apellidos: null, vinculo: 'OTRO', vinculoOtro: '', vinculoUdea: 'NO_EXISTE', convivencia: null, observaciones: null },
          evaluacion: { antecedentes: 'corto', diagnosticoPrincipal: 'X999', tipoDiagnostico: null, analisis: null }
        })
      );
      expect(r.estado).toBe(400);
      expect(Object.keys(detalles(r)).sort()).toEqual(
        [
          'contextoHechos.actividadMisional',
          'evaluacion.antecedentes',
          'evaluacion.diagnosticoPrincipal',
          'evaluacion.tipoDiagnostico',
          'persona.discapacidadOtra',
          'persona.municipio',
          'persona.programa',
          'persona.sede',
          'persona.sexo',
          'persona.telefonoAdicional',
          'persona.unidadAcademica',
          'presuntoAgresor.vinculoOtro',
          'presuntoAgresor.vinculoUdea'
        ].sort()
      );
    });

    it('la evaluación es opcional y el tipo de diagnóstico solo aplica con diagnóstico', () => {
      const version = tomar();
      const soloTipo = base(version, { relacionadaConViolencias: false, evaluacion: { antecedentes: null, diagnosticoPrincipal: null, tipoDiagnostico: 'CONFIRMADO', analisis: null } });
      expect(Object.keys(detalles(primerContacto(soloTipo)))).toEqual(['evaluacion.tipoDiagnostico']);
      expect(primerContacto(base(version, { relacionadaConViolencias: false, evaluacion: null })).estado).toBe(201);
    });

    it('no admite componentes de atención repetidos', () => {
      const r = primerContacto(base(tomar(), { relacionadaConViolencias: false, dimensiones: ['ANSIEDAD', 'ANSIEDAD'] }));
      expect(Object.keys(detalles(r))).toEqual(['dimensiones']);
    });

    it('el PDF de demostración incluye los bloques diligenciados', async () => {
      const r = primerContacto(completo(tomar()));
      const numeroCaso = (r.cuerpo as PrimerContactoRespuestaDto).numeroCaso;
      // El PDF solo existe con el caso cerrado, igual que en el servidor.
      expect(llamar('GET', `/casos/${numeroCaso}/pdf`).estado).toBe(422);
      const version = (llamar('GET', `/casos/${numeroCaso}`).cuerpo as { version: number }).version;
      expect(llamar('POST', `/casos/${numeroCaso}/cierre`, { version, motivo: 'OBJETIVOS_CUMPLIDOS' }).estado).toBe(200);
      const pdf = llamar('GET', `/casos/${numeroCaso}/pdf`).cuerpo as Blob;
      const texto = await pdf.text();
      expect(texto).toContain('Relacionada con violencias: Sí');
      expect(texto).toContain('Diagnóstico principal: Z733');
      expect(texto).toContain('Contexto de los hechos');
    });
  });

  describe('diagnósticos (GET /diagnosticos)', () => {
    it('busca por código o por nombre, sin tildes, y respeta el límite', () => {
      const porCodigo = llamar('GET', '/diagnosticos', undefined, 'q=z73').cuerpo as DiagnosticoDto[];
      expect(porCodigo.map((d) => d.codigo)).toEqual(['Z733']);
      const porNombre = llamar('GET', '/diagnosticos', undefined, 'q=estres').cuerpo as DiagnosticoDto[];
      expect(porNombre.some((d) => d.codigo === 'Z733')).toBeTrue();
      expect((llamar('GET', '/diagnosticos', undefined, 'q=problemas&limite=2').cuerpo as DiagnosticoDto[]).length).toBe(2);
    });

    it('pide al menos dos caracteres', () => {
      expect(llamar('GET', '/diagnosticos', undefined, 'q=z').estado).toBe(400);
    });
  });

  describe('remisiones (§6.3)', () => {
    const caso = (): string => [...almaMockStore.casos.keys()][0];

    it('un especialista por convenio se registra como remisión interna y aparece en el listado', () => {
      const r = llamar('POST', '/derivaciones/internas', { tipoContexto: 'CASO', idContexto: caso(), destino: 'TELEPSIQUIATRIA', motivo: 'Motivo de prueba', consentimiento });
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      const lista = llamar('GET', '/derivaciones/internas', undefined, `tipoContexto=CASO&idContexto=${caso()}`).cuerpo as DerivacionInternaDto[];
      expect(lista.some((d) => d.destino === 'TELEPSIQUIATRIA')).toBeTrue();
    });

    it('los especialistas van en `destinos-internos` con su grupo', () => {
      const destinos = llamar('GET', '/catalogos/destinos-internos').cuerpo as { codigo: string; grupo?: string }[];
      expect(destinos.filter((d) => d.grupo === 'CONVENIO_BIENESTAR').length).toBe(5);
    });

    it('«Otra» sin «¿cuál?» no se guarda; con texto, sí', () => {
      const cuerpo = { tipoContexto: 'CASO', idContexto: caso(), entidad: 'OTRA', motivo: 'Motivo de prueba', fechaActivacion: '2026-12-04', consentimiento };
      expect(Object.keys(detalles(llamar('POST', '/rutas-externas', cuerpo)))).toEqual(['entidadOtra']);
      expect(Object.keys(detalles(llamar('POST', '/rutas-externas', { ...cuerpo, entidadOtra: 'ab' })))).toEqual(['entidadOtra']);
      const ok = llamar('POST', '/rutas-externas', { ...cuerpo, entidadOtra: ' Entidad ficticia ' });
      expect(ok.estado).toBe(201);
      expect((ok.cuerpo as RutaExternaDto).entidadOtra).toBe('Entidad ficticia');
    });

    it('«¿cuál?» solo aplica cuando la entidad es «Otra»', () => {
      const r = llamar('POST', '/rutas-externas', { tipoContexto: 'CASO', idContexto: caso(), entidad: 'FISCALIA', entidadOtra: 'Entidad ficticia', motivo: 'Motivo de prueba', fechaActivacion: '2026-12-04', consentimiento });
      expect(Object.keys(detalles(r))).toEqual(['entidadOtra']);
    });
  });
});
