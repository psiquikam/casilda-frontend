import { SIN_BLOQUES, TODOS_LOS_BLOQUES } from '../shared/bloques/bloques-alma';
import { DerivacionInternaDto, PaginaAlma } from '../shared/types/alma-dto';
import { AgendaItemDto, BandejaPsicologiaItemDto, CasoDto, NovedadPsicologiaDto, PrimerContactoRespuestaDto } from '../shared/types/alma-psicologia-dto';
import { DESTINOS_SIN_DERIVACION, GRUPO_CONVENIO_BIENESTAR } from '../shared/types/alma.types';
import { almaMockStore } from './alma-mock-store';
import { RespuestaMock } from './alma-mock-tipos';
import { RUTAS_MOCK_APH } from './aph.handlers';
import { RUTAS_MOCK_PSICOLOGIA } from './psicologia.handlers';

/**
 * Ajustes post-revisión de producto (2026-12): el servidor simulado debe comportarse como se le
 * pedirá al backend. Cada regla nueva va detrás de su bandera; con todas apagadas rige el contrato
 * de siempre (lo fija el último bloque).
 */
describe('manejadores mock: ajustes post-revisión de Psicología', () => {
  const PROFESIONAL = 'Profesional de prueba';
  const OTRA = 'Otra profesional (prueba)';
  const APH = 'Técnico APH (prueba)';
  const HORA = 3_600_000;

  function llamar(metodo: 'GET' | 'POST' | 'PUT' | 'PATCH', ruta: string, cuerpo?: unknown, query = '', usuario = PROFESIONAL): RespuestaMock {
    const candidata = [...RUTAS_MOCK_PSICOLOGIA, ...RUTAS_MOCK_APH].find((r) => r.metodo === metodo && r.patron.test(ruta));
    if (!candidata) throw new Error(`Sin manejador para ${metodo} ${ruta}`);
    return candidata.manejador(
      { metodo, ruta, query: new URLSearchParams(query), cuerpo, usuario, parametros: (ruta.match(candidata.patron) ?? []).slice(1) },
      almaMockStore
    );
  }

  const codigo = (r: RespuestaMock) => (r.cuerpo as { codigo: string }).codigo;
  const detalles = (r: RespuestaMock) => (r.cuerpo as { detalles: Record<string, unknown> }).detalles;
  const novedad = (idAtencion: string) => llamar('GET', `/psicologia/novedades/${idAtencion}`).cuerpo as NovedadPsicologiaDto;
  const futuro = (horas: number) => new Date(Date.now() + horas * HORA).toISOString();
  const pasado = (horas: number) => new Date(Date.now() - horas * HORA).toISOString();
  const consentimiento = { otorgado: true, medio: 'VERBAL', fechaRegistro: new Date().toISOString(), versionTexto: 'v0-provisional' };
  const bandeja = (query = 'estado=PENDIENTE_PSICOLOGIA&page=0&size=100', usuario = PROFESIONAL) =>
    llamar('GET', '/bandeja/psicologia', undefined, query, usuario).cuerpo as PaginaAlma<BandejaPsicologiaItemDto>;

  /** APH crea una atención de una persona sin historial y la deriva a Psicología. */
  function derivarDesdeAph(documento: string): string {
    const creada = llamar('POST', '/atenciones-aph', { canalIngreso: 'LLAMADA', persona: { tipoIdentificacion: 'CC', numeroIdentificacion: documento }, motivoConsulta: 'Motivo' }, '', APH);
    const a = creada.cuerpo as { idAtencion: string; version: number };
    const conTriaje = llamar('PUT', `/atenciones-aph/${a.idAtencion}/triaje`, { version: a.version, triaje: 'ALTO' }, '', APH).cuerpo as { version: number };
    const derivada = llamar('POST', `/atenciones-aph/${a.idAtencion}/derivaciones/psicologia`, { version: conTriaje.version, consentimiento }, '', APH);
    expect(derivada.estado).withContext(JSON.stringify(derivada.cuerpo)).toBe(201);
    return a.idAtencion;
  }

  function tomar(idAtencion: string): NovedadPsicologiaDto {
    const r = llamar('POST', `/bandeja/psicologia/${idAtencion}/tomar`, { version: novedad(idAtencion).version });
    expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(200);
    return r.cuerpo as NovedadPsicologiaDto;
  }

  function contactoEfectivo(idAtencion: string, inicioAtencion: 'AHORA' | 'CONCERTADA' = 'AHORA'): RespuestaMock {
    return llamar('POST', `/psicologia/novedades/${idAtencion}/intentos`, {
      version: novedad(idAtencion).version,
      fechaHora: pasado(0.1),
      resultado: 'CONTACTO_EFECTIVO',
      nota: 'La persona contestó la llamada.',
      inicioAtencion,
      ...(inicioAtencion === 'CONCERTADA' ? { fechaConcertada: futuro(24) } : {})
    });
  }

  const registroValido = (extra: Record<string, unknown> = {}) => ({
    persona: { correoPersonal: 'persona@ejemplo.test' },
    valoracionRiesgo: { nivel: 'MEDIO', descripcion: 'Valoración clínica de prueba suficiente.' },
    dimensiones: [] as string[],
    presuntoAgresor: null,
    relacionadaConViolencias: false,
    ...extra
  });

  function primerContacto(idAtencion: string): RespuestaMock {
    return llamar('POST', `/psicologia/novedades/${idAtencion}/primer-contacto`, {
      version: novedad(idAtencion).version,
      consentimiento,
      ...registroValido(),
      acuerdos: 'Acuerdos de prueba con la persona atendida.',
      proximoControl: futuro(48)
    });
  }

  /** Novedad nueva, tomada, con la atención iniciada y el caso creado. */
  function casoNuevo(documento: string): { idAtencion: string; numeroCaso: string } {
    const idAtencion = derivarDesdeAph(documento);
    tomar(idAtencion);
    expect(contactoEfectivo(idAtencion).estado).toBe(201);
    const r = primerContacto(idAtencion);
    expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
    return { idAtencion, numeroCaso: (r.cuerpo as PrimerContactoRespuestaDto).numeroCaso };
  }

  function destinoInterno(): string {
    const destinos = llamar('GET', '/catalogos/destinos-internos').cuerpo as { codigo: string; grupo?: string }[];
    return destinos.find((d) => !DESTINOS_SIN_DERIVACION.includes(d.codigo) && d.grupo !== GRUPO_CONVENIO_BIENESTAR)!.codigo;
  }

  const remision = (tipoContexto: string, idContexto: string, destino: string, extra: Record<string, unknown> = {}, usuario = PROFESIONAL) =>
    llamar('POST', '/derivaciones/internas', { tipoContexto, idContexto, destino, motivo: 'Motivo de la remisión', consentimiento, perfilOrigen: 'PSICOLOGIA', ...extra }, '', usuario);

  beforeEach(() => {
    almaMockStore.reiniciar();
    almaMockStore.bloques = TODOS_LOS_BLOQUES;
  });

  describe('contacto efectivo (puntos 2 y 4)', () => {
    it('sin contacto efectivo no hay primer contacto ni remisiones de Psicología', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      tomar(idAtencion);
      expect(novedad(idAtencion).atencionIniciada).toBeFalse();
      expect(codigo(primerContacto(idAtencion))).toBe('ATENCION_NO_INICIADA');
      expect(codigo(remision('ATENCION_APH', idAtencion, destinoInterno()))).toBe('ATENCION_NO_INICIADA');
    });

    it('las remisiones de Psicología exigen además tener tomada la novedad', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      expect(codigo(remision('ATENCION_APH', idAtencion, destinoInterno()))).toBe('NOVEDAD_NO_TOMADA');
    });

    it('el contacto efectivo que inicia ahora habilita el primer contacto y las remisiones, con su origen', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      tomar(idAtencion);
      const r = contactoEfectivo(idAtencion);
      expect(r.estado).toBe(201);
      const n = r.cuerpo as NovedadPsicologiaDto;
      expect(n.atencionIniciada).toBeTrue();
      expect(n.contactoEfectivo?.inicioAtencion).toBe('AHORA');
      expect(n.estado).toBe('PENDIENTE_PSICOLOGIA');
      const creada = remision('ATENCION_APH', idAtencion, destinoInterno(), { numeroControl: 1 });
      expect(creada.estado).withContext(JSON.stringify(creada.cuerpo)).toBe(201);
      const d = creada.cuerpo as DerivacionInternaDto;
      expect(d.perfilOrigen).toBe('PSICOLOGIA');
      expect(d.numeroControl).toBe(1);
      expect(d.autor).toBe(PROFESIONAL);
    });

    it('la atención concertada no inicia hasta que se confirma, y se anuncia en la bandeja', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      tomar(idAtencion);
      const n = contactoEfectivo(idAtencion, 'CONCERTADA').cuerpo as NovedadPsicologiaDto;
      expect(n.atencionIniciada).toBeFalse();
      expect(n.contactoEfectivo?.fechaConcertada).toBeTruthy();
      expect(bandeja().items.find((i) => i.idAtencion === idAtencion)?.atencionConcertada).toBeTruthy();
      expect(codigo(primerContacto(idAtencion))).toBe('ATENCION_NO_INICIADA');
      const iniciada = llamar('POST', `/psicologia/novedades/${idAtencion}/iniciar-atencion`, { version: n.version });
      expect(iniciada.estado).toBe(200);
      expect((iniciada.cuerpo as NovedadPsicologiaDto).atencionIniciada).toBeTrue();
      expect(bandeja().items.find((i) => i.idAtencion === idAtencion)?.atencionConcertada).toBeNull();
    });

    it('no se puede iniciar la atención sin un contacto efectivo previo', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      const tomada = tomar(idAtencion);
      expect(codigo(llamar('POST', `/psicologia/novedades/${idAtencion}/iniciar-atencion`, { version: tomada.version }))).toBe('CONTACTO_EFECTIVO_REQUERIDO');
    });

    it('las remisiones de APH no pasan por la regla', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      const r = remision('ATENCION_APH', idAtencion, destinoInterno(), { perfilOrigen: 'APH' }, APH);
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      expect((r.cuerpo as DerivacionInternaDto).perfilOrigen).toBe('APH');
    });
  });

  describe('reserva del código del caso (punto 3)', () => {
    it('reserva el CAS sin subir la versión, es idempotente y el caso nace con ese número', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      tomar(idAtencion);
      contactoEfectivo(idAtencion);
      const antes = novedad(idAtencion).version;
      const reserva = llamar('POST', `/psicologia/novedades/${idAtencion}/reserva-caso`, {});
      expect(reserva.estado).toBe(201);
      const { numeroCaso } = reserva.cuerpo as { numeroCaso: string };
      expect(numeroCaso).toMatch(/^CAS-\d{4}-\d{6}$/);
      const otraVez = llamar('POST', `/psicologia/novedades/${idAtencion}/reserva-caso`, {});
      expect(otraVez.estado).toBe(200);
      expect((otraVez.cuerpo as { numeroCaso: string }).numeroCaso).toBe(numeroCaso);
      expect(novedad(idAtencion).version).toBe(antes);
      expect(novedad(idAtencion).numeroCasoReservado).toBe(numeroCaso);
      expect((primerContacto(idAtencion).cuerpo as PrimerContactoRespuestaDto).numeroCaso).toBe(numeroCaso);
    });

    it('exige la novedad tomada y no reserva si la persona ya tiene un caso activo sin decisión', () => {
      const libre = derivarDesdeAph('1000000001');
      expect(codigo(llamar('POST', `/psicologia/novedades/${libre}/reserva-caso`, {}))).toBe('NOVEDAD_NO_TOMADA');
      const conCaso = derivarDesdeAph('1000000002');
      tomar(conCaso);
      expect(codigo(llamar('POST', `/psicologia/novedades/${conCaso}/reserva-caso`, {}))).toBe('CASO_ACTIVO_EXISTENTE');
    });
  });

  describe('remisiones que se suman sin duplicarse (puntos 6 y 9)', () => {
    it('no abre otra remisión al mismo destino mientras haya una abierta, la haya registrado quien sea', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      const destino = destinoInterno();
      expect(remision('ATENCION_APH', idAtencion, destino, { perfilOrigen: 'APH' }, APH).estado).toBe(201);
      tomar(idAtencion);
      contactoEfectivo(idAtencion);
      const repetida = remision('ATENCION_APH', idAtencion, destino);
      expect(repetida.estado).toBe(409);
      expect(codigo(repetida)).toBe('REMISION_YA_ABIERTA');
      expect(detalles(repetida)['perfilOrigen']).toBe('APH');
    });

    it('las constancias «no aplica» nunca entran en conflicto', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      const constancia = DESTINOS_SIN_DERIVACION[0];
      expect(remision('ATENCION_APH', idAtencion, constancia, { perfilOrigen: 'APH' }, APH).estado).toBe(201);
      expect(remision('ATENCION_APH', idAtencion, constancia, { perfilOrigen: 'APH' }, APH).estado).toBe(201);
    });

    it('el expediente ve las remisiones de la novedad y el conflicto cruza del caso a sus atenciones', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      const destino = destinoInterno();
      tomar(idAtencion);
      contactoEfectivo(idAtencion);
      expect(remision('ATENCION_APH', idAtencion, destino, { numeroControl: 1 }).estado).toBe(201);
      const { numeroCaso } = primerContacto(idAtencion).cuerpo as PrimerContactoRespuestaDto;
      const delCaso = llamar('GET', '/derivaciones/internas', undefined, `tipoContexto=CASO&idContexto=${numeroCaso}`).cuerpo as DerivacionInternaDto[];
      expect(delCaso.map((d) => d.destino)).toContain(destino);
      expect(codigo(remision('CASO', numeroCaso, destino, { numeroControl: 2 }))).toBe('REMISION_YA_ABIERTA');
    });
  });

  describe('controles con Formulario Violeta (punto 7)', () => {
    const control = (numeroCaso: string, extra: Record<string, unknown> = {}) => {
      const caso = llamar('GET', `/casos/${numeroCaso}`).cuerpo as CasoDto;
      return llamar('POST', `/casos/${numeroCaso}/seguimientos`, {
        version: caso.version,
        nota: 'Nota del control de prueba',
        valoracionRiesgo: 'BAJO',
        deseaContinuar: true,
        proximoControl: futuro(72),
        ...extra
      });
    };

    it('cada control guarda su propia foto y no toca el registro del primer contacto', () => {
      const { numeroCaso } = casoNuevo('1000000001');
      const registro = registroValido({ valoracionRiesgo: { nivel: 'BAJO', descripcion: 'Valoración del segundo control.' } });
      const r = control(numeroCaso, { registro });
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      const caso = r.cuerpo as CasoDto;
      expect(caso.seguimientos.at(-1)?.registro?.valoracionRiesgo.descripcion).toBe('Valoración del segundo control.');
      expect(caso.primerContacto?.valoracionRiesgo.nivel).toBe('MEDIO');
      // El expediente muestra lo vigente.
      expect(caso.valoracionRiesgo?.nivel).toBe('BAJO');
      const tercero = control(numeroCaso, { registro: registroValido({ valoracionRiesgo: { nivel: 'ALTO', descripcion: 'Valoración del tercer control.' } }) }).cuerpo as CasoDto;
      expect(tercero.seguimientos.map((s) => s.registro?.valoracionRiesgo.nivel)).toEqual(['BAJO', 'ALTO']);
    });

    it('valida el registro con la lista cerrada del primer contacto y devuelve los campos con el prefijo `registro.`', () => {
      const { numeroCaso } = casoNuevo('1000000001');
      const r = control(numeroCaso, { registro: { ...registroValido(), consentimiento, inventado: 1, valoracionRiesgo: { nivel: 'X', descripcion: '' } } });
      expect(r.estado).toBe(400);
      expect(Object.keys(detalles(r)).sort()).toEqual(['registro.consentimiento', 'registro.inventado', 'registro.valoracionRiesgo.descripcion', 'registro.valoracionRiesgo.nivel']);
    });

    it('un control sin registro sigue siendo válido', () => {
      const { numeroCaso } = casoNuevo('1000000001');
      const r = control(numeroCaso);
      expect(r.estado).toBe(201);
      expect((r.cuerpo as CasoDto).seguimientos.at(-1)?.registro).toBeUndefined();
    });
  });

  describe('controles programados en la bandeja compartida (punto 8)', () => {
    it('el control programado aparece en la bandeja de todo el equipo, ordenado con las novedades', () => {
      const { numeroCaso } = casoNuevo('1000000001');
      const pagina = bandeja(undefined, OTRA);
      const fila = pagina.items.find((i) => i.tipo === 'SEGUIMIENTO' && i.control?.numeroCaso === numeroCaso);
      expect(fila).withContext('el control debe estar en la bandeja').toBeDefined();
      expect(fila?.control?.numeroControl).toBe(2);
      expect(fila?.tomadaPor).toBe(PROFESIONAL);
      expect(fila?.tomadaPorMi).toBeFalse();
      const ahora = Date.now();
      const limites = pagina.items.map((i) => Date.parse(i.sla.venceEn));
      const enPlazo = limites.filter((v) => v > ahora);
      expect(limites.slice(0, enPlazo.length)).toEqual([...enPlazo].sort((a, b) => a - b));
    });

    it('filtra por tipo', () => {
      casoNuevo('1000000001');
      expect(bandeja('tipo=NOVEDAD&page=0&size=100').items.every((i) => i.tipo === 'NOVEDAD')).toBeTrue();
      const controles = bandeja('tipo=SEGUIMIENTO&page=0&size=100').items;
      expect(controles.length).toBeGreaterThanOrEqual(1);
      expect(controles.every((i) => i.tipo === 'SEGUIMIENTO')).toBeTrue();
      expect(llamar('GET', '/bandeja/psicologia', undefined, 'tipo=OTRO').estado).toBe(400);
    });

    it('ordena por columna antes de paginar, con novedades y controles juntos (bandera `ordenBandeja`)', () => {
      casoNuevo('1000000001');
      const nombres = (query: string) => bandeja(query).items.map((i) => i.persona.nombreCompleto);
      const asc = nombres('sort=persona,asc&page=0&size=100');
      expect(asc.length).toBeGreaterThan(2);
      expect(asc).toEqual([...asc].sort((a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })));
      expect(nombres('sort=persona,desc&page=0&size=100')[0]).toBe(asc.at(-1)!);
      // El orden es de toda la bandeja: la primera página trae lo primero del conjunto, no lo primero de «su» página.
      expect(nombres('sort=persona,asc&page=0&size=2')).toEqual(asc.slice(0, 2));
      expect(nombres('sort=persona,asc&page=1&size=2')).toEqual(asc.slice(2, 4));
      expect(bandeja('sort=tipo,desc&page=0&size=100').items[0].tipo).toBe('SEGUIMIENTO');
    });

    it('un orden desconocido es 400, y con la bandera apagada el parámetro no existe', () => {
      expect(llamar('GET', '/bandeja/psicologia', undefined, 'sort=inventada,asc').estado).toBe(400);
      expect(llamar('GET', '/bandeja/psicologia', undefined, 'sort=persona,arriba').estado).toBe(400);
      almaMockStore.bloques = { ...almaMockStore.bloques, ordenBandeja: false };
      expect(llamar('GET', '/bandeja/psicologia', undefined, 'sort=persona,asc').estado).toBe(400);
      expect(llamar('GET', '/bandeja/psicologia', undefined, 'page=0&size=10').estado).toBe(200);
    });

    it('otra profesional toma el control: queda como responsable y pasa a su agenda', () => {
      const { numeroCaso } = casoNuevo('1000000001');
      const caso = llamar('GET', `/casos/${numeroCaso}`, undefined, '', OTRA).cuerpo as CasoDto;
      expect(caso.controlAMiCargo).toBeFalse();
      expect(codigo(llamar('POST', `/casos/${numeroCaso}/control/tomar`, { version: caso.version + 3 }, '', OTRA))).toBe('CONFLICTO_VERSION');
      const r = llamar('POST', `/casos/${numeroCaso}/control/tomar`, { version: caso.version }, '', OTRA);
      expect(r.estado).toBe(200);
      const tomado = r.cuerpo as CasoDto;
      expect(tomado.profesional).toBe(OTRA);
      expect(tomado.controlAMiCargo).toBeTrue();
      const hoy = new Date().toISOString().slice(0, 10);
      const en30 = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
      const agenda = llamar('GET', '/psicologia/agenda', undefined, `desde=${hoy}&hasta=${en30}&alcance=mios`, OTRA).cuerpo as AgendaItemDto[];
      expect(agenda.map((i) => i.numeroCaso)).toContain(numeroCaso);
    });
  });

  describe('cierre en el quinto intento (BE-PI-01)', () => {
    const idCuatroIntentos = `ALMA-${new Date().getFullYear()}-000005`;
    const fallido = (idAtencion: string, extra: Record<string, unknown> = {}) =>
      llamar('POST', `/psicologia/novedades/${idAtencion}/intentos`, {
        version: novedad(idAtencion).version,
        fechaHora: pasado(0.1),
        resultado: 'NO_CONTESTA',
        nota: 'No contesta la llamada.',
        justificacion: 'Intento adicional de prueba.',
        ...extra
      });

    it('la semilla deja una novedad a un intento del cierre', () => {
      expect(novedad(idCuatroIntentos).intentos.length).toBe(4);
    });

    it('el quinto intento sin éxito cierra por «No contacto» y la novedad no admite más', () => {
      tomar(idCuatroIntentos);
      const quinto = fallido(idCuatroIntentos);
      expect(quinto.estado).toBe(201);
      const cerrada = quinto.cuerpo as NovedadPsicologiaDto;
      expect(cerrada.estado).toBe('CERRADO');
      expect(cerrada.cierre?.motivo).toBe('NO_CONTACTO');
      expect(cerrada.cierre?.observacion).toContain('5 intentos');
      expect(cerrada.intentos.length).toBe(5);
      expect(codigo(fallido(idCuatroIntentos))).toBe('NOVEDAD_CERRADA');
    });

    it('el cuarto y el quinto siguen exigiendo justificación', () => {
      tomar(idCuatroIntentos);
      const sin = fallido(idCuatroIntentos, { justificacion: null });
      expect(sin.estado).toBe(400);
      expect(detalles(sin)['justificacion']).toBeDefined();
    });

    it('un contacto efectivo en el quinto intento no cierra la novedad, y ya no caben más intentos', () => {
      tomar(idCuatroIntentos);
      const efectivo = contactoEfectivo(idCuatroIntentos, 'AHORA');
      expect(efectivo.estado).toBe(201);
      expect((efectivo.cuerpo as NovedadPsicologiaDto).estado).toBe('PENDIENTE_PSICOLOGIA');
      const sexto = fallido(idCuatroIntentos);
      expect(sexto.estado).toBe(422);
      expect(codigo(sexto)).toBe('INTENTOS_AGOTADOS');
      expect(detalles(sexto)['maximo']).toBe(5);
    });

    it('con la bandera apagada el quinto intento no cierra: rige el máximo de 9', () => {
      almaMockStore.bloques = { ...almaMockStore.bloques, cierreQuintoIntento: false };
      tomar(idCuatroIntentos);
      const quinto = fallido(idCuatroIntentos);
      expect(quinto.estado).toBe(201);
      expect((quinto.cuerpo as NovedadPsicologiaDto).estado).toBe('PENDIENTE_PSICOLOGIA');
    });
  });

  describe('con las banderas apagadas rige el contrato de siempre', () => {
    beforeEach(() => (almaMockStore.bloques = SIN_BLOQUES));

    it('el primer contacto y las remisiones no exigen contacto efectivo, y la bandeja solo trae novedades', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      tomar(idAtencion);
      const creada = llamar('POST', '/derivaciones/internas', { tipoContexto: 'ATENCION_APH', idContexto: idAtencion, destino: destinoInterno(), motivo: 'Motivo de la remisión', consentimiento });
      expect(creada.estado).toBe(201);
      expect(Object.keys(creada.cuerpo as object)).not.toContain('perfilOrigen');
      const repetida = llamar('POST', '/derivaciones/internas', { tipoContexto: 'ATENCION_APH', idContexto: idAtencion, destino: destinoInterno(), motivo: 'Motivo de la remisión', consentimiento });
      expect(repetida.estado).toBe(201);
      const r = llamar('POST', `/psicologia/novedades/${idAtencion}/primer-contacto`, {
        version: novedad(idAtencion).version,
        consentimiento,
        persona: {},
        valoracionRiesgo: { nivel: 'MEDIO', descripcion: 'Valoración clínica de prueba suficiente.' },
        dimensiones: [],
        presuntoAgresor: null,
        acuerdos: 'Acuerdos de prueba con la persona atendida.',
        proximoControl: futuro(48)
      });
      expect(r.estado).withContext(JSON.stringify(r.cuerpo)).toBe(201);
      const { numeroCaso } = r.cuerpo as PrimerContactoRespuestaDto;
      const items = bandeja('page=0&size=100').items;
      expect(items.some((i) => i.tipo !== undefined || i.control)).toBeFalse();
      const caso = llamar('GET', `/casos/${numeroCaso}`).cuerpo as CasoDto;
      expect(caso.controlAMiCargo).toBeUndefined();
      expect(llamar('POST', `/casos/${numeroCaso}/control/tomar`, { version: caso.version }).estado).toBe(404);
      expect(llamar('POST', `/psicologia/novedades/${idAtencion}/reserva-caso`, {}).estado).toBe(404);
      const conRegistro = llamar('POST', `/casos/${numeroCaso}/seguimientos`, { version: caso.version, nota: 'Nota del control', valoracionRiesgo: 'BAJO', deseaContinuar: false, registro: {} });
      expect(conRegistro.estado).toBe(400);
      expect(Object.keys(detalles(conRegistro))).toEqual(['registro']);
    });

    it('un intento con resultado «Contacto efectivo» o con sus campos se rechaza', () => {
      const idAtencion = derivarDesdeAph('1000000001');
      tomar(idAtencion);
      expect(contactoEfectivo(idAtencion).estado).toBe(400);
    });
  });
});
