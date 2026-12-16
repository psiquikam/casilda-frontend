import { Injectable, inject, signal } from '@angular/core';
import { CasoAsociado, EquipoUad, EventoHistorial, FaseUad, TipoEventoHistorial } from '../../contratos/uad-api.types';
import { CasoUadMock, NoticiaMock, sembrarCasosPorPersona, sembrarCasosUad, sembrarHistorialCasos, sembrarNoticias } from './uad-mock-seed';

/**
 * Estado en memoria del «servidor» simulado UAD. Es único en la aplicación (`providedIn: 'root'`) para
 * que la queja anónima radicada en la ruta pública aparezca en la bandeja NDA, como pasaría con el
 * servidor real. Solo se instancia si algún adaptador mock lo pide: con `'http'` nunca se crea.
 * Se reinicia al recargar la página. **No** escribe en `localStorage`/`sessionStorage`.
 */
@Injectable({ providedIn: 'root' })
export class UadMockStore {
  noticias: NoticiaMock[] = sembrarNoticias();
  casosPorPersona: Map<string, CasoAsociado[]> = sembrarCasosPorPersona();
  casosUad: CasoUadMock[] = sembrarCasosUad();
  historial = new Map<string, EventoHistorial[]>();
  /** Historial de actuaciones por caso UAD (append-only, UAD-HIS-02). */
  historialCasos = new Map<string, EventoHistorial[]>();
  /** Últimos `casoId` devueltos por la consulta de casos asociados, por noticia (para validar vínculos). */
  casosConsultados = new Map<string, string[]>();
  private secuenciaCaso = 700;
  private secuenciaEvento = 1;

  constructor() {
    for (const n of this.noticias) {
      this.registrarEvento(n.noticiaId, 'NOTICIA_RECIBIDA', `Se registró la noticia ${n.consecutivo}.`, {
        fecha: n.fechaRecepcion,
        estadoNuevo: 'RECIBIDA'
      });
    }
    for (const [casoUadId, eventos] of sembrarHistorialCasos()) {
      for (const e of eventos) {
        this.registrarEventoCaso(casoUadId, e.tipo, e.descripcion, {
          fecha: e.fecha,
          equipo: e.equipo,
          fase: e.fase,
          profesional: 'Profesional ficticio',
          observaciones: e.observaciones ?? null
        });
      }
    }
  }

  buscarCaso(casoUadId: string): CasoUadMock | undefined {
    return this.casosUad.find((c) => c.casoUadId === casoUadId);
  }

  /** Agrega un evento al historial del caso y lo devuelve. Nunca reemplaza ni borra (UAD-HIS-02/06). */
  registrarEventoCaso(
    casoUadId: string,
    tipo: TipoEventoHistorial,
    descripcion: string,
    extra: Partial<Pick<EventoHistorial, 'fecha' | 'profesional' | 'equipo' | 'estadoAnterior' | 'estadoNuevo' | 'observaciones'>> & {
      fase?: FaseUad | null;
    } = {}
  ): EventoHistorial {
    const evento: EventoHistorial = {
      eventoId: this.siguienteId('evc'),
      tipo,
      fecha: extra.fecha ?? new Date().toISOString(),
      descripcion,
      profesional: extra.profesional ?? null,
      equipo: extra.equipo ?? null,
      fase: extra.fase ?? null,
      estadoAnterior: extra.estadoAnterior ?? null,
      estadoNuevo: extra.estadoNuevo ?? null,
      observaciones: extra.observaciones ?? null
    };
    this.historialCasos.set(casoUadId, [...(this.historialCasos.get(casoUadId) ?? []), evento]);
    return evento;
  }

  /**
   * Radica una NDA como lo haría el servidor: consecutivo de la secuencia NDA (UAD-ID-02), estado
   * `RECIBIDA`, origen `FORMULARIO_ANONIMO`, sin reportante, contacto ni clave de persona (UAD-NOT-04).
   */
  radicarNda(datos: { descripcionHechos: string; lugarOcurrencia: string | null; presuntoResponsable: string | null; vinculacionDeclarada: NoticiaMock['vinculacionDeclarada'] }): NoticiaMock {
    const anio = new Date().getFullYear();
    const siguiente =
      Math.max(0, ...this.noticias.filter((n) => n.tipo === 'NDA').map((n) => Number(n.consecutivo.slice(-6)) || 0)) + 1;
    const noticia: NoticiaMock = {
      noticiaId: this.siguienteId('mock-nda'),
      consecutivo: `NDA-${anio}-${String(siguiente).padStart(6, '0')}`,
      tipo: 'NDA',
      casoId: null,
      expedienteUad: null,
      casoUadId: null,
      origen: { tipo: 'FORMULARIO_ANONIMO', actorRemitente: null },
      fechaRecepcion: new Date().toISOString(),
      estado: 'RECIBIDA',
      version: 1,
      vinculacionDeclarada: datos.vinculacionDeclarada,
      vinculacionClasificada: null,
      reportante: null,
      personaAfectada: null,
      hechos: { descripcion: datos.descripcionHechos, lugarOcurrencia: datos.lugarOcurrencia, presuntoResponsable: datos.presuntoResponsable },
      evidencias: [],
      solicitudInformacion: null,
      revisionConcurrente: null,
      telefono: null,
      correo: null,
      personaClave: null,
      reportanteConCuenta: false,
      decision: null
    };
    this.noticias.push(noticia);
    this.registrarEvento(noticia.noticiaId, 'NOTICIA_RECIBIDA', `Se registró la noticia ${noticia.consecutivo} (formulario de queja anónima).`, {
      fecha: noticia.fechaRecepcion,
      estadoNuevo: 'RECIBIDA'
    });
    return noticia;
  }

