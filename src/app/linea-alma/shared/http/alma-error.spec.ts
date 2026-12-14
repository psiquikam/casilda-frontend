import { HttpErrorResponse } from '@angular/common/http';
import { conCuerpoLegible, esErrorAlma, interpretarErrorAlma } from './alma-error';

function http(status: number, error: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('interpretarErrorAlma', () => {
  it('clasifica cada estado HTTP del contrato', () => {
    expect(interpretarErrorAlma(http(0)).tipo).toBe('red');
    expect(interpretarErrorAlma(http(401)).tipo).toBe('sin-sesion');
    expect(interpretarErrorAlma(http(403)).tipo).toBe('sin-permiso');
    expect(interpretarErrorAlma(http(404)).tipo).toBe('no-encontrado');
    expect(interpretarErrorAlma(http(409)).tipo).toBe('conflicto');
    expect(interpretarErrorAlma(http(422)).tipo).toBe('regla-negocio');
    expect(interpretarErrorAlma(http(400)).tipo).toBe('validacion');
    expect(interpretarErrorAlma(http(503)).tipo).toBe('servidor');
  });

  it('el límite de consultas (429) tiene trato propio y no se confunde con una falla del servidor', () => {
    const e = interpretarErrorAlma(http(429, { codigo: 'DEMASIADAS_CONSULTAS', mensaje: 'rate limit' }));
    expect(e.tipo).toBe('limite');
    expect(e.mensaje).toContain('Espere un momento');
    expect(e.mensaje).not.toContain('rate limit');
  });

  it('conserva el código de los 401 y 403 del servidor (`NO_AUTENTICADO`, `SIN_PERMISO`)', () => {
    const sinSesion = interpretarErrorAlma(http(401, { codigo: 'NO_AUTENTICADO', mensaje: 'x', detalles: {} }));
    expect(sinSesion.tipo).toBe('sin-sesion');
    expect(sinSesion.codigo).toBe('NO_AUTENTICADO');
    const sinPermiso = interpretarErrorAlma(http(403, { codigo: 'SIN_PERMISO', mensaje: 'x', detalles: {} }));
    expect(sinPermiso.tipo).toBe('sin-permiso');
    expect(sinPermiso.codigo).toBe('SIN_PERMISO');
    expect(sinPermiso.mensaje).toContain('no tiene permiso');
  });

  it('usa un mensaje propio y neutro para los códigos de negocio conocidos', () => {
    const e = interpretarErrorAlma(http(422, { codigo: 'CONSENTIMIENTO_REQUERIDO', mensaje: 'texto técnico del servidor' }));
    expect(e.codigo).toBe('CONSENTIMIENTO_REQUERIDO');
    expect(e.mensaje).toContain('consentimiento');
    expect(e.mensaje).not.toContain('texto técnico');
  });

  it('el conflicto de remisión ya tomada explica qué ocurrió sin culpar a nadie', () => {
    const e = interpretarErrorAlma(http(409, { codigo: 'REMISION_YA_TOMADA', mensaje: 'x', detalles: { tomadaEn: '2026-11-06T09:00:00-05:00' } }));
    expect(e.tipo).toBe('conflicto');
    expect(e.mensaje).toMatch(/Otra persona del equipo/);
    expect(e.detalles['tomadaEn']).toBeDefined();
  });

  it('no filtra detalles técnicos en un error 5xx', () => {
    const e = interpretarErrorAlma(http(500, { message: 'NullPointerException en AtencionService' }));
    expect(e.mensaje).not.toContain('NullPointer');
    expect(e.mensaje).toContain('lo que escribió no se perdió');
  });

  it('extrae los errores por campo de `detalles` y de `validationErrors`', () => {
    const deContrato = interpretarErrorAlma(http(400, { codigo: 'VALIDACION', mensaje: 'Revise.', detalles: { 'persona.numeroIdentificacion': 'Escriba el número.' } }));
    expect(deContrato.camposInvalidos['persona.numeroIdentificacion']).toBe('Escriba el número.');

    const deBackend = interpretarErrorAlma(http(400, { message: 'inválido', validationErrors: { motivo: 'Falta el motivo.' } }));
    expect(deBackend.camposInvalidos['motivo']).toBe('Falta el motivo.');
  });

  it('es idempotente: un error ya traducido se devuelve igual', () => {
    const primero = interpretarErrorAlma(http(404));
    expect(esErrorAlma(primero)).toBeTrue();
    expect(interpretarErrorAlma(primero)).toBe(primero);
  });

  it('un valor que no es HTTP produce un error genérico en vez de romper', () => {
    expect(interpretarErrorAlma(new Error('boom')).tipo).toBe('servidor');
  });
});

describe('conCuerpoLegible', () => {
  it('convierte en objeto el cuerpo JSON que llegó como Blob', async () => {
    const original = http(404, new Blob([JSON.stringify({ codigo: 'CASO_NO_ENCONTRADO', mensaje: 'x' })], { type: 'application/json' }));
    const legible = await conCuerpoLegible(original);
    const e = interpretarErrorAlma(legible);
    expect(e.estado).toBe(404);
    expect(e.codigo).toBe('CASO_NO_ENCONTRADO');
  });

  it('devuelve el mismo error si el cuerpo no es un Blob o no trae JSON', async () => {
    const json = http(422, { codigo: 'CASO_CERRADO' });
    expect(await conCuerpoLegible(json)).toBe(json);
    const html = http(403, new Blob(['<html></html>'], { type: 'text/html' }));
    expect(await conCuerpoLegible(html)).toBe(html);
    const vacio = http(500, new Blob([]));
    expect(await conCuerpoLegible(vacio)).toBe(vacio);
    const otro = new Error('boom');
    expect(await conCuerpoLegible(otro)).toBe(otro);
  });
});
