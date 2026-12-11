import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatStepperModule } from '@angular/material/stepper';
import { environment } from '../../../../../environments/environment';
import { DescripcionCampos, ErrorFormulario, recolectarErrores } from '../../../../core/a11y/errores-formulario';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { ResumenErroresComponent } from '../../../../core/a11y/resumen-errores.component';
import { bloqueActivo } from '../../../shared/bloques/bloques-alma';
import { BorradorLocal, crearBorrador } from '../../../shared/borrador/borrador-local';
import { CatalogosAlmaService } from '../../../shared/catalogos/catalogos-alma.service';
import { CaracterizacionFormComponent } from '../../../shared/components/caracterizacion-form/caracterizacion-form.component';
import {
  GrupoCaracterizacion,
  ValoresCaracterizacion,
  camposPara,
  construirPersona,
  crearGrupoCaracterizacion,
  valoresCaracterizacion
} from '../../../shared/components/caracterizacion-form/caracterizacion-campos';
import { PanelDerivacionesComponent } from '../../../shared/components/panel-derivaciones/panel-derivaciones.component';
import { SelectorFechaComponent } from '../../../shared/components/selector-fecha/selector-fecha.component';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { aplicarErroresServidor, mensajeDeError } from '../../../shared/http/errores-servidor';
import { PersonaAtencionDto } from '../../../shared/types/alma-dto';
import { RegistroControlDto } from '../../../shared/types/alma-psicologia-dto';
import { ContextoAlma, ETIQUETA_ESTADO_RECORDATORIO, ETIQUETA_RIESGO_CLINICO, ETIQUETA_TRIAJE, ItemCatalogo, RIESGOS_CLINICOS, RiesgoClinico } from '../../../shared/types/alma.types';
import { RegistroBaseControl, numeroControlSiguiente, registroBaseParaControl } from '../../dominio/registro-control';
import { desdeFechaLocal, fechaFuturaValidator } from '../../dominio/seguimientos';
import { ErrorTipologia, TIPOLOGIA_VACIA, ValorTipologia, errorTipologia } from '../../dominio/violencias';
import { CasoAlma, CasosAlmaService } from '../../services/casos-alma.service';
import { CAMPOS_CONTEXTO_HECHOS, ContextoHechosComponent, construirContextoHechos, crearGrupoContextoHechos } from '../contexto-hechos/contexto-hechos.component';
import { CAMPOS_EVALUACION, EvaluacionComponent, construirEvaluacion, crearGrupoEvaluacion } from '../evaluacion/evaluacion.component';
import {
  CAMPOS_PRESUNTO_OFENSOR,
  PresuntoOfensorComponent,
  ValoresPresuntoOfensor,
  construirPresuntoOfensor,
  crearGrupoPresuntoOfensor,
  valoresPresuntoOfensor
} from '../presunto-ofensor/presunto-ofensor.component';
import { TipologiaViolenciasComponent } from '../tipologia-violencias/tipologia-violencias.component';

type Continuar = '' | 'SI' | 'NO';

/** Pasos del control. Son los del primer contacto sin el consentimiento, que ya se registró al abrir el caso. */
export type PasoControl = 'caracterizacion' | 'valoracion' | 'componentes' | 'violencias' | 'contexto' | 'agresor' | 'evaluacion' | 'remisiones' | 'plan';

const PASO_POR_PREFIJO: readonly (readonly [string, PasoControl])[] = [
  ['ctl-car', 'caracterizacion'],
  ['ctl-val', 'valoracion'],
  ['ctl-vio', 'violencias'],
  ['ctl-ctx', 'contexto'],
  ['ctl-agr', 'agresor'],
  ['ctl-eva', 'evaluacion'],
  ['ctl-plan', 'plan']
];

const MAX_TEXTO_CLINICO = 2000;
const MAX_NOTA = 3000;

