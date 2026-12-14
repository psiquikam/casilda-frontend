import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../../../environments/environment';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { ConCambiosPendientes } from '../../../../core/navegacion/cambios-sin-guardar.guard';
import { AlertaGestionSimultaneaComponent } from '../../../shared/components/alerta-gestion-simultanea/alerta-gestion-simultanea.component';
import { AuditTrailComponent } from '../../../shared/components/audit-trail/audit-trail.component';
import { NotasTimelineComponent } from '../../../shared/components/notas-timeline/notas-timeline.component';
import { PanelDerivacionesComponent } from '../../../shared/components/panel-derivaciones/panel-derivaciones.component';
import { SlaBadgeComponent } from '../../../shared/components/sla-badge/sla-badge.component';
import { BloqueoOptimista } from '../../../shared/concurrencia/bloqueo-optimista';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { AlmaPermisosService } from '../../../shared/permisos/alma-permisos.service';
import { bloqueActivo } from '../../../shared/bloques/bloques-alma';
import { DetalleResolucionRecontactoDto, PrimerContactoRespuestaDto } from '../../../shared/types/alma-psicologia-dto';
import {
  ETIQUETA_CANAL_INGRESO,
  ETIQUETA_DECISION_RECONTACTO,
  ETIQUETA_ESTADO_ATENCION,
  ETIQUETA_ORIGEN_REMISION,
  ETIQUETA_TRIAJE
} from '../../../shared/types/alma.types';
import { DatosPersonaComponent } from '../../components/datos-persona/datos-persona.component';
import { IntentosContactoComponent } from '../../components/intentos-contacto/intentos-contacto.component';
import { PrimerContactoComponent } from '../../components/primer-contacto/primer-contacto.component';
import { ESTADO_EXPEDIENTE_RECIEN_CREADO } from '../caso/expediente-recien-creado';
import { NotificacionesPsicologiaService } from '../../services/notificaciones-psicologia.service';
import { NovedadPsicologia, NovedadesPsicologiaService } from '../../services/novedades-psicologia.service';
import { RecontactosPsicologiaService } from '../../services/recontactos-psicologia.service';

/**
 * Gestión de la novedad — `/linea-alma/psicologia/novedades/:idAtencion` (J-1.2, J-1.3, J-1.4).
 *
 * Detalle de lo que entregó APH (notas APH de solo lectura, triaje **no editable** por
 * RN-ALMA-04, consentimiento, derivaciones previas) y marca de recontacto; **Tomar** / **Liberar**
 * con bloqueo optimista (`BloqueoOptimista`, RNF-ALMA-001); protocolo de intentos; primer
 * contacto efectivo que crea el `CAS-…` y redirige al expediente.
 *
 * Si el recontacto de la novedad ya se resolvió, muestra la decisión y su nota
 * (`GET /psicologia/recontactos/{id}/resolucion`): la nota no llega en la novedad.
 */
