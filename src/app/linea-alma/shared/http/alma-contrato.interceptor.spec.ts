import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SIN_BLOQUES, TODOS_LOS_BLOQUES } from '../bloques/bloques-alma';
import { AlmaApiClient } from './alma-api.client';
import { aContratoServidor, almaContratoInterceptor, desdeContratoServidor } from './alma-contrato.interceptor';
import { ErrorAlma } from './alma-error';

/** Contrato real del backend (rama `feat/psicologia-bandeja-novedades`): nombres separados y lista cerrada de campos. */
describe('almaContratoInterceptor', () => {
  const persona = { tipoIdentificacion: 'CC', numeroIdentificacion: '1', nombres: 'Ana María', apellidos: 'Pérez', telefonoPrincipal: '3001234567', fechaNacimiento: '2000-01-01', identidadGenero: 'X', vinculoUniversidad: 'Y' };

  describe('aContratoServidor', () => {
    it('envía primer y segundo nombre/apellido y nunca `nombres` ni `apellidos`', () => {
      const salida = aContratoServidor({ persona }, true) as { persona: Record<string, unknown> };
      expect(salida.persona['nombres']).toBeUndefined();
      expect(salida.persona['apellidos']).toBeUndefined();
      expect(salida.persona['primerNombre']).toBe('Ana');
      expect(salida.persona['segundoNombre']).toBe('María');
      expect(salida.persona['primerApellido']).toBe('Pérez');
      expect(salida.persona['segundoApellido']).toBeNull();
    });

    it('respeta los cuatro campos cuando el formulario ya los trae', () => {
      const salida = aContratoServidor({ persona: { ...persona, primerNombre: 'Juan', segundoNombre: null, primerApellido: 'Gómez', segundoApellido: 'Ruiz' } }, true) as { persona: Record<string, unknown> };
      expect(salida.persona['primerNombre']).toBe('Juan');
      expect(salida.persona['segundoApellido']).toBe('Ruiz');
      expect(salida.persona['nombres']).toBeUndefined();
    });

    it('sin extensiones retira lo que el backend no admite; con extensiones lo conserva', () => {
      const cuerpo = { persona, lugarOcurrencia: 'DENTRO_UDEA', solicitante: { esTercero: true, nombres: 'X', correo: 'a@b.co', parentescoOtro: 'Vecina' } };
      const sin = aContratoServidor(cuerpo, false, SIN_BLOQUES) as { persona: Record<string, unknown>; lugarOcurrencia?: string; solicitante: Record<string, unknown> };
      expect(sin.persona['fechaNacimiento']).toBeUndefined();
      expect(sin.persona['identidadGenero']).toBeUndefined();
      expect(sin.persona['vinculoUniversidad']).toBeUndefined();
      expect(sin.lugarOcurrencia).toBeUndefined();
      expect(sin.solicitante['correo']).toBeUndefined();
      expect(sin.solicitante['parentescoOtro']).toBeUndefined();
      expect(sin.solicitante['nombres']).toBe('X');
      const con = aContratoServidor(cuerpo, true) as { persona: Record<string, unknown>; lugarOcurrencia?: string };
      expect(con.persona['fechaNacimiento']).toBe('2000-01-01');
      expect(con.lugarOcurrencia).toBe('DENTRO_UDEA');
    });

    describe('bloques del Formulario Violeta', () => {
      const violeta = {
        persona: { ...persona, sexo: 'MUJER', municipio: '05001', discapacidades: ['OTRA'] },
        dimensiones: ['ANSIEDAD'],
        relacionadaConViolencias: true,
        tipologiaViolencias: [{ tipo: 'FISICA', subtipos: [] }],
        contextoHechos: { lugar: 'DENTRO_UDEA' },
        presuntoAgresor: { nombres: 'Persona', vinculo: 'OTRO', vinculoOtro: 'Vecino', vinculoUdea: 'EXTERNO' },
        evaluacion: { diagnosticoPrincipal: 'Z733' },
        entidadOtra: 'Entidad ficticia'
      };
      type Salida = Record<string, unknown> & { persona: Record<string, unknown>; presuntoAgresor: Record<string, unknown> };

      it('con las banderas apagadas no sale a la red ningún campo nuevo', () => {
        const salida = aContratoServidor(violeta, false, SIN_BLOQUES) as Salida;
        for (const campo of ['relacionadaConViolencias', 'tipologiaViolencias', 'contextoHechos', 'evaluacion', 'entidadOtra']) expect(salida[campo]).withContext(campo).toBeUndefined();
        for (const campo of ['sexo', 'municipio', 'discapacidades', 'fechaNacimiento']) expect(salida.persona[campo]).withContext(campo).toBeUndefined();
        expect(salida.presuntoAgresor).toEqual({ nombres: 'Persona', vinculo: 'OTRO' });
        expect(salida['dimensiones']).toEqual(['ANSIEDAD']);
      });

      it('con las banderas encendidas viajan, y la caracterización ampliada habilita los tres campos de extensiones', () => {
        const salida = aContratoServidor(violeta, false, TODOS_LOS_BLOQUES) as Salida;
        expect(salida['relacionadaConViolencias']).toBeTrue();
        expect(salida['evaluacion']).toEqual({ diagnosticoPrincipal: 'Z733' });
        expect(salida.persona['sexo']).toBe('MUJER');
        expect(salida.persona['fechaNacimiento']).toBe('2000-01-01');
        expect(salida.presuntoAgresor['vinculoUdea']).toBe('EXTERNO');
        expect(salida['entidadOtra']).toBe('Entidad ficticia');
      });

      it('cada bandera retira solo lo suyo', () => {
        const salida = aContratoServidor(violeta, false, { ...SIN_BLOQUES, evaluacion: true }) as Salida;
        expect(salida['evaluacion']).toBeDefined();
        expect(salida['relacionadaConViolencias']).toBeUndefined();
        expect(salida.persona['sexo']).toBeUndefined();
      });
    });

    describe('ajustes post-revisión (2026-12)', () => {
      const intento = { resultado: 'CONTACTO_EFECTIVO', nota: 'Contestó', inicioAtencion: 'CONCERTADA', fechaConcertada: '2026-12-10T15:00:00.000Z' };
      const remision = { destino: 'EA', motivo: 'Motivo', perfilOrigen: 'PSICOLOGIA', numeroControl: 2 };
      const control = { nota: 'Nota del control', deseaContinuar: false, registro: { dimensiones: [] } };

      it('con las banderas apagadas no sale a la red ningún campo nuevo', () => {
        expect(aContratoServidor(intento, false, SIN_BLOQUES)).toEqual({ resultado: 'CONTACTO_EFECTIVO', nota: 'Contestó' });
        expect(aContratoServidor(remision, false, SIN_BLOQUES)).toEqual({ destino: 'EA', motivo: 'Motivo' });
        expect(aContratoServidor(control, false, SIN_BLOQUES)).toEqual({ nota: 'Nota del control', deseaContinuar: false });
      });

      it('cada campo viaja con su bandera; el origen de la remisión, con cualquiera de las dos', () => {
        const soloContacto = { ...SIN_BLOQUES, contactoEfectivo: true };
        expect(aContratoServidor(intento, false, soloContacto)).toEqual(intento);
        expect(aContratoServidor(remision, false, soloContacto)).toEqual({ destino: 'EA', motivo: 'Motivo', perfilOrigen: 'PSICOLOGIA' });
        expect(aContratoServidor(control, false, soloContacto)).toEqual({ nota: 'Nota del control', deseaContinuar: false });
        const soloControles = { ...SIN_BLOQUES, controlesVioleta: true };
        expect(aContratoServidor(remision, false, soloControles)).toEqual(remision);
        expect((aContratoServidor(control, false, soloControles) as Record<string, unknown>)['registro']).toBeDefined();
        expect(aContratoServidor(intento, false, soloControles)).toEqual({ resultado: 'CONTACTO_EFECTIVO', nota: 'Contestó' });
      });
    });

    it('no modifica el cuerpo original ni toca lo que no es un objeto', () => {
      const original = { persona: { ...persona } };
      aContratoServidor(original, false);
      expect(original.persona.nombres).toBe('Ana María');
      expect(aContratoServidor(null, false)).toBeNull();
    });
  });

  describe('desdeContratoServidor', () => {
    it('recompone `nombres` y `apellidos` donde el backend manda los cuatro campos, también en listas', () => {
      const respuesta = desdeContratoServidor({ persona: { primerNombre: 'Ana', segundoNombre: 'María', primerApellido: 'Pérez', segundoApellido: null }, items: [{ persona: { primerNombre: 'Luis', primerApellido: 'Mora' } }] }) as {
        persona: Record<string, unknown>;
        items: { persona: Record<string, unknown> }[];
      };
      expect(respuesta.persona['nombres']).toBe('Ana María');
      expect(respuesta.persona['apellidos']).toBe('Pérez');
      expect(respuesta.items[0].persona['nombres']).toBe('Luis');
    });

    it('deja igual lo que ya trae `nombres` o no tiene nombres', () => {
      expect(desdeContratoServidor({ persona: { nombres: 'Ya viene' } })).toEqual({ persona: { nombres: 'Ya viene' } });
      expect(desdeContratoServidor([1, 'a', null])).toEqual([1, 'a', null]);
    });

    it('no recorre ni copia el contenido binario', () => {
      const archivo = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
      expect(desdeContratoServidor(archivo)).toBe(archivo);
      expect(aContratoServidor(archivo, false)).toBe(archivo);
    });
  });

  /** Con el servidor real (sin mock) la descarga pasa por esta capa: antes llegaba convertida en `{}`. */
  describe('descargas (`responseType: blob`)', () => {
    const RUTA = `${AlmaApiClient.PREFIJO}/casos/CAS-2026-000001/pdf`;
    let api: AlmaApiClient;
    let http: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([almaContratoInterceptor])), provideHttpClientTesting()] });
      api = TestBed.inject(AlmaApiClient);
      http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('entrega el archivo tal como lo envió el servidor', async () => {
      const pdf = new Blob(['%PDF-1.4 contenido'], { type: 'application/pdf' });
      let recibido: Blob | undefined;
      api.descargar('/casos/CAS-2026-000001/pdf').subscribe((archivo) => (recibido = archivo));
      const peticion = http.expectOne(RUTA);
      expect(peticion.request.responseType).toBe('blob');
      peticion.flush(pdf);
      expect(recibido).toBe(pdf);
      expect(await recibido?.text()).toBe('%PDF-1.4 contenido');
    });

    it('lee el `codigo` de un error que llega como Blob', (done) => {
      const cuerpo = new Blob([JSON.stringify({ codigo: 'PDF_NO_DISPONIBLE', mensaje: 'texto del servidor', detalles: {} })], { type: 'application/json' });
      api.descargar('/casos/CAS-2026-000001/pdf').subscribe({
        next: () => done.fail('no debía responder con éxito'),
        error: (e: ErrorAlma) => {
          expect(e.estado).toBe(422);
          expect(e.tipo).toBe('regla-negocio');
          expect(e.codigo).toBe('PDF_NO_DISPONIBLE');
          expect(e.mensaje).toContain('cuando el caso esté cerrado');
          done();
        }
      });
      http.expectOne(RUTA).flush(cuerpo, { status: 422, statusText: 'Unprocessable Entity' });
    });

    it('un error binario sin JSON se clasifica por su estado', (done) => {
      api.descargar('/casos/CAS-2026-000001/pdf').subscribe({
        next: () => done.fail('no debía responder con éxito'),
        error: (e: ErrorAlma) => {
          expect(e.tipo).toBe('sin-permiso');
          expect(e.codigo).toBeNull();
          done();
        }
      });
      http.expectOne(RUTA).flush(new Blob(['<html>403</html>'], { type: 'text/html' }), { status: 403, statusText: 'Forbidden' });
    });

    it('las respuestas JSON siguen pasando por la capa de contrato', () => {
      let persona: Record<string, unknown> | undefined;
      api.get<{ persona: Record<string, unknown> }>('/casos/CAS-2026-000001').subscribe((caso) => (persona = caso.persona));
      http.expectOne(`${AlmaApiClient.PREFIJO}/casos/CAS-2026-000001`).flush({ persona: { primerNombre: 'Ana', primerApellido: 'Pérez' } });
      expect(persona?.['nombres']).toBe('Ana');
      expect(persona?.['apellidos']).toBe('Pérez');
    });
  });
});
