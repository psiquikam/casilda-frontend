import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';

import { environment } from '../../../environments/environment';
import { DerivacionRecibidaDto } from '../derivaciones-linea-alma/derivaciones-linea-alma.component';
import { RemisionRecibidaDto } from '../remisiones-seguridad/remisiones-seguridad.component';
import { ReporteRecibidoDto } from '../reportes-recibidos/reportes-recibidos.component';

/** Personas, documentos y teléfonos evidentemente ficticios. */
const reporte = (datos: Partial<ReporteRecibidoDto>): ReporteRecibidoDto => ({
  codigo: 'CAS-DEMO-0000', fechaRegistro: '2026-12-15T09:00:00-05:00', ruta: 'Equipo de Atención', anonimo: false,
  porTercero: false, personaAfectada: null, deseaContacto: false, correo: null, whatsapp: null, lugar: null,
  descripcionHechos: 'Relato de ejemplo.', datosCompletos: false, documento: null, solicitudId: null, ...datos,
});

export const REPORTES_DEMO: ReporteRecibidoDto[] = [
  reporte({
    codigo: 'CAS-DEMO-0001', fechaRegistro: '2026-12-16T10:20:00-05:00', personaAfectada: 'Persona Ejemplo Uno',
    datosCompletos: true, documento: 'CC 1000000001', solicitudId: 101, deseaContacto: true,
    correo: 'persona.uno@example.org', whatsapp: '3000000001', lugar: 'Ciudad Universitaria, Bloque 9',
    descripcionHechos: 'Relato de ejemplo: comentarios reiterados durante una actividad académica.',
  }),
  reporte({
    codigo: 'CAS-DEMO-0002', personaAfectada: 'Persona Ejemplo Dos', porTercero: true, datosCompletos: true,
    documento: 'TI 1000000002', solicitudId: 102, lugar: 'Área de la Salud',
    descripcionHechos: 'Relato de ejemplo contado por otra persona.',
  }),
  reporte({
    codigo: 'CAS-DEMO-0003', fechaRegistro: '2026-12-14T18:05:00-05:00', anonimo: true, ruta: 'Línea Alma',
    lugar: 'Fuera de la Universidad', descripcionHechos: 'Relato de ejemplo de un reporte anónimo.',
  }),
  reporte({
    codigo: 'CAS-DEMO-0004', fechaRegistro: '2026-12-13T11:40:00-05:00', personaAfectada: 'Persona Ejemplo Cuatro',
    deseaContacto: true, whatsapp: '3000000004', descripcionHechos: 'Relato de ejemplo sin número de documento.',
  }),
];

export const DERIVACIONES_DEMO: DerivacionRecibidaDto[] = [
  {
    idDerivacion: 'DER-DEMO-01', estado: 'REGISTRADA', fechaRegistro: '2026-12-16T08:30:00-05:00', origen: 'APH',
    codigoOrigen: 'ALMA-DEMO-0001', persona: 'Persona Ejemplo Cinco', documento: '1000000005',
    telefono: '3000000005', motivo: 'Motivo de ejemplo: requiere acompañamiento psicosocial.', peligroInminente: true,
  },
  {
    idDerivacion: 'DER-DEMO-02', estado: 'CERRADA', fechaRegistro: '2026-12-10T15:00:00-05:00', origen: 'PSICOLOGIA',
    codigoOrigen: 'CAS-DEMO-0090', persona: 'Persona Ejemplo Seis', documento: '1000000006', telefono: null,
    motivo: 'Motivo de ejemplo: orientación jurídica.', peligroInminente: false,
  },
];

export const REMISIONES_DEMO: RemisionRecibidaDto[] = [
  {
    id: 1, consecutivoSeguridad: 'SPB-DEMO-00001', fechaRemision: '2026-12-15T19:45:00-05:00',
    destino: 'EQUIPO_ATENCION', persona: 'Persona Ejemplo Siete', documento: '1000000007', telefono: '3000000007',
    motivo: 'Motivo de ejemplo: situación atendida en el campus.', codigoCaso: null,
  },
];

function respuestaDemo(url: string, completos: string | null): unknown {
  if (url.endsWith('/reportes/recibidos')) {
    const content = REPORTES_DEMO.filter((r) => completos === null || String(r.datosCompletos) === completos);
    return { content, totalElements: content.length };
  }
  if (url.endsWith('/derivaciones/internas/recibidas')) return DERIVACIONES_DEMO;
  if (url.endsWith('/remisiones-recibidas')) return REMISIONES_DEMO;
  return null;
}

/** Datos de ejemplo de las pestañas de la Bandeja de reparto. Solo con `environment.entradasSimuladas`. */
export const entradasDemoInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const cuerpo = environment.entradasSimuladas && peticion.method === 'GET'
    ? respuestaDemo(peticion.url.split('?')[0], peticion.params.get('completos'))
    : null;
  return cuerpo === null ? siguiente(peticion) : of(new HttpResponse({ status: 200, body: cuerpo })).pipe(delay(300));
};
