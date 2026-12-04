import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { DialogoService } from '../../../../core/a11y/dialogo.service';
import { DescripcionCampos, ErrorFormulario, recolectarErrores } from '../../../../core/a11y/errores-formulario';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { ResumenErroresComponent } from '../../../../core/a11y/resumen-errores.component';
import { bloqueActivo } from '../../../shared/bloques/bloques-alma';
import { BorradorLocal, crearBorrador } from '../../../shared/borrador/borrador-local';
import { CatalogosAlmaService } from '../../../shared/catalogos/catalogos-alma.service';
import { CaracterizacionFormComponent } from '../../../shared/components/caracterizacion-form/caracterizacion-form.component';
import {
  GrupoCaracterizacion,
  camposPara,
  construirPersona,
  crearGrupoCaracterizacion,
  unirNombre,
  valoresCaracterizacion
} from '../../../shared/components/caracterizacion-form/caracterizacion-campos';
import { EtiquetaCampoComponent } from '../../../shared/components/etiqueta-campo/etiqueta-campo.component';
import { SelectorFechaComponent } from '../../../shared/components/selector-fecha/selector-fecha.component';
import { SpybSoloLetrasDirective } from '../../../../seguridad-personas-bienes/shared/spyb-restricciones.directive';
import { REGEX_LETRAS, noSoloEspacios } from '../../../../seguridad-personas-bienes/shared/spyb-validadores';
import { ConsentimientoInformadoComponent } from '../../../shared/components/consentimiento-informado/consentimiento-informado.component';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { aplicarErroresServidor, mensajeDeError } from '../../../shared/http/errores-servidor';
import { ConsentimientoDto } from '../../../shared/types/alma-dto';
import { CasoActivoResumenDto, PresuntoAgresorDto, PrimerContactoRequestDto, PrimerContactoRespuestaDto } from '../../../shared/types/alma-psicologia-dto';
import { ETIQUETA_RIESGO_CLINICO, ETIQUETA_TRIAJE, ItemCatalogo, RIESGOS_CLINICOS, RiesgoClinico } from '../../../shared/types/alma.types';
import { environment } from '../../../../../environments/environment';
import { fechaFuturaValidator } from '../../dominio/seguimientos';
import { ErrorTipologia, TIPOLOGIA_VACIA, ValorTipologia, errorTipologia } from '../../dominio/violencias';
import { NovedadPsicologia, NovedadesPsicologiaService } from '../../services/novedades-psicologia.service';
import { CAMPOS_CONTEXTO_HECHOS, ContextoHechosComponent, construirContextoHechos, crearGrupoContextoHechos } from '../contexto-hechos/contexto-hechos.component';
import { CAMPOS_EVALUACION, EvaluacionComponent, construirEvaluacion, crearGrupoEvaluacion } from '../evaluacion/evaluacion.component';
import { TipologiaViolenciasComponent } from '../tipologia-violencias/tipologia-violencias.component';

type Convivencia = '' | 'SI' | 'NO';
type DecisionCaso = 'VINCULAR' | 'CASO_NUEVO';

/** Pasos del primer contacto. Cuáles se muestran depende de las banderas y de la pregunta sobre violencias. */
export type PasoPrimerContacto = 'consentimiento' | 'caracterizacion' | 'valoracion' | 'componentes' | 'violencias' | 'contexto' | 'agresor' | 'evaluacion' | 'plan';

/** Vínculo con la víctima que abre el texto «¿Cuál?». */
const VINCULO_OTRO = 'OTRO';

/** Prefijo del `id` de los campos de cada paso: con él el resumen de errores sabe a qué paso saltar. */
const PASO_POR_PREFIJO: readonly (readonly [string, PasoPrimerContacto])[] = [
  ['pc-consentimiento', 'consentimiento'],
  ['pc-car', 'caracterizacion'],
  ['pc-val', 'valoracion'],
  ['pc-vio', 'violencias'],
  ['pc-ctx', 'contexto'],
  ['pc-agr', 'agresor'],
  ['pc-eva', 'evaluacion'],
  ['pc-acu', 'plan']
];