@Component({
  selector: 'app-novedad-page',
  imports: [
    DatePipe,
    RouterLink,
    MatIconModule,
    AlertaGestionSimultaneaComponent,
    AuditTrailComponent,
    DatosPersonaComponent,
    IntentosContactoComponent,
    NotasTimelineComponent,
    PanelDerivacionesComponent,
    PrimerContactoComponent,
    SlaBadgeComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './novedad.page.html',
  styleUrl: './novedad.page.scss'
})
export class NovedadPage implements OnInit, ConCambiosPendientes {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(NovedadesPsicologiaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly notificaciones = inject(NotificacionesPsicologiaService);
  private readonly recontactos = inject(RecontactosPsicologiaService);
  protected readonly permisos = inject(AlmaPermisosService);

  private readonly primerContacto = viewChild(PrimerContactoComponent);
  private readonly idAtencion = this.route.snapshot.paramMap.get('idAtencion') ?? '';

  protected readonly demo = Object.values(environment.lineaAlma.mocks).some(Boolean);
  /** Campos y servicios que el backend real aún no admite (ver `environment.lineaAlma.extensiones`). */
  protected readonly extensiones = environment.lineaAlma.extensiones;
  protected readonly etiquetaEstado = ETIQUETA_ESTADO_ATENCION;
  protected readonly etiquetaCanal = ETIQUETA_CANAL_INGRESO;
  protected readonly etiquetaOrigen = ETIQUETA_ORIGEN_REMISION;
  protected readonly etiquetaTriaje = ETIQUETA_TRIAJE;
  protected readonly etiquetaDecision = ETIQUETA_DECISION_RECONTACTO;

  /** Recurso versionado: tomar, liberar e intentos envían la `version` leída. */
  protected readonly bloqueo = new BloqueoOptimista<NovedadPsicologia>({
    recargar: () => this.servicio.obtener(this.idAtencion),
    alConflicto: () => this.notificacion.info('La novedad cambió mientras la revisaba. Cargamos la versión más reciente.')
  });
  protected readonly novedad = this.bloqueo.recurso;
  protected readonly cargando = signal(true);
  protected readonly error = signal<ErrorAlma | null>(null);
  protected readonly mostrarPrimerContacto = signal(false);
  protected readonly versionAuditoria = signal(0);
  /** Decisión ya tomada sobre el recontacto de esta novedad, si la hay. */
  protected readonly resolucion = signal<DetalleResolucionRecontactoDto | null>(null);

  protected readonly puedeEditar = computed(() => this.permisos.tiene('alma.psicologia.editar'));
  protected readonly puedeVerClinico = computed(() => this.permisos.tiene('alma.notasClinicas.consultar'));
  /** El historial de cambios solo lo sirve el servidor a Coordinación y Administración. */
  protected readonly puedeVerAuditoria = computed(() => this.permisos.tiene('alma.auditoria.consultar'));
  protected readonly puedeTomar = computed(() => {
    const n = this.novedad();
    return !!n && n.pendiente && !n.tomadaPor && this.puedeEditar();
  });
  protected readonly puedeLiberar = computed(() => {
    const n = this.novedad();
    return !!n && n.pendiente && n.tomadaPorMi && this.puedeEditar();
  });
  protected readonly gestionando = computed(() => {
    const n = this.novedad();
    return !!n && n.pendiente && n.tomadaPorMi && this.puedeEditar();
  });
  protected readonly contexto = computed(() => ({ tipo: 'ATENCION_APH' as const, id: this.novedad()?.idAtencion ?? '' }));

  /**
   * Bandera `contactoEfectivo` (ajustes post-revisión, puntos 2 y 4): «Datos de la persona» se abre con
   * un contacto efectivo registrado, y el primer contacto y las derivaciones solo cuando la atención
   * inicia. Sin la bandera rige el flujo anterior.
   */
  protected readonly exigeContacto = bloqueActivo('contactoEfectivo');
  protected readonly atencionIniciada = computed(() => !this.exigeContacto || this.novedad()?.atencionIniciada === true);
  protected readonly verDatosPersona = computed(() => this.extensiones && (!this.exigeContacto || !!this.novedad()?.contactoEfectivo));
  /** Hay un contacto efectivo con la atención concertada para otra fecha y todavía no inicia. */
  protected readonly concertadaPendiente = computed(() => {
    const n = this.novedad();
    if (!this.exigeContacto || !n?.pendiente || n.atencionIniciada) return null;
    return n.contactoEfectivo?.inicioAtencion === 'CONCERTADA' ? n.contactoEfectivo : null;
  });
  /**
   * Mientras la persona no contesta (bandera `contactoEfectivo`) Psicología no registra remisiones:
   * el panel solo deja consultar las de APH y, si APH no registró ninguna, no se muestra.
   */
  protected readonly antesDelContacto = computed(() => this.exigeContacto && !this.atencionIniciada());
  /** El panel tiene algo que mostrar: remisiones, o el aviso de que no pudo cargarlas. `false` mientras carga. */
  protected readonly hayRemisionesPrevias = signal(false);
  protected readonly sinRemisionesPrevias = computed(() => this.antesDelContacto() && !this.hayRemisionesPrevias());
  /** La atención ya inició pero el formulario del primer contacto está cerrado (se canceló o se recargó la página). */
  protected readonly puedeRetomarPrimerContacto = computed(
    () => this.exigeContacto && this.gestionando() && this.atencionIniciada() && !this.mostrarPrimerContacto()
  );
  private atencionIniciadaVista = false;

  constructor() {
    effect(() => {
      const novedad = this.novedad();
      if (novedad) untracked(() => this.consultarResolucion(novedad));
    });
    // Al iniciar la atención (o al recargar con la atención ya iniciada) se abre el primer contacto una vez.
    effect(() => {
      const iniciada = this.exigeContacto && this.novedad()?.atencionIniciada === true && this.gestionando();
      untracked(() => {
        if (iniciada && !this.atencionIniciadaVista) this.mostrarPrimerContacto.set(true);
        this.atencionIniciadaVista = iniciada;
      });
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  tieneCambiosPendientes(): boolean {
    return this.primerContacto()?.tieneCambiosPendientes() ?? false;
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.bloqueo.cargar().subscribe({
      next: () => {
        this.cargando.set(false);
        this.versionAuditoria.update((v) => v + 1);
      },
      error: (e: ErrorAlma) => {
        this.error.set(e);
        this.cargando.set(false);
      }
    });
  }

  /**
   * La novedad no dice si su recontacto ya se resolvió, así que se pregunta aparte, una sola vez
   * por sesión (el servicio lo recuerda). No se pregunta cuando la respuesta ya se conoce: con el
   * recontacto pendiente no hay resolución, y una novedad cerrada sin caso no pasó por una.
   */
  private consultarResolucion(novedad: NovedadPsicologia): void {
    if (novedad.recontacto) this.recontactos.olvidarResolucion(novedad.idAtencion);
    const posible = !novedad.recontacto && (novedad.pendiente || !!novedad.numeroCaso || novedad.cierre?.motivo === 'CONTENCION_PUNTUAL');
    if (!posible || !this.puedeVerClinico()) {
      this.resolucion.set(null);
      return;
    }
    this.recontactos.resolucionDe(novedad.idAtencion).subscribe({
      next: (resolucion) => this.resolucion.set(resolucion),
      // Es un dato complementario: si falla, la novedad se gestiona igual y el bloque no aparece.
      error: () => this.resolucion.set(null)
    });
  }

  protected tomar(): void {
    this.bloqueo.ejecutar((version) => this.servicio.tomar(this.idAtencion, version)).subscribe({
      next: () => {
        this.notificacion.exito('Novedad tomada. Ahora puede registrar intentos de contacto.');
        this.notificaciones.refrescar();
        this.versionAuditoria.update((v) => v + 1);
      },
      error: (e: ErrorAlma) => this.notificacion.error(e.mensaje, e)
    });
  }

  protected liberar(): void {
    this.bloqueo.ejecutar((version) => this.servicio.liberar(this.idAtencion, version)).subscribe({
      next: () => {
        this.mostrarPrimerContacto.set(false);
        this.notificacion.info('Novedad liberada: vuelve a la cola compartida.');
        this.notificaciones.refrescar();
        this.versionAuditoria.update((v) => v + 1);
      },
      error: (e: ErrorAlma) => this.notificacion.error(e.mensaje, e)
    });
  }

  protected actualizada(novedad: NovedadPsicologia): void {
    this.bloqueo.establecer(novedad);
    this.versionAuditoria.update((v) => v + 1);
    if (!novedad.pendiente) this.mostrarPrimerContacto.set(false);
  }

  protected tras409(): void {
    this.cargar();
  }

  protected abrirPrimerContacto(): void {
    this.mostrarPrimerContacto.set(true);
  }

  /** Llegó la fecha concertada: la atención comienza y se abre el primer contacto. */
  protected iniciarAtencion(): void {
    this.bloqueo.ejecutar((version) => this.servicio.iniciarAtencion(this.idAtencion, version)).subscribe({
      next: () => {
        this.notificacion.exito('Atención iniciada. Ya puede registrar el primer contacto y las remisiones.');
        this.versionAuditoria.update((v) => v + 1);
      },
      error: (e: ErrorAlma) => this.notificacion.error(e.mensaje, e)
    });
  }

  protected casoCreado(respuesta: PrimerContactoRespuestaDto): void {
    this.mostrarPrimerContacto.set(false);
    this.notificaciones.refrescar();
    // El expediente aún no existe en el backend: la marca le permite a la página del caso explicar el 404.
    void this.router.navigate(['/linea-alma/psicologia/casos', respuesta.numeroCaso], { state: { [ESTADO_EXPEDIENTE_RECIEN_CREADO]: true } });
  }
}