  buscar(noticiaId: string): NoticiaMock | undefined {
    return this.noticias.find((n) => n.noticiaId === noticiaId);
  }

  /** ID de caso CASILDA nuevo: lo asigna el «servidor», nunca la interfaz (UAD-ID-05). */
  siguienteCasoId(): string {
    return `CAS-2026-${String(this.secuenciaCaso++).padStart(6, '0')}`;
  }

  siguienteId(prefijo: string): string {
    return `${prefijo}-${this.secuenciaEvento++}`;
  }

  registrarEvento(
    noticiaId: string,
    tipo: TipoEventoHistorial,
    descripcion: string,
    extra: Partial<Pick<EventoHistorial, 'fecha' | 'profesional' | 'equipo' | 'estadoAnterior' | 'estadoNuevo' | 'observaciones'>> = {}
  ): void {
    const lista = this.historial.get(noticiaId) ?? [];
    // Append-only: nunca se reemplaza ni se borra un evento (UAD-HIS-02, UAD-NOT-12).
    lista.push({
      eventoId: this.siguienteId('ev'),
      tipo,
      fecha: extra.fecha ?? new Date().toISOString(),
      descripcion,
      profesional: extra.profesional ?? null,
      equipo: extra.equipo ?? null,
      fase: null,
      estadoAnterior: extra.estadoAnterior ?? null,
      estadoNuevo: extra.estadoNuevo ?? null,
      observaciones: extra.observaciones ?? null
    });
    this.historial.set(noticiaId, lista);
  }
}

/**
 * Controles de **demostración** del mock (no forman parte del puerto ni del contrato).
 * - `equipoSimulado`: con qué equipos actúa ADMIN. Por defecto `'AMBOS'`, como en el servidor (decisión P2);
 *   uno solo sirve para mostrar la bandeja de cada equipo en la demo. El backend nunca acepta el equipo
 *   desde el cliente.
 * - `fallarSiguiente`: fuerza el código HTTP de la próxima respuesta (estados de error de la UI).
 */
@Injectable()
export class UadSimulacionService {
  readonly equipoSimulado = signal<EquipoUad | 'AMBOS'>('AMBOS');
  readonly fallarSiguiente = signal<number | null>(null);
  private readonly store = inject(UadMockStore);

  /** Otra persona cambia la noticia: sube la versión. La próxima acción con la versión vieja recibe 409. */
  simularCambioConcurrente(noticiaId: string, equipo: EquipoUad): void {
    const n = this.store.buscar(noticiaId);
    if (!n) return;
    n.version += 1;
    n.revisionConcurrente = { desde: new Date().toISOString(), equipo };
    this.store.registrarEvento(noticiaId, 'ASIGNADA_EQUIPO', 'Otra persona abrió la evaluación de esta noticia (simulado).', {
      profesional: 'Profesional ficticio',
      equipo
    });
  }

  /** El reportante responde desde «Mis reportes disciplinarios» (Entrega 3): `PENDIENTE_SUBSANACION` → `SUBSANACION_RECIBIDA`. */
  simularRespuestaReportante(noticiaId: string): boolean {
    const n = this.store.buscar(noticiaId);
    if (!n || n.estado !== 'PENDIENTE_SUBSANACION' || !n.solicitudInformacion) return false;
    n.estado = 'SUBSANACION_RECIBIDA';
    n.version += 1;
    n.solicitudInformacion = {
      ...n.solicitudInformacion,
      respondida: true,
      respuesta: 'Respuesta ficticia del reportante: los hechos ocurrieron el 3 de noviembre en horas de la tarde.',
      fechaRespuesta: new Date().toISOString()
    };
    this.store.registrarEvento(noticiaId, 'SUBSANACION_RECIBIDA', 'El reportante respondió la solicitud desde «Mis reportes disciplinarios» (simulado).', {
      estadoAnterior: 'PENDIENTE_SUBSANACION',
      estadoNuevo: 'SUBSANACION_RECIBIDA'
    });
    return true;
  }
}