/** Lo que se guarda como borrador local entre pasos (RF-ALMA-005). */
interface BorradorPrimerContacto {
  consentimiento: ConsentimientoDto | null;
  caracterizacion: Record<string, string>;
  valoracion: { nivel: RiesgoClinico | ''; descripcion: string };
  dimensiones: string[];
  agresor: {
    primerNombre: string;
    segundoNombre: string;
    primerApellido: string;
    segundoApellido: string;
    vinculo: string;
    vinculoOtro?: string;
    vinculoUdea?: string;
    convivencia: Convivencia;
    observaciones: string;
  };
  acuerdos: { acuerdos: string; proximoControl: string };
  // Formulario Violeta: solo se guardan con su bandera encendida.
  violencias?: ValorTipologia;
  contexto?: Record<string, string>;
  evaluacion?: Record<string, string>;
  /** Paso en el que se dejó. Se guarda por nombre porque la cantidad de pasos cambia. */
  pasoId?: PasoPrimerContacto;
}

/** Tope del servidor para la valoración y los acuerdos (`ValidacionPrimerContactoPsicologia`: 10 a 2000). */
const MAX_TEXTO_CLINICO = 2000;
const MUY_LARGO = `Es demasiado largo: el máximo es de ${MAX_TEXTO_CLINICO} caracteres.`;

const CAMPOS_VALORACION: DescripcionCampos = {
  nivel: { etiqueta: 'Nivel de riesgo', mensajes: { required: 'Indique el nivel de riesgo valorado.' } },
  descripcion: { etiqueta: 'Valoración clínica', mensajes: { required: 'Describa la valoración.', minlength: 'Describa la valoración con al menos 10 caracteres.', maxlength: MUY_LARGO } }
};
const CAMPOS_ACUERDOS: DescripcionCampos = {
  acuerdos: { etiqueta: 'Acuerdos', mensajes: { required: 'Registre los acuerdos con la persona.', minlength: 'Describa los acuerdos con al menos 10 caracteres.', maxlength: MUY_LARGO } },
  proximoControl: { etiqueta: 'Próximo control', mensajes: { required: 'Programe la fecha y hora del próximo control.', fechaPasada: 'La fecha del próximo control no puede ser pasada.' } }
};
const CAMPOS_CARACTERIZACION: DescripcionCampos = {
  correoPersonal: { etiqueta: 'Correo personal' },
  telefonoPrincipal: { etiqueta: 'Teléfono principal' }
};
const CAMPOS_AGRESOR: DescripcionCampos = {
  primerNombre: { etiqueta: 'Primer nombre del presunto ofensor' },
  segundoNombre: { etiqueta: 'Segundo nombre del presunto ofensor' },
  primerApellido: { etiqueta: 'Primer apellido del presunto ofensor' },
  segundoApellido: { etiqueta: 'Segundo apellido del presunto ofensor' },
  vinculoOtro: {
    etiqueta: '¿Cuál vínculo?',
    mensajes: { required: 'Indique cuál es el vínculo.', soloEspacios: 'Indique cuál es el vínculo.', minlength: 'Escriba al menos 3 caracteres.', maxlength: 'El máximo es de 100 caracteres.' }
  },
  observaciones: { etiqueta: 'Observaciones del presunto ofensor' }
};