const CAMPOS_VALORACION: DescripcionCampos = {
  nivel: { etiqueta: 'Nivel de riesgo', mensajes: { required: 'Indique el nivel de riesgo valorado.' } },
  descripcion: {
    etiqueta: 'Valoración clínica',
    mensajes: { required: 'Describa la valoración.', minlength: 'Describa la valoración con al menos 10 caracteres.', maxlength: `Es demasiado largo: el máximo es de ${MAX_TEXTO_CLINICO} caracteres.` }
  }
};
const CAMPOS_PLAN: DescripcionCampos = {
  nota: { etiqueta: 'Nota del control', mensajes: { required: 'Escriba la nota del control.', minlength: 'Escriba la nota con al menos 5 caracteres.' } },
  deseaContinuar: { etiqueta: '¿Desea continuar?', mensajes: { required: 'Indique si la persona desea continuar con el seguimiento.' } },
  proximoControl: { etiqueta: 'Próximo control', mensajes: { servidor: 'Programe la fecha y hora del próximo control.', fechaPasada: 'La fecha del próximo control no puede ser pasada.' } }
};
const CAMPOS_CARACTERIZACION_BASE: DescripcionCampos = {
  correoPersonal: { etiqueta: 'Correo personal' },
  telefonoPrincipal: { etiqueta: 'Teléfono principal' }
};

interface BorradorControl {
  caracterizacion: Partial<ValoresCaracterizacion>;
  valoracion: { nivel: RiesgoClinico | ''; descripcion: string };
  dimensiones: string[];
  agresor: ValoresPresuntoOfensor;
  violencias?: ValorTipologia;
  contexto?: Record<string, string>;
  evaluacion?: Record<string, string>;
  plan: { nota: string; deseaContinuar: Continuar; proximoControl: string };
  pasoId?: PasoControl;
}

/**
 * Control de seguimiento con el Formulario Violeta (ajustes post-revisión 2026-12, puntos 6, 7 y 9;
 * bandera `controlesVioleta`).
 *
 * Cada control recorre los mismos pasos del primer contacto, **precargados con lo último
 * registrado y editables**: caracterización, valoración, componentes, violencias, contexto de los
 * hechos, presunto ofensor, evaluación, remisiones y, al final, la nota del control con la pregunta
 * «¿desea continuar?» y el próximo control. Las remisiones van **antes** de agendar (punto 6) y se
 * suman a las del caso sin reemplazarlas (punto 9).
 *
 * Al guardar viaja el registro completo en `registro`: el servidor lo conserva como la foto de ese
 * control. Los registros anteriores no se tocan. Cada paso deja un borrador local.
 */
@Component({
  selector: 'app-control-seguimiento',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    MatStepperModule,
    CaracterizacionFormComponent,
    ContextoHechosComponent,
    EvaluacionComponent,
    PanelDerivacionesComponent,
    PresuntoOfensorComponent,
    ResumenErroresComponent,
    SelectorFechaComponent,
    TipologiaViolenciasComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './control-seguimiento.component.html',
  styleUrl: '../primer-contacto/primer-contacto.component.scss'
})
export class ControlSeguimientoComponent implements OnInit {
  private readonly servicio = inject(CasosAlmaService);
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly caso = input.required<CasoAlma>();
  readonly actualizado = output<CasoAlma>();
  readonly conflicto = output<void>();
  /** La persona no desea continuar: la página ofrece el cierre. */
  readonly solicitarCierre = output<void>();
  readonly cancelado = output<void>();

  protected readonly etiquetaTriaje = ETIQUETA_TRIAJE;
  protected readonly etiquetaRiesgo = ETIQUETA_RIESGO_CLINICO;
  protected readonly riesgos = RIESGOS_CLINICOS;
  protected readonly maximoTextoClinico = MAX_TEXTO_CLINICO;
  protected readonly maximoNota = MAX_NOTA;
  protected readonly hoy = new Date();

