import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { catchError, forkJoin, map, of } from 'rxjs';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { DerivacionesAlmaService } from '../../../aph/services/derivaciones-alma.service';
import { bloqueActivo } from '../../bloques/bloques-alma';
import { CatalogosAlmaService, etiquetaDe } from '../../catalogos/catalogos-alma.service';
import { ErrorAlma } from '../../http/alma-error';
import { aplicarErroresServidor, mensajeDeError } from '../../http/errores-servidor';
import { environment } from '../../../../../environments/environment';
import { OrigenRemision, etiquetaOrigenRemision, internaAbiertaHacia, remisionesDeOrigen, rutaAbiertaHacia } from '../../remisiones/remisiones-abiertas';
import { ConsentimientoDto, DerivacionInternaDto, EstadoRutaExterna, RutaExternaDto } from '../../types/alma-dto';
import {
  BANDEJA_POR_DESTINO_INTERNO,
  ContextoAlma,
  DESTINOS_PELIGRO_INMINENTE,
  DESTINOS_SIN_DERIVACION,
  ENTIDAD_EXTERNA_OTRA,
  GRUPO_CONVENIO_BIENESTAR,
  ItemCatalogo,
  NombreCatalogo,
  PerfilPanelRutas
} from '../../types/alma.types';
import { ConsentimientoInformadoComponent } from '../consentimiento-informado/consentimiento-informado.component';
import { momentoRedondeado } from '../selector-fecha/fecha-hora';
import { SelectorFechaComponent } from '../selector-fecha/selector-fecha.component';

const ETIQUETA_ESTADO_RUTA: Record<EstadoRutaExterna, string> = {
  ACTIVADA: 'Activada',
  EN_SEGUIMIENTO: 'En seguimiento',
  CERRADA: 'Cerrada'
};

/**
 * `PanelDerivaciones` — «Remisiones y/o rutas internas acordadas» y «Remisiones y/o rutas externas
 * acordadas» de un contexto, con el signo «+» para agregar y, en cada remisión, una o más novedades
 * con fecha y hora (lo que APH capta al volver a comunicarse con la persona).
 *
 * **Frontera F6**: es reutilizable sin cambios por Psicología (J-1.6) porque recibe
 * `contexto = { tipo: 'ATENCION_APH' | 'CASO', id }`. Los destinos salen de los catálogos, nunca de
 * listas quemadas. En las internas `perfil` elige: APH ofrece el listado acordado durante la llamada
 * (`destinos-internos-aph`); Psicología, el completo (`destinos-internos`). Las entidades externas
 * (`rutas-externas`) son las mismas para los dos (solicitud de ajustes de Línea Alma).
 *
 * Consentimiento (RN-ALMA-02): toda derivación lo exige, **salvo peligro inminente hacia SPyB o
 * Línea 123**. Si el padre ya tiene un consentimiento vigente lo pasa en `consentimiento` y no se
 * pide de nuevo; si no, se captura aquí con `ConsentimientoInformado`. **Con `perfil = 'APH'` no se pide
 * consentimiento** (decisión 2026-12-12): lo recoge Psicología en el primer contacto.
 *
 * **Formulario Violeta (plan 2026-12-04, F5; bandera `remisionEspecialistas`).** Psicología ve además
 * «Especialistas por convenio con Bienestar»: se eligen varios y se registra **una remisión interna
 * por cada uno** (destinos del catálogo con `grupo = CONVENIO_BIENESTAR`; sin recurso ni endpoint
 * nuevos). Esos destinos nunca salen en el selector de instancias, así que APH no los ve. En la
 * ruta externa, «Otra» pide cuál. Los campos de gestión por remisión no hacen parte de esta fase.
 *
 * **Ajustes post-revisión (2026-12, punto 9).** Cada remisión muestra quién la abrió (APH, primer
 * contacto o control N) y, con la bandera `controlesVioleta`, un destino que ya tiene una remisión
 * abierta no se puede elegir otra vez: sobre la existente se agregan novedades. Las previas nunca se
 * reemplazan. El servidor repite la regla con `409 REMISION_YA_ABIERTA`.
 *
 * **Solo las de un origen (2026-12-11).** Con `soloOrigen` el panel lista únicamente las remisiones
 * que abrió ese perfil. Lo usa la novedad de Psicología antes del contacto efectivo: mientras solo
 * hay intentos se consultan las de APH, sin las acciones de Psicología. `listado` avisa cuántas hay
 * para que quien aloja el panel pueda no mostrarlo cuando no hay ninguna.
 */