/**
 * Primer contacto efectivo y creación del caso (J-1.4; `RF-ALMA-PSI-003`, `RF-ALMA-001`,
 * `RF-ALMA-004`, `RN-ALMA-02`, `RN-ALMA-04`, `RN-ALMA-06`).
 *
 * Flujo por pasos: consentimiento **verbal** (`ConsentimientoInformado`, F5) → caracterización
 * (`CaracterizacionForm`, F4) → valoración clínica de riesgo (campo propio; el triaje de APH se
 * muestra al lado y no se modifica) → dimensiones → presunto agresor opcional (nunca bloquea) →
 * acuerdos y próximo control. Cada paso guarda un borrador local.
 *
 * **Formulario Violeta (plan 2026-12-04).** Con las banderas de `environment.lineaAlma.bloques` el
 * flujo crece hasta nueve pasos: caracterización ampliada, «Componentes de atención», violencias
 * (pregunta de entrada y tipología), contexto de los hechos y presunto ofensor (estos dos solo si
 * la atención está relacionada con violencias), evaluación y «Plan, acuerdos y control». Con las
 * banderas apagadas el flujo y el cuerpo enviado son los de siempre.
 *
 * Si la persona ya tiene un caso activo, **nunca se vincula solo**: la UI pide una decisión
 * explícita y la confirma antes de enviar `vincularA` (si no lo hace, el servidor responde 422
 * `CASO_ACTIVO_EXISTENTE` y la UI vuelve a pedirla). Al guardar, el servidor devuelve `CAS-…`.
 *
 * Si la persona solo tiene casos **cerrados** y nadie resolvió el recontacto, el servidor responde
 * 422 `RECONTACTO_PENDIENTE`: se guarda el borrador y se ofrece ir a Recontactos.
 */