  protected readonly bloqueAmpliada = bloqueActivo('caracterizacionAmpliada');
  protected readonly bloqueViolencias = bloqueActivo('violencias');
  protected readonly bloqueEvaluacion = bloqueActivo('evaluacion');
  protected readonly etiquetaComponentes = this.bloqueViolencias ? 'Componentes de atención' : 'Dimensiones';
  protected readonly etiquetaAgresor = this.bloqueViolencias ? 'Presunto ofensor' : 'Presunto agresor';

  protected readonly paso = signal(0);
  protected readonly enviando = signal(false);
  protected readonly erroresResumen = signal<ErrorFormulario[]>([]);
  protected readonly dimensionesCatalogo = signal<ItemCatalogo[]>([]);
  protected readonly errorCatalogos = signal(false);
  protected readonly borradorRestauradoEn = signal<string | null>(null);
  protected readonly tipologia = signal<ValorTipologia>(TIPOLOGIA_VACIA);
  protected readonly errorViolencias = signal<ErrorTipologia | null>(null);
  private borrador!: BorradorLocal<BorradorControl>;

  protected readonly caracterizacion: GrupoCaracterizacion = crearGrupoCaracterizacion();
  protected readonly valoracion = this.fb.nonNullable.group({
    nivel: ['' as RiesgoClinico | '', Validators.required],
    descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(MAX_TEXTO_CLINICO)]]
  });
  protected readonly dimensiones = new FormControl<string[]>([], { nonNullable: true });
  protected readonly agresor = crearGrupoPresuntoOfensor();
  protected readonly contexto = crearGrupoContextoHechos();
  protected readonly evaluacion = crearGrupoEvaluacion();
  protected readonly plan = this.fb.nonNullable.group({
    nota: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(MAX_NOTA)]],
    deseaContinuar: ['' as Continuar, Validators.required],
    proximoControl: ['', fechaFuturaValidator()]
  });
  private readonly valoresPlan = toSignal(this.plan.valueChanges, { initialValue: this.plan.getRawValue() });

  protected readonly continua = computed(() => this.valoresPlan().deseaContinuar === 'SI');
  protected readonly noContinua = computed(() => this.valoresPlan().deseaContinuar === 'NO');
  protected readonly numeroControl = computed(() => numeroControlSiguiente(this.caso()));
  protected readonly contextoRemisiones = computed<ContextoAlma>(() => ({ tipo: 'CASO', id: this.caso().numeroCaso }));

  protected readonly relacionadaConViolencias = computed(() => this.tipologia().relacionada === true);
  protected readonly pasos = computed<PasoControl[]>(() => {
    const violencias: PasoControl[] = !this.bloqueViolencias ? ['agresor'] : this.relacionadaConViolencias() ? ['violencias', 'contexto', 'agresor'] : ['violencias'];
    const evaluacion: PasoControl[] = this.bloqueEvaluacion ? ['evaluacion'] : [];
    return ['caracterizacion', 'valoracion', 'componentes', ...violencias, ...evaluacion, 'remisiones', 'plan'];
  });

  ngOnInit(): void {
    this.borrador = crearBorrador<BorradorControl>(`control:${this.caso().numeroCaso}`);
    this.precargar(registroBaseParaControl(this.caso()));
    this.restaurarBorrador();
    this.cargarCatalogos();
  }

  protected cargarCatalogos(): void {
    this.errorCatalogos.set(false);
    this.catalogos.obtener('dimensiones-salud-mental').subscribe({
      next: (items) => this.dimensionesCatalogo.set(items),
      error: () => {
        this.catalogos.invalidar('dimensiones-salud-mental');
        this.errorCatalogos.set(true);
      }
    });
  }

  protected irA(paso: number): void {
    this.guardarBorrador(false);
    this.paso.set(paso);
  }

  protected mover(delta: -1 | 1): void {
    this.irA(Math.min(Math.max(this.paso() + delta, 0), this.pasos().length - 1));
  }

  protected visible(paso: PasoControl): boolean {
    return this.pasos().includes(paso);
  }

  private mostrar(paso: PasoControl): void {
    const indice = this.pasos().indexOf(paso);
    this.paso.set(indice < 0 ? this.pasos().length - 1 : indice);
  }

  protected cambiarTipologia(valor: ValorTipologia): void {
    const dejoDeAplicar = this.tipologia().relacionada === true && valor.relacionada !== true;
    this.tipologia.set(valor);
    if (this.errorViolencias()) this.errorViolencias.set(errorTipologia(valor));
    if (dejoDeAplicar) {
      // Con «No» el contexto y el presunto ofensor dejan de existir en este control. Los registros anteriores no cambian.
      this.contexto.reset();
      this.agresor.reset();
    }
  }

  protected alternarDimension(codigo: string, marcada: boolean): void {
    const actual = this.dimensiones.value;
    this.dimensiones.setValue(marcada ? [...new Set([...actual, codigo])] : actual.filter((c) => c !== codigo));
    this.dimensiones.markAsDirty();
  }

  protected tieneDimension(codigo: string): boolean {
    return this.dimensiones.value.includes(codigo);
  }

  protected error(grupo: 'valoracion' | 'plan', control: string, etiqueta: string): string | null {
    const formulario: FormGroup = grupo === 'valoracion' ? this.valoracion : this.plan;
    const c = formulario.get(control);
    if (c?.errors?.['fechaPasada'] && (c.touched || c.dirty)) return String(c.errors['fechaPasada']);
    return mensajeDeError(c, etiqueta);
  }

  protected guardarBorrador(avisar = true): void {
    const guardado = this.borrador.guardar(this.estadoActual(), this.paso());
    if (avisar) this.notificacion.exito(`Borrador guardado (${new Date(guardado.guardadoEn).toLocaleTimeString('es-CO')}). Puede retomarlo desde este expediente.`);
  }

  protected descartarBorrador(): void {
    this.borrador.limpiar();
    this.borradorRestauradoEn.set(null);
    this.tipologia.set(TIPOLOGIA_VACIA);
    this.plan.reset();
    this.precargar(registroBaseParaControl(this.caso()));
    this.paso.set(0);
    this.notificacion.info('Borrador descartado. El formulario vuelve a lo último registrado.');
  }

  protected cancelar(): void {
    this.guardarBorrador(false);
    this.cancelado.emit();
  }

  protected guardar(): void {
    const errores = this.validar();
    this.erroresResumen.set(errores);
    if (errores.length) return;

    const plan = this.plan.getRawValue();
    const continua = plan.deseaContinuar === 'SI';
    const caso = this.caso();
    const registro = this.construirRegistro();
    this.enviando.set(true);
    this.servicio
      .registrarSeguimiento(caso.numeroCaso, {
        version: caso.version,
        nota: plan.nota.trim(),
        valoracionRiesgo: registro.valoracionRiesgo.nivel,
        deseaContinuar: continua,
        proximoControl: continua ? desdeFechaLocal(plan.proximoControl) : null,
        registro
      })
      .subscribe({
        next: (actualizado) => {
          this.enviando.set(false);
          this.borrador.limpiar();
          const numero = actualizado.numeroSeguimientos + 1;
          if (continua) {
            const ultimo = actualizado.seguimientos.at(-1);
            const recordatorio = ultimo?.recordatorio ? ` ${ETIQUETA_ESTADO_RECORDATORIO[ultimo.recordatorio.estado]}.` : '';
            this.notificacion.exito(`Control ${numero} registrado. Próximo control programado.${recordatorio}`);
          } else {
            this.notificacion.info(`Control ${numero} registrado. La persona no desea continuar: puede cerrar el caso.`);
          }
          this.actualizado.emit(actualizado);
          if (!continua) this.solicitarCierre.emit();
        },
        error: (e: ErrorAlma) => {
          this.enviando.set(false);
          const sinCampo = aplicarErroresServidor(this.plan, e);
          // Los errores del registro llegan como `registro.<campo>`: no tienen un control con ese nombre.
          const delRegistro = Object.entries(e.camposInvalidos).find(([clave]) => clave.startsWith('registro'))?.[1];
          this.notificacion.error(delRegistro ?? sinCampo[0] ?? e.mensaje, e);
          if (e.tipo === 'conflicto') this.conflicto.emit();
        }
      });
  }

  private validar(): ErrorFormulario[] {
    this.caracterizacion.markAllAsTouched();
    this.valoracion.markAllAsTouched();
    this.plan.markAllAsTouched();
    const planValores = this.plan.getRawValue();
    if (planValores.deseaContinuar === 'SI' && !desdeFechaLocal(planValores.proximoControl)) {
      this.plan.controls.proximoControl.setErrors({ servidor: 'Programe la fecha y hora del próximo control.' });
    }
    const errores: ErrorFormulario[] = [];
    errores.push(...recolectarErrores(this.caracterizacion, this.camposCaracterizacion(), 'ctl-car'));
    errores.push(...recolectarErrores(this.valoracion, CAMPOS_VALORACION, 'ctl-val'));
    if (this.bloqueViolencias) {
      const falta = errorTipologia(this.tipologia());
      this.errorViolencias.set(falta);
      if (falta === 'relacionada') errores.push({ id: 'ctl-vio-relacionada', etiqueta: 'Relación con violencias', mensaje: 'Indique si la atención está relacionada con violencias.' });
      if (falta === 'tipos') errores.push({ id: 'ctl-vio-tipos', etiqueta: 'Tipos de violencia', mensaje: 'Marque al menos un tipo de violencia.' });
      if (this.relacionadaConViolencias()) {
        this.contexto.markAllAsTouched();
        this.agresor.markAllAsTouched();
        errores.push(...recolectarErrores(this.contexto, CAMPOS_CONTEXTO_HECHOS, 'ctl-ctx'));
        errores.push(...recolectarErrores(this.agresor, CAMPOS_PRESUNTO_OFENSOR, 'ctl-agr'));
      }
    }
    if (this.bloqueEvaluacion) {
      this.evaluacion.markAllAsTouched();
      errores.push(...recolectarErrores(this.evaluacion, CAMPOS_EVALUACION, 'ctl-eva'));
    }
    errores.push(...recolectarErrores(this.plan, CAMPOS_PLAN, 'ctl-plan'));
    if (errores.length) {
      const primero = errores[0].id;
      this.mostrar(PASO_POR_PREFIJO.find(([prefijo]) => primero.startsWith(prefijo))?.[1] ?? 'plan');
    }
    return errores;
  }

  private camposCaracterizacion(): DescripcionCampos {
    if (!this.bloqueAmpliada) return CAMPOS_CARACTERIZACION_BASE;
    const visibles = camposPara('PSICOLOGIA', { extensiones: environment.lineaAlma.extensiones, ampliada: true });
    return Object.fromEntries(visibles.map((campo) => [campo.control, { etiqueta: campo.etiqueta }]));
  }

  /** El registro del control: la misma forma del primer contacto, sin consentimiento ni acuerdos. */
  private construirRegistro(): RegistroControlDto {
    const val = this.valoracion.getRawValue();
    const conOfensor = !this.bloqueViolencias || this.relacionadaConViolencias();
    const registro: RegistroControlDto = {
      persona: construirPersona(this.caracterizacion.getRawValue(), this.bloqueAmpliada),
      valoracionRiesgo: { nivel: val.nivel as RiesgoClinico, descripcion: val.descripcion.trim() },
      dimensiones: this.dimensiones.value,
      presuntoAgresor: conOfensor ? construirPresuntoOfensor(this.agresor.getRawValue(), this.bloqueViolencias) : null
    };
    if (this.bloqueViolencias) {
      registro.relacionadaConViolencias = this.relacionadaConViolencias();
      if (this.relacionadaConViolencias()) {
        registro.tipologiaViolencias = this.tipologia().tipos.map((t) => ({ tipo: t.tipo, subtipos: [...t.subtipos] }));
        registro.contextoHechos = construirContextoHechos(this.contexto.getRawValue());
      }
    }
    if (this.bloqueEvaluacion) registro.evaluacion = construirEvaluacion(this.evaluacion.getRawValue());
    return registro;
  }

  /** Lleva al formulario lo último registrado. Cada bloque entra solo con su bandera. */
  private precargar(base: RegistroBaseControl): void {
    this.caracterizacion.reset(valoresCaracterizacion({ ...this.caso().persona, ...base.persona } as PersonaAtencionDto));
    this.valoracion.reset({ nivel: base.valoracionRiesgo?.nivel ?? '', descripcion: base.valoracionRiesgo?.descripcion ?? '' });
    this.dimensiones.reset([...(base.dimensiones ?? [])]);
    this.agresor.reset(valoresPresuntoOfensor(base.presuntoAgresor));
    if (this.bloqueViolencias && typeof base.relacionadaConViolencias === 'boolean') {
      this.tipologia.set({ relacionada: base.relacionadaConViolencias, tipos: (base.tipologiaViolencias ?? []).map((t) => ({ tipo: t.tipo, subtipos: [...t.subtipos] })) });
      const ctx = base.contextoHechos;
      this.contexto.reset({
        ambito: ctx?.ambito ?? '',
        lugar: ctx?.lugar ?? '',
        enActividadMisional: ctx?.enActividadMisional === true ? 'SI' : ctx?.enActividadMisional === false ? 'NO' : '',
        actividadMisional: ctx?.actividadMisional ?? ''
      });
    }
    if (this.bloqueEvaluacion && base.evaluacion) {
      this.evaluacion.reset({
        antecedentes: base.evaluacion.antecedentes ?? '',
        diagnosticoPrincipal: base.evaluacion.diagnosticoPrincipal ?? '',
        tipoDiagnostico: base.evaluacion.tipoDiagnostico ?? '',
        analisis: base.evaluacion.analisis ?? ''
      });
    }
  }

  private estadoActual(): BorradorControl {
    return {
      caracterizacion: this.caracterizacion.getRawValue(),
      valoracion: this.valoracion.getRawValue(),
      dimensiones: this.dimensiones.value,
      agresor: this.agresor.getRawValue(),
      ...(this.bloqueViolencias ? { violencias: this.tipologia(), contexto: this.contexto.getRawValue() } : {}),
      ...(this.bloqueEvaluacion ? { evaluacion: this.evaluacion.getRawValue() } : {}),
      plan: this.plan.getRawValue(),
      pasoId: this.pasos()[this.paso()]
    };
  }

  private restaurarBorrador(): void {
    const guardado = this.borrador.leer();
    if (!guardado) return;
    const d = guardado.datos;
    this.caracterizacion.patchValue(d.caracterizacion ?? {});
    this.valoracion.patchValue(d.valoracion ?? {});
    this.dimensiones.setValue(d.dimensiones ?? []);
    this.agresor.patchValue(d.agresor ?? {});
    if (this.bloqueViolencias) {
      this.tipologia.set(d.violencias ?? TIPOLOGIA_VACIA);
      this.contexto.patchValue(d.contexto ?? {});
    }
    if (this.bloqueEvaluacion) this.evaluacion.patchValue(d.evaluacion ?? {});
    this.plan.patchValue(d.plan ?? {});
    if (d.pasoId) this.mostrar(d.pasoId);
    this.borradorRestauradoEn.set(guardado.guardadoEn);
  }
}