@Component({
  selector: 'app-panel-derivaciones',
  imports: [
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    ConsentimientoInformadoComponent,
    SelectorFechaComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './panel-derivaciones.component.html',
  styleUrl: './panel-derivaciones.component.scss'
})
export class PanelDerivacionesComponent implements OnInit {
  private readonly servicio = inject(DerivacionesAlmaService);
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly contexto = input.required<ContextoAlma>();
  /** Consentimiento ya registrado en la atención; si existe no se vuelve a pedir. */
  readonly consentimiento = input<ConsentimientoDto | null>(null);
  /** La atención omitió el triaje por peligro inminente: habilita la excepción de consentimiento. */
  readonly peligroInminente = input(false);
  /** Solo lectura (atención cerrada, o rol sin permiso de edición). */
  readonly soloLectura = input(false);
  /** Qué listado de remisiones se ofrece. */
  readonly perfil = input<PerfilPanelRutas>('PSICOLOGIA');
  /** APH no pide el consentimiento informado: la remisión se registra sin él. Psicología sí lo exige. */
  protected readonly pideConsentimiento = computed(() => this.perfil() !== 'APH');
  /** Con `false` el título queda solo para lectores de pantalla (la página ya titula el paso). */
  readonly conTitulo = input(true);
  /** Control en el que se registran las remisiones: 1 es el primer contacto. Viaja con la bandera `controlesVioleta`. */
  readonly numeroControl = input<number | null>(null);
  /** Lista solo las remisiones que abrió ese perfil (las que no traen origen cuentan como de APH). `null`: todas. */
  readonly soloOrigen = input<PerfilPanelRutas | null>(null);
  /** Título del panel. */
  readonly titulo = input('Remisiones y rutas acordadas');
  /** Remisiones que el panel está mostrando, cada vez que las carga (o `error` si no pudo). No implica que algo haya cambiado. */
  readonly listado = output<{ internas: number; externas: number; error: boolean }>();
  /** Se emite con la lista actual tras crear o actualizar, para que el padre refresque su estado. */
  readonly cambio = output<{ internas: DerivacionInternaDto[]; externas: RutaExternaDto[] }>();

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal(false);
  protected readonly enviando = signal(false);
  /** Novedades y cierre de remisiones: el backend real aún no los tiene (ver `environment.lineaAlma.extensiones`). */
  protected readonly extensiones = environment.lineaAlma.extensiones;
  protected readonly internas = signal<DerivacionInternaDto[]>([]);
  protected readonly externas = signal<RutaExternaDto[]>([]);
  /** Lo que se pinta: todo, o solo lo de `soloOrigen`. Las reglas de «ya abierta» siguen mirando la lista completa. */
  protected readonly internasVisibles = computed(() => remisionesDeOrigen(this.internas(), this.soloOrigen()));
  protected readonly externasVisibles = computed(() => remisionesDeOrigen(this.externas(), this.soloOrigen()));
  protected readonly destinos = signal<ItemCatalogo[]>([]);
  protected readonly entidades = signal<ItemCatalogo[]>([]);
  protected readonly resultados = signal<ItemCatalogo[]>([]);
  protected readonly estadosRuta = ETIQUETA_ESTADO_RUTA;
  protected readonly estadosRutaLista = Object.keys(ETIQUETA_ESTADO_RUTA) as EstadoRutaExterna[];

  /** Consentimiento capturado en este panel (cuando el padre no aporta uno). */
  protected readonly consentimientoLocal = signal<ConsentimientoDto | null>(null);
  protected readonly formularioAbierto = signal<'interna' | 'externa' | 'especialistas' | null>(null);
  private readonly bloqueEspecialistas = bloqueActivo('remisionEspecialistas');
  private readonly bloqueControles = bloqueActivo('controlesVioleta');
  private readonly conOrigen = bloqueActivo('contactoEfectivo') || this.bloqueControles;
  /** La sección de especialistas es solo de Psicología y va detrás de su bandera. */
  protected readonly conEspecialistas = computed(() => this.bloqueEspecialistas && this.perfil() === 'PSICOLOGIA');
  /** «¿Cuál?» en la ruta externa: mismo bloque de articulación. */
  protected readonly conEntidadOtra = this.bloqueEspecialistas;
  /** Instancias internas del selector: sin los especialistas por convenio, que tienen su propia sección. */
  protected readonly instancias = computed(() => this.destinos().filter((d) => d.grupo !== GRUPO_CONVENIO_BIENESTAR));
  protected readonly especialistas = computed(() => this.destinos().filter((d) => d.grupo === GRUPO_CONVENIO_BIENESTAR));
  protected readonly entidadEsOtra = signal(false);
  protected readonly rutaEnEdicion = signal<string | null>(null);

  protected readonly formInterna = this.fb.nonNullable.group({
    destino: ['', Validators.required],
    motivo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    peligro: [false]
  });
  protected readonly formExterna = this.fb.nonNullable.group({
    entidad: ['', Validators.required],
    motivo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    fechaActivacion: [this.hoy(), Validators.required],
    peligro: [false],
    entidadOtra: ['', Validators.maxLength(100)]
  });
  /** Especialistas por convenio: varios a la vez, con un mismo motivo. */
  protected readonly formEspecialistas = this.fb.nonNullable.group({
    destinos: [[] as string[], Validators.required],
    motivo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]]
  });
  /** Novedad con fecha y hora sobre una remisión ya registrada (interna o externa). */
  protected readonly formSeguimiento = this.fb.nonNullable.group({
    novedad: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    observaciones: ['', Validators.maxLength(500)],
    fechaHora: [this.ahoraLocal(), Validators.required]
  });
  protected readonly seguimientoAbierto = signal<string | null>(null);
  /** Tope del calendario de la novedad: no se registra en un día futuro. Se refresca al abrir el formulario. */
  protected readonly hoyMaximo = signal(new Date());
  /** Cierre de una derivación interna: resultado obligatorio. Cerrarla no cierra la atención. */
  protected readonly cierreInternaAbierto = signal<string | null>(null);
  protected readonly formCierreInterna = this.fb.nonNullable.group({
    resultado: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]]
  });

  protected readonly formRuta = this.fb.nonNullable.group({
    estado: ['EN_SEGUIMIENTO' as EstadoRutaExterna, Validators.required],
    resultado: ['', Validators.maxLength(500)]
  });

  protected readonly consentimientoVigente = computed(() => this.consentimiento() ?? this.consentimientoLocal());

  ngOnInit(): void {
    this.cargar();
    // «No acepta» y «No aplica» solo dejan constancia: no exigen motivo ni consentimiento.
    this.formInterna.controls.destino.valueChanges.subscribe((codigo) => this.motivoOpcional(this.formInterna.controls.motivo, codigo));
    // Cerrar una ruta exige resultado: el campo lo pide desde que se elige «Cerrada».
    this.formRuta.controls.estado.valueChanges.subscribe((estado) => {
      const resultado = this.formRuta.controls.resultado;
      resultado.setValidators(estado === 'CERRADA' ? [Validators.required, Validators.maxLength(500)] : [Validators.maxLength(500)]);
      resultado.updateValueAndValidity();
    });
    this.formExterna.controls.entidad.valueChanges.subscribe((codigo) => {
      this.motivoOpcional(this.formExterna.controls.motivo, codigo);
      this.aplicarReglaEntidadOtra(codigo);
    });
  }

  /** «¿Cuál?» es obligatorio (3 a 100) solo cuando la entidad es «Otra» (§6.3 del plan). */
  private aplicarReglaEntidadOtra(codigo: string): void {
    const esOtra = this.conEntidadOtra && codigo === ENTIDAD_EXTERNA_OTRA;
    const control = this.formExterna.controls.entidadOtra;
    control.setValidators(esOtra ? [Validators.required, Validators.pattern(/\S/), Validators.minLength(3), Validators.maxLength(100)] : [Validators.maxLength(100)]);
    if (!esOtra && control.value) control.setValue('');
    control.updateValueAndValidity();
    this.entidadEsOtra.set(esOtra);
  }

  protected esEspecialista(codigo: string): boolean {
    return this.destinos().some((d) => d.codigo === codigo && d.grupo === GRUPO_CONVENIO_BIENESTAR);
  }

  protected alternarEspecialista(codigo: string, marcado: boolean): void {
    const control = this.formEspecialistas.controls.destinos;
    control.setValue(marcado ? [...new Set([...control.value, codigo])] : control.value.filter((c) => c !== codigo));
    control.markAsDirty();
    control.markAsTouched();
  }

  protected especialistaMarcado(codigo: string): boolean {
    return this.formEspecialistas.controls.destinos.value.includes(codigo);
  }

  private motivoOpcional(control: FormControl<string>, codigo: string): void {
    control.setValidators(
      this.sinDerivacion(codigo)
        ? [Validators.maxLength(500)]
        : [Validators.required, Validators.minLength(5), Validators.maxLength(500)]
    );
    control.updateValueAndValidity();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    forkJoin({
      internas: this.servicio.listarInternas(this.contexto()),
      externas: this.servicio.listarRutasExternas(this.contexto()),
      destinos: this.catalogos.obtener(this.catalogoInterno()),
      entidades: this.catalogos.obtener(this.catalogoExterno()),
      resultados: this.catalogos.obtener('resultados-ruta-externa')
    }).subscribe({
      next: (datos) => {
        this.internas.set(datos.internas);
        this.externas.set(datos.externas);
        this.destinos.set(datos.destinos);
        this.entidades.set(datos.entidades);
        this.resultados.set(datos.resultados);
        this.cargando.set(false);
        this.avisarListado();
      },
      error: () => {
        this.catalogos.invalidar();
        this.errorCarga.set(true);
        this.cargando.set(false);
        this.listado.emit({ internas: 0, externas: 0, error: true });
      }
    });
  }

  private catalogoInterno(): NombreCatalogo {
    return this.perfil() === 'APH' && environment.lineaAlma.extensiones ? 'destinos-internos-aph' : 'destinos-internos';
  }

  private catalogoExterno(): NombreCatalogo {
    return 'rutas-externas';
  }

  /** Remisión interna abierta hacia ese destino (punto 9). Sin la bandera no se bloquea nada. */
  protected internaYaAbierta(codigo: string): boolean {
    return this.bloqueControles && !!internaAbiertaHacia(this.internas(), codigo);
  }

  /** «Otra» se distingue por su texto, así que no se bloquea en el selector: lo valida el servidor. */
  protected rutaYaAbierta(codigo: string): boolean {
    return this.bloqueControles && codigo !== ENTIDAD_EXTERNA_OTRA && !!rutaAbiertaHacia(this.externas(), codigo);
  }

  protected hayInstanciaAbierta(): boolean {
    return this.instancias().some((d) => this.internaYaAbierta(d.codigo));
  }

  protected hayEspecialistaAbierto(): boolean {
    return this.especialistas().some((d) => this.internaYaAbierta(d.codigo));
  }

  protected hayEntidadAbierta(): boolean {
    return this.entidades().some((e) => this.rutaYaAbierta(e.codigo));
  }

  protected etiquetaOrigen(remision: OrigenRemision): string | null {
    return etiquetaOrigenRemision(remision);
  }

  /** Origen que acompaña a cada remisión nueva. Cada campo viaja solo con su bandera. */
  private origen(): { perfilOrigen?: PerfilPanelRutas; numeroControl?: number } {
    const numeroControl = this.numeroControl();
    return {
      ...(this.conOrigen ? { perfilOrigen: this.perfil() } : {}),
      ...(this.bloqueControles && numeroControl ? { numeroControl } : {})
    };
  }

  /** `true` para «No acepta / No toma ninguna decisión» y «No aplica». */
  protected sinDerivacion(codigo: string): boolean {
    return DESTINOS_SIN_DERIVACION.includes(codigo);
  }

  /** Módulo de Casilda al que llega la remisión, si el destino tiene bandeja propia. */
  protected bandejaDe(codigo: string): string | null {
    return BANDEJA_POR_DESTINO_INTERNO[codigo] ?? null;
  }

  protected etiquetaDestino(codigo: string): string {
    return etiquetaDe(this.destinos(), codigo);
  }

  protected etiquetaEntidad(codigo: string): string {
    return etiquetaDe(this.entidades(), codigo);
  }

  protected etiquetaResultado(codigo: string): string {
    return etiquetaDe(this.resultados(), codigo);
  }

  protected abrir(tipo: 'interna' | 'externa' | 'especialistas'): void {
    this.formularioAbierto.set(tipo);
    const peligro = this.peligroInminente();
    this.formInterna.reset({ destino: '', motivo: '', peligro });
    this.formExterna.reset({ entidad: '', motivo: '', fechaActivacion: this.hoy(), peligro, entidadOtra: '' });
    this.formEspecialistas.reset({ destinos: [], motivo: '' });
    this.consentimientoLocal.set(null);
  }

  protected cancelar(): void {
    this.formularioAbierto.set(null);
  }

  /** La excepción por peligro inminente solo se ofrece hacia los destinos que la admiten. */
  protected admitePeligro(codigo: string): boolean {
    return DESTINOS_PELIGRO_INMINENTE.includes(codigo);
  }

  protected faltaConsentimiento(peligro: boolean, codigo: string): boolean {
    if (!this.pideConsentimiento() || this.sinDerivacion(codigo)) return false;
    return !(peligro && this.admitePeligro(codigo)) && !this.consentimientoVigente();
  }

  protected error(grupo: 'interna' | 'externa' | 'ruta' | 'especialistas', control: string, etiqueta: string): string | null {
    const formulario: FormGroup =
      grupo === 'interna' ? this.formInterna : grupo === 'externa' ? this.formExterna : grupo === 'especialistas' ? this.formEspecialistas : this.formRuta;
    return mensajeDeError(formulario.get(control), etiqueta);
  }

  protected guardarInterna(): void {
    this.formInterna.markAllAsTouched();
    const v = this.formInterna.getRawValue();
    const peligro = v.peligro && this.admitePeligro(v.destino);
    if (this.formInterna.invalid || this.faltaConsentimiento(v.peligro, v.destino)) return;
    this.enviando.set(true);
    this.servicio
      .crearInterna({
        tipoContexto: this.contexto().tipo,
        idContexto: this.contexto().id,
        destino: v.destino,
        motivo: v.motivo.trim() || 'Sin derivación',
        peligroInminente: peligro,
        consentimiento: peligro || this.sinDerivacion(v.destino) ? null : this.consentimientoVigente(),
        ...this.origen()
      })
      .subscribe({
        next: () => this.tras('Remisión registrada.'),
        error: (e: ErrorAlma) => this.fallo(e, this.formInterna)
      });
  }

  protected guardarExterna(): void {
    this.formExterna.markAllAsTouched();
    const v = this.formExterna.getRawValue();
    const peligro = v.peligro && this.admitePeligro(v.entidad);
    if (this.formExterna.invalid || this.faltaConsentimiento(v.peligro, v.entidad)) return;
    this.enviando.set(true);
    this.servicio
      .crearRutaExterna({
        tipoContexto: this.contexto().tipo,
        idContexto: this.contexto().id,
        entidad: v.entidad,
        motivo: v.motivo.trim() || 'Sin derivación',
        fechaActivacion: v.fechaActivacion,
        peligroInminente: peligro,
        consentimiento: peligro || this.sinDerivacion(v.entidad) ? null : this.consentimientoVigente(),
        // Solo viaja con la bandera: el backend rechaza campos que no conoce.
        ...(this.conEntidadOtra ? { entidadOtra: v.entidad === ENTIDAD_EXTERNA_OTRA ? v.entidadOtra.trim() : null } : {}),
        ...this.origen()
      })
      .subscribe({
        next: () => this.tras('Remisión registrada.'),
        error: (e: ErrorAlma) => this.fallo(e, this.formExterna)
      });
  }

  /**
   * Registra una remisión interna por cada especialista elegido (§6.3). Cada una se guarda por
   * separado: si alguna falla, las demás quedan y se avisa cuáles faltaron para reintentar solo esas.
   */
  protected guardarEspecialistas(): void {
    this.formEspecialistas.markAllAsTouched();
    const v = this.formEspecialistas.getRawValue();
    const consentimiento = this.consentimientoVigente();
    if (this.formEspecialistas.invalid || !consentimiento) return;
    this.enviando.set(true);
    const contexto = this.contexto();
    forkJoin(
      v.destinos.map((destino) =>
        this.servicio
          .crearInterna({ tipoContexto: contexto.tipo, idContexto: contexto.id, destino, motivo: v.motivo.trim(), peligroInminente: false, consentimiento, ...this.origen() })
          .pipe(
            map(() => ({ destino, error: null as ErrorAlma | null })),
            catchError((error: ErrorAlma) => of({ destino, error }))
          )
      )
    ).subscribe({
      next: (resultados) => {
        const fallidas = resultados.filter((r) => r.error);
        if (fallidas.length === 0) {
          this.tras(resultados.length === 1 ? 'Remisión a especialista registrada.' : `${resultados.length} remisiones a especialistas registradas.`);
          return;
        }
        this.enviando.set(false);
        // Quedan marcadas solo las que no se guardaron, para reintentar sin duplicar las demás.
        this.formEspecialistas.controls.destinos.setValue(fallidas.map((r) => r.destino));
        const nombres = fallidas.map((r) => this.etiquetaDestino(r.destino)).join(', ');
        this.notificacion.error(`No se pudo registrar la remisión a: ${nombres}. ${fallidas[0].error?.mensaje ?? ''}`.trim(), fallidas[0].error);
        if (fallidas.length < resultados.length) this.recargarListas();
      },
      error: (e: ErrorAlma) => this.fallo(e, this.formEspecialistas)
    });
  }

  // ───────────────────────── novedades de una remisión ─────────────────────────

  protected abrirSeguimiento(id: string): void {
    this.cierreInternaAbierto.set(null);
    this.seguimientoAbierto.set(id);
    this.rutaEnEdicion.set(null);
    this.hoyMaximo.set(new Date());
    this.formSeguimiento.reset({ novedad: '', observaciones: '', fechaHora: this.ahoraLocal() });
  }

  protected abrirCierreInterna(id: string): void {
    this.seguimientoAbierto.set(null);
    this.rutaEnEdicion.set(null);
    this.formCierreInterna.reset({ resultado: '' });
    this.cierreInternaAbierto.set(id);
  }

  protected cancelarCierreInterna(): void {
    this.cierreInternaAbierto.set(null);
  }

  protected guardarCierreInterna(d: DerivacionInternaDto): void {
    this.formCierreInterna.markAllAsTouched();
    if (this.formCierreInterna.invalid) return;
    this.enviando.set(true);
    this.servicio
      .cerrarInterna(d.idDerivacion, { version: d.version ?? 1, estado: 'CERRADA', resultado: this.formCierreInterna.getRawValue().resultado.trim() })
      .subscribe({
        next: () => {
          this.cierreInternaAbierto.set(null);
          this.tras('Derivación cerrada.');
        },
        error: (e: ErrorAlma) => this.fallo(e, this.formCierreInterna)
      });
  }

  protected etiquetaEstadoInterna(estado: DerivacionInternaDto['estado']): string {
    return { REGISTRADA: 'Registrada', ENVIADA: 'Enviada', RECIBIDA: 'Recibida', RECHAZADA: 'Rechazada', CERRADA: 'Cerrada' }[estado];
  }

  protected cancelarSeguimiento(): void {
    this.seguimientoAbierto.set(null);
  }

  protected guardarSeguimiento(tipo: 'interna' | 'externa', id: string): void {
    this.formSeguimiento.markAllAsTouched();
    const v = this.formSeguimiento.getRawValue();
    const momento = new Date(v.fechaHora);
    if (!Number.isNaN(momento.getTime()) && momento.getTime() > Date.now() + 60_000) {
      this.formSeguimiento.controls.fechaHora.setErrors({ servidor: 'La fecha y la hora no pueden ser futuras.' });
    }
    if (this.formSeguimiento.invalid) return;
    this.enviando.set(true);
    const observaciones = v.observaciones.trim();
    const cuerpo = { novedad: v.novedad.trim(), fechaHora: momento.toISOString(), ...(observaciones ? { observaciones } : {}) };
    const alExito = () => {
      this.seguimientoAbierto.set(null);
      this.tras('Novedad registrada.');
    };
    const alFallar = (e: ErrorAlma) => this.fallo(e, this.formSeguimiento);
    if (tipo === 'interna') this.servicio.agregarSeguimientoInterna(id, cuerpo).subscribe({ next: alExito, error: alFallar });
    else this.servicio.agregarSeguimientoRuta(id, cuerpo).subscribe({ next: alExito, error: alFallar });
  }

  protected errorSeguimiento(control: 'novedad' | 'fechaHora', etiqueta: string): string | null {
    return mensajeDeError(this.formSeguimiento.get(control), etiqueta);
  }

  protected editarRuta(ruta: RutaExternaDto): void {
    this.seguimientoAbierto.set(null);
    this.rutaEnEdicion.set(ruta.idRuta);
    this.formRuta.reset({
      estado: ruta.estado === 'ACTIVADA' ? 'EN_SEGUIMIENTO' : ruta.estado,
      resultado: ruta.resultado ?? ''
    });
  }

  protected guardarRuta(ruta: RutaExternaDto): void {
    this.formRuta.markAllAsTouched();
    const v = this.formRuta.getRawValue();
    if (v.estado === 'CERRADA' && !v.resultado.trim()) {
      this.formRuta.controls.resultado.setErrors({ servidor: 'Registre el resultado para cerrar la ruta.' });
      return;
    }
    if (this.formRuta.invalid) return;
    this.enviando.set(true);
    this.servicio
      .actualizarRutaExterna(ruta.idRuta, { version: ruta.version, estado: v.estado, resultado: v.resultado.trim() || null })
      .subscribe({
        next: () => {
          this.rutaEnEdicion.set(null);
          this.tras('Ruta actualizada.');
        },
        error: (e: ErrorAlma) => {
          if (e.tipo === 'conflicto') this.rutaEnEdicion.set(null);
          this.fallo(e, this.formRuta);
          if (e.tipo === 'conflicto') this.recargarListas();
        }
      });
  }

  private tras(mensaje: string): void {
    this.enviando.set(false);
    this.formularioAbierto.set(null);
    this.notificacion.exito(mensaje);
    this.recargarListas();
  }

  private recargarListas(): void {
    forkJoin({
      internas: this.servicio.listarInternas(this.contexto()),
      externas: this.servicio.listarRutasExternas(this.contexto())
    }).subscribe({
      next: (datos) => {
        this.internas.set(datos.internas);
        this.externas.set(datos.externas);
        this.avisarListado();
        this.cambio.emit(datos);
      },
      error: (e: ErrorAlma) => this.notificacion.error(e.mensaje, e)
    });
  }

  private avisarListado(): void {
    this.listado.emit({ internas: this.internasVisibles().length, externas: this.externasVisibles().length, error: false });
  }

  private fallo(error: ErrorAlma, formulario: FormGroup): void {
    this.enviando.set(false);
    const sinCampo = aplicarErroresServidor(formulario, error);
    this.notificacion.error(sinCampo[0] ?? error.mensaje, error);
    // Otra persona abrió una remisión a ese destino mientras tanto: se trae para agregarle la novedad.
    if (error.codigo === 'REMISION_YA_ABIERTA') this.recargarListas();
  }

  /** Ahora en hora local (`YYYY-MM-DDTHH:mm`), redondeado hacia abajo al paso de la lista de horas. */
  private ahoraLocal(): string {
    return momentoRedondeado();
  }

  private hoy(): string {
    const ahora = new Date();
    const mes = String(ahora.getMonth() + 1).padStart(2, '0');
    const dia = String(ahora.getDate()).padStart(2, '0');
    return `${ahora.getFullYear()}-${mes}-${dia}`;
  }
}