@Component({
  selector: 'app-primer-contacto',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    MatStepperModule,
    CaracterizacionFormComponent,
    EtiquetaCampoComponent,
    SpybSoloLetrasDirective,
    ConsentimientoInformadoComponent,
    ResumenErroresComponent,
    SelectorFechaComponent,
    TipologiaViolenciasComponent,
    ContextoHechosComponent,
    EvaluacionComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './primer-contacto.component.html',
  styleUrl: './primer-contacto.component.scss'
})
export class PrimerContactoComponent implements OnInit {
  private readonly servicio = inject(NovedadesPsicologiaService);
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly dialogo = inject(DialogoService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly novedad = input.required<NovedadPsicologia>();
  readonly soloLectura = input(false);
  readonly casoCreado = output<PrimerContactoRespuestaDto>();
  readonly conflicto = output<void>();
  readonly cancelado = output<void>();

  protected readonly etiquetaTriaje = ETIQUETA_TRIAJE;
  protected readonly etiquetaRiesgo = ETIQUETA_RIESGO_CLINICO;
  protected readonly riesgos = RIESGOS_CLINICOS;
  protected readonly paso = signal(0);
  protected readonly enviando = signal(false);
  protected readonly erroresResumen = signal<ErrorFormulario[]>([]);
  protected readonly consentimiento = signal<ConsentimientoDto | null>(null);
  protected readonly dimensionesCatalogo = signal<ItemCatalogo[]>([]);
  protected readonly vinculosCatalogo = signal<ItemCatalogo[]>([]);
  protected readonly vinculosUdeaCatalogo = signal<ItemCatalogo[]>([]);

  // Bloques del Formulario Violeta (banderas del entorno).
  protected readonly bloqueAmpliada = bloqueActivo('caracterizacionAmpliada');
  protected readonly bloqueViolencias = bloqueActivo('violencias');
  protected readonly bloqueEvaluacion = bloqueActivo('evaluacion');
  protected readonly etiquetaComponentes = this.bloqueViolencias ? 'Componentes de atención' : 'Dimensiones';
  protected readonly etiquetaAgresor = this.bloqueViolencias ? 'Presunto ofensor' : 'Presunto agresor';
  protected readonly etiquetaPlan = this.bloqueEvaluacion ? 'Plan, acuerdos y control' : 'Acuerdos y control';
  protected readonly tipologia = signal<ValorTipologia>(TIPOLOGIA_VACIA);
  protected readonly errorViolencias = signal<ErrorTipologia | null>(null);
  protected readonly vinculoEsOtro = signal(false);
  private tipologiaTocada = false;
  protected readonly errorCatalogos = signal(false);
  protected readonly borradorRestauradoEn = signal<string | null>(null);
  /** El servidor (o la novedad) indica que ya hay un caso activo: hay que decidir. */
  protected readonly casoDetectado = signal<CasoActivoResumenDto | null>(null);
  protected readonly decisionCaso = signal<DecisionCaso | null>(null);
  /** El servidor rechazó el guardado con `RECONTACTO_PENDIENTE`: primero hay que resolver el recontacto. */
  protected readonly recontactoPendiente = signal(false);
  protected readonly maximoTextoClinico = MAX_TEXTO_CLINICO;
  /** Límite inferior del calendario del próximo control. */
  protected readonly hoy = new Date();
  private enviado = false;
  /** Se sale hacia Recontactos con el borrador ya guardado: no hay nada que confirmar. */
  private saliendoARecontactos = false;
  private borrador!: BorradorLocal<BorradorPrimerContacto>;

  protected readonly caracterizacion: GrupoCaracterizacion = crearGrupoCaracterizacion();
  protected readonly valoracion = this.fb.nonNullable.group({
    nivel: ['' as RiesgoClinico | '', Validators.required],
    descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(MAX_TEXTO_CLINICO)]]
  });
  protected readonly dimensiones = new FormControl<string[]>([], { nonNullable: true });
  protected readonly agresor = this.fb.nonNullable.group({
    primerNombre: ['', [Validators.maxLength(60), Validators.pattern(REGEX_LETRAS)]],
    segundoNombre: ['', [Validators.maxLength(60), Validators.pattern(REGEX_LETRAS)]],
    primerApellido: ['', [Validators.maxLength(60), Validators.pattern(REGEX_LETRAS)]],
    segundoApellido: ['', [Validators.maxLength(60), Validators.pattern(REGEX_LETRAS)]],
    vinculo: [''],
    // Formulario Violeta: «¿Cuál?» (obligatorio solo si el vínculo es «Otro») y vínculo con la UdeA.
    vinculoOtro: ['', Validators.maxLength(100)],
    vinculoUdea: [''],
    convivencia: ['' as Convivencia],
    observaciones: ['', Validators.maxLength(1000)]
  });
  protected readonly acuerdos = this.fb.nonNullable.group({
    acuerdos: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(MAX_TEXTO_CLINICO)]],
    proximoControl: ['', [Validators.required, fechaFuturaValidator()]]
  });
  protected readonly contexto = crearGrupoContextoHechos();
  protected readonly evaluacion = crearGrupoEvaluacion();

  /** Con la bandera `violencias`, contexto y presunto ofensor solo existen si la atención está relacionada con violencias. */
  protected readonly relacionadaConViolencias = computed(() => this.tipologia().relacionada === true);
  protected readonly pasos = computed<PasoPrimerContacto[]>(() => {
    const violencias: PasoPrimerContacto[] = !this.bloqueViolencias ? ['agresor'] : this.relacionadaConViolencias() ? ['violencias', 'contexto', 'agresor'] : ['violencias'];
    const evaluacion: PasoPrimerContacto[] = this.bloqueEvaluacion ? ['evaluacion'] : [];
    return ['consentimiento', 'caracterizacion', 'valoracion', 'componentes', ...violencias, ...evaluacion, 'plan'];
  });

  protected readonly casoActivo = computed(() => this.casoDetectado() ?? this.novedad().casoActivo);
  /** Se pide la decisión cuando hay caso activo pendiente de resolver (recontacto) o el servidor lo exigió. */
  protected readonly requiereDecision = computed(() => !!this.casoActivo() && (this.novedad().recontacto || !!this.casoDetectado()));

  ngOnInit(): void {
    this.borrador = crearBorrador<BorradorPrimerContacto>(`primer-contacto:${this.novedad().idAtencion}`);
    this.agresor.controls.vinculo.valueChanges.subscribe((vinculo) => this.aplicarReglaVinculoOtro(vinculo));
    this.prellenarCaracterizacion();
    this.restaurarBorrador();
    this.cargarCatalogos();
    if (this.soloLectura()) this.deshabilitarTodo();
  }

  /** Para `cambiosSinGuardarGuard` (lo expone la página). */
  tieneCambiosPendientes(): boolean {
    if (this.enviado || this.saliendoARecontactos || this.soloLectura()) return false;
    return (
      this.caracterizacion.dirty ||
      this.valoracion.dirty ||
      this.dimensiones.dirty ||
      this.agresor.dirty ||
      this.acuerdos.dirty ||
      this.contexto.dirty ||
      this.evaluacion.dirty ||
      this.tipologiaTocada ||
      !!this.consentimiento()
    );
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
    this.catalogos.obtener('vinculos-agresor').subscribe({
      next: (items) => this.vinculosCatalogo.set(items),
      // El vínculo es opcional: sin catálogo queda «Sin dato» y no bloquea.
      error: () => undefined
    });
    if (this.bloqueViolencias) {
      this.catalogos.obtener('vinculos-agresor-udea').subscribe({
        next: (items) => this.vinculosUdeaCatalogo.set(items),
        error: () => undefined
      });
    }
  }

  /** Cambio de paso desde la cabecera del stepper (por posición). */
  protected irA(paso: number): void {
    this.guardarBorrador(false);
    this.paso.set(paso);
  }

  /** «Anterior» y «Siguiente»: se mueve por los pasos visibles, sean seis o nueve. */
  protected mover(delta: -1 | 1): void {
    this.irA(Math.min(Math.max(this.paso() + delta, 0), this.pasos().length - 1));
  }

  protected visible(paso: PasoPrimerContacto): boolean {
    return this.pasos().includes(paso);
  }

  private mostrar(paso: PasoPrimerContacto): void {
    const indice = this.pasos().indexOf(paso);
    this.paso.set(indice < 0 ? this.pasos().length - 1 : indice);
  }

  protected cambiarTipologia(valor: ValorTipologia): void {
    const dejoDeAplicar = this.tipologia().relacionada === true && valor.relacionada !== true;
    this.tipologia.set(valor);
    this.tipologiaTocada = true;
    if (this.errorViolencias()) this.errorViolencias.set(errorTipologia(valor));
    if (dejoDeAplicar) {
      // Con «No» el contexto y el presunto ofensor dejan de existir: no se guardan ni se envían.
      this.contexto.reset();
      this.agresor.reset();
    }
  }

  private aplicarReglaVinculoOtro(vinculo: string): void {
    const esOtro = this.bloqueViolencias && vinculo === VINCULO_OTRO;
    const control = this.agresor.controls.vinculoOtro;
    control.setValidators(esOtro ? [Validators.required, noSoloEspacios, Validators.minLength(3), Validators.maxLength(100)] : [Validators.maxLength(100)]);
    if (!esOtro && control.value) control.setValue('', { emitEvent: false });
    control.updateValueAndValidity({ emitEvent: false });
    this.vinculoEsOtro.set(esOtro);
  }

  protected alternarDimension(codigo: string, marcada: boolean): void {
    const actual = this.dimensiones.value;
    this.dimensiones.setValue(marcada ? [...new Set([...actual, codigo])] : actual.filter((c) => c !== codigo));
    this.dimensiones.markAsDirty();
  }

  protected tieneDimension(codigo: string): boolean {
    return this.dimensiones.value.includes(codigo);
  }

  protected error(grupo: 'valoracion' | 'agresor' | 'acuerdos', control: string, etiqueta: string): string | null {
    const formulario: FormGroup = grupo === 'valoracion' ? this.valoracion : grupo === 'agresor' ? this.agresor : this.acuerdos;
    const c = formulario.get(control);
    if (c?.errors?.['fechaPasada'] && (c.touched || c.dirty)) return String(c.errors['fechaPasada']);
    return mensajeDeError(c, etiqueta);
  }

  protected guardarBorrador(avisar = true): void {
    if (this.soloLectura()) return;
    const guardado = this.borrador.guardar(this.estadoActual(), this.paso());
    if (avisar) this.notificacion.exito(`Borrador guardado (${new Date(guardado.guardadoEn).toLocaleTimeString('es-CO')}). Puede retomarlo desde esta novedad.`);
  }

  protected descartarBorrador(): void {
    this.borrador.limpiar();
    this.borradorRestauradoEn.set(null);
    this.notificacion.info('Borrador descartado.');
  }

  /** Lleva a Recontactos sin perder lo escrito: queda como borrador de esta novedad. */
  protected irARecontactos(): void {
    this.guardarBorrador(false);
    this.saliendoARecontactos = true;
    void this.router.navigate(['/linea-alma/psicologia/recontactos']);
  }

  protected guardar(): void {
    if (this.soloLectura()) return;
    const errores = this.validar();
    this.erroresResumen.set(errores);
    if (errores.length) return;

    const casoActivo = this.casoActivo();
    if (this.requiereDecision() && casoActivo) {
      const decision = this.decisionCaso();
      if (!decision) {
        this.mostrar('plan');
        this.notificacion.info(`La persona ya tiene el caso ${casoActivo.numeroCaso} activo. Indique si desea vincular esta atención o abrir un caso nuevo.`);
        return;
      }
      if (decision === 'VINCULAR') {
        this.dialogo
          .confirmar({
            titulo: 'Vincular al caso existente',
            subtitulo: `Caso ${casoActivo.numeroCaso}`,
            mensaje: 'La atención quedará vinculada a ese caso en vez de abrir uno nuevo. La decisión es de Psicología y queda en el historial.',
            textoConfirmar: 'Vincular al caso',
            iconoConfirmar: 'link',
            textoCancelar: 'Revisar'
          })
          .subscribe({
            next: (confirmado) => confirmado && this.enviar(casoActivo.numeroCaso),
            error: () => undefined
          });
        return;
      }
      this.enviar('CASO_NUEVO');
      return;
    }
    this.enviar(null);
  }

  private enviar(vincularA: string | 'CASO_NUEVO' | null): void {
    const novedad = this.novedad();
    this.enviando.set(true);
    this.recontactoPendiente.set(false);
    this.servicio.registrarPrimerContacto(novedad.idAtencion, this.construirDto(vincularA)).subscribe({
      next: (respuesta) => {
        this.enviando.set(false);
        this.enviado = true;
        this.borrador.limpiar();
        this.notificacion.exito(
          respuesta.vinculado ? `Atención vinculada al caso ${respuesta.numeroCaso}.` : `Caso ${respuesta.numeroCaso} creado. Próximo control programado.`
        );
        this.casoCreado.emit(respuesta);
      },
      error: (e: ErrorAlma) => {
        this.enviando.set(false);
        if (e.codigo === 'CASO_ACTIVO_EXISTENTE') {
          // RN-ALMA-06: el servidor exige una decisión explícita; se muestra el bloque de decisión en el último paso.
          const detalle = e.detalles as Partial<CasoActivoResumenDto>;
          this.casoDetectado.set(
            detalle.numeroCaso
              ? {
                  numeroCaso: detalle.numeroCaso,
                  estado: detalle.estado ?? 'ACTIVO',
                  fechaApertura: detalle.fechaApertura ?? '',
                  profesional: detalle.profesional ?? null,
                  numeroSeguimientos: detalle.numeroSeguimientos ?? 0,
                  proximoControl: detalle.proximoControl ?? null
                }
              : this.novedad().casoActivo
          );
          this.decisionCaso.set(null);
          this.mostrar('plan');
          this.notificacion.info(e.mensaje);
          return;
        }
        if (e.codigo === 'RECONTACTO_PENDIENTE') {
          // Solo hay casos cerrados y nadie decidió: no se guardó nada. Se conserva lo escrito y se ofrece ir a Recontactos.
          this.guardarBorrador(false);
          this.recontactoPendiente.set(true);
          this.mostrar('plan');
          this.notificacion.info(e.mensaje);
          return;
        }
        const sinCampo = [
          ...aplicarErroresServidor(this.valoracion, e),
          ...aplicarErroresServidor(this.acuerdos, e),
          ...aplicarErroresServidor(this.caracterizacion, e)
        ];
        // La tipología no tiene un control por clave: el mensaje va en el aviso y se lleva a su paso.
        if (e.camposInvalidos['relacionadaConViolencias'] || e.camposInvalidos['tipologiaViolencias']) this.mostrar('violencias');
        this.notificacion.error(sinCampo[0] ?? e.mensaje, e);
        if (e.tipo === 'conflicto') this.conflicto.emit();
      }
    });
  }

  private validar(): ErrorFormulario[] {
    this.valoracion.markAllAsTouched();
    this.acuerdos.markAllAsTouched();
    this.caracterizacion.markAllAsTouched();
    const errores: ErrorFormulario[] = [];
    if (!this.consentimiento()?.otorgado) {
      errores.push({ id: 'pc-consentimiento', etiqueta: 'Consentimiento verbal', mensaje: 'Registre que la persona aceptó de forma voluntaria antes de continuar.' });
    }
    errores.push(...recolectarErrores(this.caracterizacion, this.camposCaracterizacion(), 'pc-car'));
    errores.push(...recolectarErrores(this.valoracion, CAMPOS_VALORACION, 'pc-val'));
    if (this.bloqueViolencias) {
      const falta = errorTipologia(this.tipologia());
      this.errorViolencias.set(falta);
      if (falta === 'relacionada') errores.push({ id: 'pc-vio-relacionada', etiqueta: 'Relación con violencias', mensaje: 'Indique si la atención está relacionada con violencias.' });
      if (falta === 'tipos') errores.push({ id: 'pc-vio-tipos', etiqueta: 'Tipos de violencia', mensaje: 'Marque al menos un tipo de violencia.' });
      if (this.relacionadaConViolencias()) {
        this.contexto.markAllAsTouched();
        this.agresor.markAllAsTouched();
        errores.push(...recolectarErrores(this.contexto, CAMPOS_CONTEXTO_HECHOS, 'pc-ctx'));
        errores.push(...recolectarErrores(this.agresor, CAMPOS_AGRESOR, 'pc-agr'));
      }
    }
    if (this.bloqueEvaluacion) {
      this.evaluacion.markAllAsTouched();
      errores.push(...recolectarErrores(this.evaluacion, CAMPOS_EVALUACION, 'pc-eva'));
    }
    errores.push(...recolectarErrores(this.acuerdos, CAMPOS_ACUERDOS, 'pc-acu'));
    if (errores.length) {
      const primero = errores[0].id;
      this.mostrar(PASO_POR_PREFIJO.find(([prefijo]) => primero.startsWith(prefijo))?.[1] ?? 'plan');
    }
    return errores;
  }

  /** Campos de la caracterización que entran al resumen de errores: con el bloque ampliado, todos los visibles. */
  private camposCaracterizacion(): DescripcionCampos {
    if (!this.bloqueAmpliada) return CAMPOS_CARACTERIZACION;
    const visibles = camposPara('PSICOLOGIA', { extensiones: environment.lineaAlma.extensiones, ampliada: true });
    return Object.fromEntries(visibles.map((campo) => [campo.control, { etiqueta: campo.etiqueta }]));
  }

  private construirDto(vincularA: string | 'CASO_NUEVO' | null): PrimerContactoRequestDto {
    const car = this.caracterizacion.getRawValue();
    const val = this.valoracion.getRawValue();
    const acu = this.acuerdos.getRawValue();
    const dto: PrimerContactoRequestDto = {
      version: this.novedad().version,
      consentimiento: this.consentimiento()!,
      persona: construirPersona(car, this.bloqueAmpliada),
      valoracionRiesgo: { nivel: val.nivel as RiesgoClinico, descripcion: val.descripcion.trim() },
      dimensiones: this.dimensiones.value,
      presuntoAgresor: this.construirAgresor(),
      acuerdos: acu.acuerdos.trim(),
      proximoControl: new Date(acu.proximoControl).toISOString(),
      vincularA
    };
    // Cada bloque del Formulario Violeta viaja solo con su bandera: el backend rechaza campos que no conoce.
    if (this.bloqueViolencias) {
      dto.relacionadaConViolencias = this.relacionadaConViolencias();
      if (this.relacionadaConViolencias()) {
        dto.tipologiaViolencias = this.tipologia().tipos.map((t) => ({ tipo: t.tipo, subtipos: [...t.subtipos] }));
        dto.contextoHechos = construirContextoHechos(this.contexto.getRawValue());
      }
    }
    if (this.bloqueEvaluacion) dto.evaluacion = construirEvaluacion(this.evaluacion.getRawValue());
    return dto;
  }

  private construirAgresor(): PresuntoAgresorDto | null {
    // Con la bandera `violencias`, el presunto ofensor solo existe si la atención está relacionada con violencias.
    if (this.bloqueViolencias && !this.relacionadaConViolencias()) return null;
    const agr = this.agresor.getRawValue();
    const vacioNulo = (v: string): string | null => (v.trim() ? v.trim() : null);
    if (!Object.values(agr).some((v) => String(v).trim())) return null;
    const agresor: PresuntoAgresorDto = {
      nombres: unirNombre(agr.primerNombre, agr.segundoNombre),
      apellidos: unirNombre(agr.primerApellido, agr.segundoApellido),
      vinculo: vacioNulo(agr.vinculo),
      convivencia: agr.convivencia === 'SI' ? true : agr.convivencia === 'NO' ? false : null,
      observaciones: vacioNulo(agr.observaciones)
    };
    if (this.bloqueViolencias) {
      agresor.vinculoOtro = agr.vinculo === VINCULO_OTRO ? vacioNulo(agr.vinculoOtro) : null;
      agresor.vinculoUdea = vacioNulo(agr.vinculoUdea);
    }
    return agresor;
  }

  private estadoActual(): BorradorPrimerContacto {
    return {
      consentimiento: this.consentimiento(),
      caracterizacion: this.caracterizacion.getRawValue(),
      valoracion: this.valoracion.getRawValue(),
      dimensiones: this.dimensiones.value,
      agresor: this.agresor.getRawValue(),
      acuerdos: this.acuerdos.getRawValue(),
      ...(this.bloqueViolencias ? { violencias: this.tipologia(), contexto: this.contexto.getRawValue() } : {}),
      ...(this.bloqueEvaluacion ? { evaluacion: this.evaluacion.getRawValue() } : {}),
      pasoId: this.pasos()[this.paso()]
    };
  }

  private prellenarCaracterizacion(): void {
    this.caracterizacion.patchValue(valoresCaracterizacion(this.novedad().persona));
  }

  private restaurarBorrador(): void {
    const guardado = this.borrador.leer();
    if (!guardado || this.soloLectura()) return;
    const d = guardado.datos;
    this.consentimiento.set(d.consentimiento ?? null);
    this.caracterizacion.patchValue(d.caracterizacion ?? {});
    this.valoracion.patchValue(d.valoracion ?? {});
    this.dimensiones.setValue(d.dimensiones ?? []);
    this.agresor.patchValue(d.agresor ?? {});
    this.acuerdos.patchValue(d.acuerdos ?? {});
    if (this.bloqueViolencias) {
      this.tipologia.set(d.violencias ?? TIPOLOGIA_VACIA);
      this.contexto.patchValue(d.contexto ?? {});
    }
    if (this.bloqueEvaluacion) this.evaluacion.patchValue(d.evaluacion ?? {});
    // Un borrador anterior al Formulario Violeta solo trae la posición: se acota a los pasos de hoy.
    if (d.pasoId) this.mostrar(d.pasoId);
    else this.paso.set(Math.min(guardado.paso ?? 0, this.pasos().length - 1));
    this.borradorRestauradoEn.set(guardado.guardadoEn);
  }

  private deshabilitarTodo(): void {
    this.caracterizacion.disable();
    this.valoracion.disable();
    this.dimensiones.disable();
    this.agresor.disable();
    this.acuerdos.disable();
    this.contexto.disable();
    this.evaluacion.disable();
  }
}
