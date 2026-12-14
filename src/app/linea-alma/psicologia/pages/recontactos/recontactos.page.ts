import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { environment } from '../../../../../environments/environment';
import { DialogoService } from '../../../../core/a11y/dialogo.service';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { aplicarErroresServidor, mensajeDeError } from '../../../shared/http/errores-servidor';
import { AlmaPermisosService } from '../../../shared/permisos/alma-permisos.service';
import { CasoRecontactoDto, EstadoTrasContencion, RecontactoDto, ResolucionRecontactoRequestDto } from '../../../shared/types/alma-psicologia-dto';
import {
  DECISIONES_RECONTACTO,
  DecisionRecontacto,
  ETIQUETA_CANAL_INGRESO,
  ETIQUETA_DECISION_RECONTACTO,
  ETIQUETA_ESTADO_CASO,
  ETIQUETA_TRIAJE
} from '../../../shared/types/alma.types';
import { construirResolucion, pideEstadoAtencion, pideReapertura } from '../../dominio/recontactos';
import { contadorControles } from '../../dominio/seguimientos';
import { NotificacionesPsicologiaService } from '../../services/notificaciones-psicologia.service';
import { RecontactosPsicologiaService } from '../../services/recontactos-psicologia.service';

const EXPLICACION: Record<DecisionRecontacto, string> = {
  VINCULAR_A_CASO: 'La nueva atención pasa a formar parte del caso; sus notas APH quedan en la línea de tiempo del caso. Si el caso está cerrado, se reabre.',
  CASO_NUEVO: 'Se trata de hechos distintos: la novedad sigue en la bandeja y, en el primer contacto efectivo, se abrirá un caso nuevo.',
  CONTENCION_PUNTUAL: 'Se registra una contención sobre el caso sin sumar seguimientos. Usted indica si la atención nueva queda cerrada o en seguimiento.'
};

/** Estados entre los que elige la profesional al registrar una contención puntual. */
const ESTADOS_TRAS_CONTENCION: readonly { valor: EstadoTrasContencion; titulo: string; texto: string }[] = [
  { valor: 'CERRADO', titulo: 'La atención queda cerrada', texto: 'La contención resolvió la necesidad de esta llamada.' },
  { valor: 'EN_SEGUIMIENTO', titulo: 'La atención queda en seguimiento', texto: 'La persona sigue acompañada dentro del caso.' }
];

const CONFIRMACION: Record<DecisionRecontacto, { textoConfirmar: string; icono: string }> = {
  VINCULAR_A_CASO: { textoConfirmar: 'Vincular al caso', icono: 'link' },
  CASO_NUEVO: { textoConfirmar: 'Abrir caso nuevo', icono: 'create_new_folder' },
  CONTENCION_PUNTUAL: { textoConfirmar: 'Registrar contención', icono: 'support' }
};

/** Errores tras los cuales la lista ya no refleja al servidor y hay que recargarla. */
const CODIGOS_QUE_RECARGAN = ['RECONTACTO_YA_RESUELTO', 'NOVEDAD_NO_TOMADA', 'NOVEDAD_CERRADA', 'NOVEDAD_NO_ENCONTRADA'];

/**
 * Resolución de recontactos — `/linea-alma/psicologia/recontactos` (J-1.7; `RF-ALMA-003`,
 * `RN-ALMA-06`, frontera F2).
 *
 * Una persona con un caso, activo o cerrado, volvió a llamar a APH, que registró una atención
 * `ALMA-…` nueva (nunca se vincula sola). Vista comparativa de la atención nueva frente al caso y
 * tres decisiones, **exclusivas de Psicología**: vincular al caso, abrir un caso nuevo (hechos
 * distintos) o contención puntual (Q8). Cada una pide confirmación y queda auditada en el servidor.
 *
 * El servidor entrega `casosDisponibles[]` (puede traer casos cerrados) y exige que la novedad esté
 * tomada por quien resuelve. Aquí los casos se muestran en solo lectura y la toma se hace desde la
 * novedad. Dos decisiones piden un dato más (F1-10, `dominio/recontactos.ts`): la contención
 * puntual, cómo queda la atención nueva; vincular a un caso cerrado, la confirmación explícita de
 * que el caso se reabre. Con varios casos, vincular y contención siguen deshabilitadas: cómo
 * elegir entre ellos espera una decisión del equipo.
 */
@Component({
  selector: 'app-recontactos-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, MatCheckboxModule, MatFormFieldModule, MatIconModule, MatInputModule, MatRadioModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recontactos.page.html',
  styleUrl: './recontactos.page.scss'
})
export class RecontactosPage implements OnInit {
  private readonly servicio = inject(RecontactosPsicologiaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly notificaciones = inject(NotificacionesPsicologiaService);
  private readonly dialogo = inject(DialogoService);
  private readonly fb = inject(FormBuilder);
  protected readonly permisos = inject(AlmaPermisosService);

  protected readonly demo = Object.values(environment.lineaAlma.mocks).some(Boolean);
  protected readonly etiquetaCanal = ETIQUETA_CANAL_INGRESO;
  protected readonly etiquetaTriaje = ETIQUETA_TRIAJE;
  protected readonly etiquetaEstadoCaso = ETIQUETA_ESTADO_CASO;
  protected readonly etiquetaDecision = ETIQUETA_DECISION_RECONTACTO;
  protected readonly explicacion = EXPLICACION;
  protected readonly decisiones = DECISIONES_RECONTACTO;
  protected readonly estadosTrasContencion = ESTADOS_TRAS_CONTENCION;

  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly enviando = signal(false);
  protected readonly items = signal<RecontactoDto[]>([]);
  protected readonly seleccionadoId = signal<string | null>(null);
  protected readonly seleccionado = computed(() => this.items().find((r) => r.idAtencion === this.seleccionadoId()) ?? null);
  protected readonly vacio = computed(() => !this.cargando() && !this.error() && this.items().length === 0);
  protected readonly puedeResolver = computed(() => this.permisos.tiene('alma.psicologia.editar'));
  protected readonly casos = computed(() => this.seleccionado()?.casosDisponibles ?? []);
  /** Vincular y contención necesitan un caso: solo se ofrecen cuando el servidor trae exactamente uno. */
  protected readonly casoUnico = computed<CasoRecontactoDto | null>(() => (this.casos().length === 1 ? this.casos()[0] : null));
  protected readonly variosCasos = computed(() => this.casos().length > 1);
  protected readonly tomadaPorMi = computed(() => this.seleccionado()?.tomadaPorMi ?? false);

  protected readonly form = this.fb.nonNullable.group({
    decision: ['' as DecisionRecontacto | '', Validators.required],
    /** Solo con contención puntual: cómo queda la atención nueva. */
    estadoAtencion: ['' as EstadoTrasContencion | ''],
    /** Solo al vincular a un caso cerrado: confirmación explícita de que se reabre. */
    reabrirCaso: [false],
    nota: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]]
  });
  private readonly decision = toSignal(this.form.controls.decision.valueChanges, { initialValue: this.form.controls.decision.value });
  protected readonly pideEstado = computed(() => pideEstadoAtencion(this.decision()));
  protected readonly pideReapertura = computed(() => pideReapertura(this.decision(), this.casoUnico()));

  constructor() {
    this.form.controls.decision.valueChanges.pipe(takeUntilDestroyed()).subscribe((decision) => this.ajustarCondicionales(decision));
  }

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.servicio.listar().subscribe({
      next: (items) => {
        this.items.set(items);
        if (!items.some((r) => r.idAtencion === this.seleccionadoId())) this.seleccionadoId.set(items[0]?.idAtencion ?? null);
        this.cargando.set(false);
      },
      error: (e: ErrorAlma) => {
        this.error.set(true);
        this.cargando.set(false);
        this.notificacion.error(e.mensaje, e);
      }
    });
  }

  protected seleccionar(id: string): void {
    this.seleccionadoId.set(id);
    this.form.reset();
  }

  /**
   * Los dos campos condicionales solo valen con su decisión: al cambiarla se limpian y se ajusta su
   * obligatoriedad, para que nunca viaje un dato que el servidor rechazaría.
   */
  private ajustarCondicionales(decision: DecisionRecontacto | ''): void {
    const { estadoAtencion, reabrirCaso } = this.form.controls;
    estadoAtencion.reset('');
    reabrirCaso.reset(false);
    estadoAtencion.setValidators(pideEstadoAtencion(decision) ? [Validators.required] : []);
    reabrirCaso.setValidators(pideReapertura(decision, this.casoUnico()) ? [Validators.requiredTrue] : []);
    estadoAtencion.updateValueAndValidity({ emitEvent: false });
    reabrirCaso.updateValueAndValidity({ emitEvent: false });
  }

  /** «Caso nuevo» no necesita caso; las otras dos, exactamente uno. */
  protected disponible(decision: DecisionRecontacto): boolean {
    return decision === 'CASO_NUEVO' || this.casoUnico() !== null;
  }

  protected resumenCasos(recontacto: RecontactoDto): string {
    const casos = recontacto.casosDisponibles;
    return casos.length === 1 ? `caso ${casos[0].numeroCaso}` : `${casos.length} casos`;
  }

  protected controles(numeroSeguimientos: number): string {
    return contadorControles(numeroSeguimientos).texto;
  }

  protected error_(control: 'decision' | 'nota' | 'estadoAtencion' | 'reabrirCaso', etiqueta: string): string | null {
    return mensajeDeError(this.form.controls[control], etiqueta);
  }

  protected resolver(): void {
    const recontacto = this.seleccionado();
    this.form.markAllAsTouched();
    if (!recontacto || this.form.invalid || !this.puedeResolver() || !recontacto.tomadaPorMi) return;
    const v = this.form.getRawValue();
    const decision = v.decision as DecisionRecontacto;
    if (!this.disponible(decision)) return;
    const caso = decision === 'CASO_NUEVO' ? null : this.casoUnico();
    const cuerpo = construirResolucion({
      version: recontacto.version,
      decision,
      caso,
      nota: v.nota.trim(),
      estadoAtencion: v.estadoAtencion,
      reaperturaConfirmada: v.reabrirCaso
    });
    if (!cuerpo) return;
    const confirmacion = CONFIRMACION[decision];
    this.dialogo
      .confirmar({
        titulo: ETIQUETA_DECISION_RECONTACTO[decision],
        subtitulo: caso ? `${recontacto.idAtencion} · caso ${caso.numeroCaso}` : recontacto.idAtencion,
        mensaje: `${this.mensajeConfirmacion(cuerpo)} La decisión queda registrada en el historial.`,
        textoConfirmar: cuerpo.reabrirCaso ? 'Reabrir y vincular' : confirmacion.textoConfirmar,
        iconoConfirmar: confirmacion.icono,
        textoCancelar: 'Revisar'
      })
      .subscribe({
        next: (confirmado) => confirmado && this.enviar(recontacto, cuerpo),
        error: () => undefined
      });
  }

  /** Lo que va a pasar, dicho con la decisión ya completa (caso que se reabre, estado de la atención). */
  private mensajeConfirmacion(cuerpo: ResolucionRecontactoRequestDto): string {
    if (cuerpo.reabrirCaso) {
      return `El caso ${cuerpo.numeroCaso} está cerrado. Al vincular esta atención el caso se reabre y vuelve a quedar activo, con sus seguimientos anteriores.`;
    }
    if (cuerpo.decision === 'CONTENCION_PUNTUAL') {
      return `Se registra una contención sobre el caso ${cuerpo.numeroCaso} sin sumar seguimientos. La atención nueva ${cuerpo.estadoAtencion === 'CERRADO' ? 'queda cerrada' : 'queda en seguimiento'}.`;
    }
    return EXPLICACION[cuerpo.decision];
  }

  private enviar(recontacto: RecontactoDto, cuerpo: ResolucionRecontactoRequestDto): void {
    const decision = cuerpo.decision;
    this.enviando.set(true);
    this.servicio
      .resolver(recontacto.idAtencion, cuerpo)
      .subscribe({
        next: (respuesta) => {
          this.enviando.set(false);
          this.form.reset();
          this.notificacion.exito(
            decision === 'VINCULAR_A_CASO'
              ? `${respuesta.idAtencion} quedó vinculada al caso ${respuesta.numeroCaso}${respuesta.reabrioCaso ? ', que se reabrió' : ''}.`
              : decision === 'CONTENCION_PUNTUAL'
                ? `Contención registrada en el caso ${respuesta.numeroCaso}; ${respuesta.idAtencion} ${respuesta.estadoAtencion === 'CERRADO' ? 'queda cerrada' : 'sigue en seguimiento'}.`
                : `${respuesta.idAtencion} seguirá como caso nuevo. Gestione la novedad desde la bandeja.`
          );
          this.notificaciones.refrescar();
          this.cargar();
        },
        error: (e: ErrorAlma) => {
          this.enviando.set(false);
          const sinCampo = aplicarErroresServidor(this.form, e);
          this.notificacion.error(sinCampo[0] ?? e.mensaje, e);
          // 409, ya resuelto, sin tomar, cerrada o inexistente: la lista cambió; se refresca para mostrar lo vigente.
          if (e.tipo === 'conflicto' || (e.codigo !== null && CODIGOS_QUE_RECARGAN.includes(e.codigo))) this.cargar();
        }
      });
  }
}
