import { Component, OnInit, ViewChild, AfterViewInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormControl } from '@angular/forms';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ModalDetalleSolicitudComponent } from '../modal-detalle-solicitud/modal-detalle-solicitud.component';
import { ModalHistorialCasoComponent } from '../modal-historial-caso/modal-historial-caso.component';
import { RepartoModalComponent } from '../modal-reparto/modal-reparto.component';

import { ModalDireccionComponent } from '../modal-direccion/modal-direccion.component';
import { construirDireccion } from '../../core/direccion/construir-direccion';
import { ModalDiscapacidadComponent } from '../modal-discapacidad/modal-discapacidad.component';
import { ModalCorreoComponent } from '../modal-correo/modal-correo.component';
import { ModalTelefonoComponent } from '../modal-telefono/modal-telefono.component';
import { ModalHechosComponent } from '../modal-hechos/modal-hechos.component';
import { ModalRemisionComponent } from '../modal-remision/modal-remision.component';
import { RemitirLineaAlmaComponent } from '../remitir-linea-alma/remitir-linea-alma.component';
import { DatosRemisionLineaAlma } from '../remitir-linea-alma/remitir-linea-alma-dialog.component';
import { ModalMedidasProteccionComponent } from '../modal-medidas-proteccion/modal-medidas-proteccion.component';
import { SeccionPresuntoAgresorComponent, AgresorRegistrado } from '../seccion-presunto-agresor/seccion-presunto-agresor.component';
import { SeccionApreciacionesComponent, ApreciacionRegistrada } from '../seccion-apreciaciones/seccion-apreciaciones.component';
import { TablaCitasComponent } from '../tabla-citas/tabla-citas.component';

import { ModalCompromisosPersonaComponent } from '../modal-compromisos-persona/modal-compromisos-persona.component';
import { ModalCompromisosProfesionalesComponent } from '../modal-compromisos-profesionales/modal-compromisos-profesionales.component';
import { SeguimientoVbg } from '../seccion-seguimientos/seccion-seguimientos.component';
import { DialogoExitoComponent } from '../dialog-exito/dialog-exito.component';
import { AgendamientoSeguimientoService } from '../../services/agendamiento-seguimiento.service';
import { GrupoAtencionComponent } from '../grupo-atencion/grupo-atencion.component';
import { AuthService } from '../../services/auth.service';
import { AtencionRegistroRequestDto, CasoDto, CitaDto, EstadoCitaEnum, HechoRequestDto, SeguimientoAtencionRequestDto, SolicitudService, VinculoUdeAEnum } from '../../services/solicitud.service';
import { MaestroDto } from '../../services/listas.service';
import { MaestrosVbgService } from '../../services/maestros-vbg.service';
import { RegistroVbgDatosService } from '../../services/registro-vbg-datos.service';
import { AMBITO_OCURRENCIA, FORMA_OCURRENCIA } from '../../core/catalogos/catalogo-vbg';
import { ordenarOpciones } from '../../core/catalogos/ordenar-opciones';
import { environment } from '../../../environments/environment';
import { TablaCasosComponent } from '../tabla-casos/tabla-casos.component';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { DialogoService } from '../../core/a11y/dialogo.service';
import { ConsentimientoAcuerdosComponent } from '../consentimiento-acuerdos/consentimiento-acuerdos.component';
import { CompromisoRegistrado, combinarCompromisos, prepararCompromisos } from '../../core/vbg/compromiso-narrativo';
import { servicioDisponibleEnEquipoAtencion, tiposApreciacionPorServicio } from '../../core/vbg/servicios-atencion';
import { formatFechaHoraCita } from '../../custom-date-adapter';

@Component({
    selector: 'app-registro-atencion',
    imports: [
    GrupoAtencionComponent,
      RemitirLineaAlmaComponent,
        CommonModule,
        ReactiveFormsModule,
        MatTabsModule,
        MatCardModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatButtonModule,
        MatIconModule,
        MatSnackBarModule,
        MatDialogModule,
        MatRadioModule,
        MatTableModule,
        MatPaginatorModule,
        MatSortModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatAutocompleteModule,
        MatCheckboxModule,
        FormsModule,
        TablaCasosComponent,
        SeccionPresuntoAgresorComponent,
        SeccionApreciacionesComponent,
        ConsentimientoAcuerdosComponent,
    ],
    templateUrl: './registro-atencion.component.html',
    styleUrls: ['./registro-atencion.component.scss', './registro-atencion.consulta.scss'],
    animations: [
        trigger('detailExpand', [
            state('collapsed', style({ height: '0px', minHeight: '0', visibility: 'hidden' })),
            state('expanded', style({ height: '*', visibility: 'visible' })),
            transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
        ]),
    ]
})
export class RegistroAtencionComponent implements OnInit, AfterViewInit {
  private readonly notificacion = inject(NotificacionService);
  private readonly dialogoServicio = inject(DialogoService);
  private readonly maestrosVbg = inject(MaestrosVbgService);
  private readonly route = inject(ActivatedRoute);

  private readonly registroVbgDatos = inject(RegistroVbgDatosService);
  private readonly agendamientoSeguimiento = inject(AgendamientoSeguimientoService);
  atencionForm!: FormGroup;
  atencionId: number | null = null;
  casoId: number | null = null;
  citaAtencionId: number | null = null;
  fechaCitaSeguimiento = 'Sin cita seleccionada';
  estadoCargaAtencion: 'pendiente' | 'cargando' | 'listo' | 'error' = 'listo';
  estadoCompromisos: 'pendiente' | 'cargando' | 'listo' | 'error' = 'pendiente';
  estadoDetalle: 'pendiente' | 'cargando' | 'listo' | 'error' = 'pendiente';
  private citaSeguimientoPendiente: { citaId: number; casoId: number } | null = null;
  activeTabIndex = 0;
  private readonly maestrosUrl = `${environment.apiBaseUrl}/maestros`;

  casoPorAtender: any[] = [];
  dataSource = new MatTableDataSource<any>(this.casoPorAtender);
  totalElementosCasos = 0;
  pageIndexCasos = 0;
  pageSizeCasos = 10;
  displayedColumnsTablaInicial: string[] = [
    'expand', 'id', 'etapa', 'atenciones', 'nombre', 'documento', 'fechaReparto', 'fechaUltimaAtencion',
    'tipoAsignacion', 'profesional', 'acciones'
  ];

  @ViewChild(MatSort) sort?: MatSort;

  modoAtencion = false;
  casoSeleccionado: any = null;


  private readonly longitudesPorTipoDocumento: Record<string, number> = {
    CC: 10, TI: 11, CE: 6, RC: 11, NUIP: 10, NIP: 11, PA: 16, PAS: 16
  };

  get maxLongitudDocumento(): number {
    const tipo = String(this.atencionForm?.get('tipoDocumento')?.value ?? '').toUpperCase().trim();
    if (!tipo) {
      return 20;
    }
    for (const key of Object.keys(this.longitudesPorTipoDocumento)) {
      if (tipo.includes(key)) {
        return this.longitudesPorTipoDocumento[key];
      }
    }
    return 20;
  }

  soloDigitos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = input.value.replace(/\D/g, '').slice(0, this.maxLongitudDocumento);
    if (input.value !== limpio) {
      input.value = limpio;
      this.atencionForm.get('documento')?.setValue(limpio, { emitEvent: false });
    }
  }


  expandedElement: any | null = null;

  get soloLectura(): boolean {
    return this.authService.isRevisor() && !this.authService.hasAnyRole(['ADMIN', 'COORDINADOR', 'PROFESIONAL']);
  }

  get puedeGestionarReparto(): boolean {
    return this.authService.puedeRepartirSolicitudes();
  }

  filterValues: any = {
    id: '',
    nombre: '',
    documento: '',
    fechaReparto: '',
    fechaUltimaAtencion: '',
    tipoAsignacion: '',
    profesional: '',
    etapa: 'todos',
    estado: 'todos'
  };

  discapacidadesRegistradas: any[] = [];
  correoRegistrados: any[] = [];
  telefonosRegistrados: any[] = [];
  apreciacionesJuridicas: ApreciacionRegistrada[] = [];
  apreciacionesPsicologicas: ApreciacionRegistrada[] = [];
  hechosRegistrados: any[] = [];
  remisionesRegistrados: any[] = [];
  /** VBG-07-02/03: rutas internas y externas, dos grupos de checkboxes. */
  rutasInternasSel: number[] = [];
  rutasExternasSel: number[] = [];
  catalogoRutasInternas: MaestroDto[] = [];
  catalogoRutasExternas: MaestroDto[] = [];
  medidasRegistradas: any[] = [];
  agresoresRegistrados: AgresorRegistrado[] = [];
  agresoresCargados = false;

  compromisosPersona: CompromisoRegistrado[] = [];
  consentimientoAcuerdos: File | null = null;
  compromisosProfesional: CompromisoRegistrado[] = [];
  private compromisosCargadosPara: number | null = null;
  detalleAtencionCargado = false;
  seguimientosRegistrados: SeguimientoVbg[] = [];
  guardandoCompromisos = false;
  tabErrors = new Set<string>();

  private readonly tabFieldMap: { tab: string; label: string; control: string; condition?: () => boolean }[] = [
    { tab: 'Registro de atención', label: 'Tipo de servicio', control: 'tipoServicio' },
    { tab: 'Registro de atención', label: 'Forma de la entrevista', control: 'lugarEntrevista' },
    { tab: 'Registro de atención', label: 'Forma de ocurrencia', control: 'queForma' },
    { tab: 'Registro de atención', label: 'Ámbito de ocurrencia', control: 'ambitoOcurrencia' },
    { tab: 'Datos de la persona', label: 'Tipo de documento', control: 'tipoDocumento' },
    { tab: 'Datos de la persona', label: 'Documento de identificación', control: 'documento' },
    { tab: 'Datos de la persona', label: 'Fecha de nacimiento', control: 'fechaNacimiento' },
    { tab: 'Datos de la persona', label: 'Primer nombre', control: 'primerNombre' },
    { tab: 'Datos de la persona', label: 'Primer apellido', control: 'primerApellido' },
    { tab: 'Datos de la persona', label: 'Sexo', control: 'sexo' },
    { tab: 'Datos de la persona', label: 'Etnia', control: 'etnia' },
    { tab: 'Datos de la persona', label: 'Identidad de género', control: 'identidadSexual' },
    { tab: 'Datos de la persona', label: 'Orientación sexual', control: 'orientacionSexual' },
    { tab: 'Datos de la persona', label: 'EPS', control: 'eps' },
    { tab: 'Datos de la persona', label: 'Régimen de salud', control: 'regimenSalud' },
    { tab: 'Datos de la persona', label: 'Ciudad de nacimiento', control: 'ciudadNacimiento' },
    { tab: 'Datos complementarios', label: 'Vínculo', control: 'vinculo' },
    { tab: 'Datos complementarios', label: 'Unidad académica', control: 'unidadAcademica' },
    { tab: 'Datos complementarios', label: 'Programa', control: 'programa' },
    { tab: 'Datos complementarios', label: 'Unidad administrativa', control: 'unidadAdministrativa' },
    { tab: 'Datos complementarios', label: 'Campus', control: 'campus' },
    { tab: 'Documentación', label: 'Tiempo ocurrido (valor)', control: 'tiempoOcurridoValor' },
    { tab: 'Documentación', label: 'Tiempo ocurrido (unidad)', control: 'tiempoOcurridoUnidad' },
    { tab: 'Documentación', label: '¿De qué forma?', control: 'queForma' },
    { tab: 'Documentación', label: 'Lugar de los hechos', control: 'lugarHechos' },
    { tab: 'Documentación', label: 'Violencia de género', control: 'violenciaGenero' },
    { tab: 'Documentación', label: 'Violencia misional', control: 'violenciaMisional' },
    {
      tab: 'Documentación', label: 'Actividad misional', control: 'actividadMisional',
      condition: () => this.atencionForm?.get('violenciaMisional')?.value === 'SI'
    },
    { tab: 'Estado del caso', label: 'Estado del caso', control: 'estadosCaso' },
  ];

  psicologicaSel: number[] = [];
  fisicaSel: number[] = [];
  sexualSel: number[] = [];
  institucionalSel: number[] = [];
  economicaSel: number[] = [];
  informaticaSel: number[] = [];
  prejuicioSel: number[] = [];

  listaSexo: string[] = [];
  listaEtnias: string[] = [];
  listaProgramas: string[] = [];
  listaIdentidadSexual: string[] = [];
  listaOrientacionSexual: string[] = [];
  listaVinculos: string[] = [];
  listaVinculosAgresorVictima: string[] = [];
  listaUnidadesAdministrativas: string[] = [];
  listaTipoViolencia: string[] = [];
  listaSubTipoViolencia: string[] = [];
  tiposSolicitud: string[] = [];
  municipiosEntrevista: MaestroDto[] = [];
  lugaresEntrevista: MaestroDto[] = [];
  listaDepartamentos: MaestroDto[] = [];
  listaDepartamentosFiltrados: MaestroDto[] = [];
  municipiosNacimiento: MaestroDto[] = [];
  municipiosNacimientoFiltrados: MaestroDto[] = [];
  municipiosResidencia: MaestroDto[] = [];
  municipiosResidenciaFiltrados: MaestroDto[] = [];
  municipiosHechos: MaestroDto[] = [];
  municipiosHechosFiltrados: MaestroDto[] = [];
  listaRegimenSalud: string[] = [];
  listaEPSRegimen: string[] = [];
  tiposServicio: string[] = [];
  tiposDoc: string[] = [];
  campusM: string[] = [];
  unidadesAcademicasM: string[] = [];
  queForma: string[] = [];
  ambitoOcurrencia: string[] = [];
  lugarHechos: string[] = [];
  actividadesMisionales: string[] = [];
  estadosCaso: string[] = [];
  catalogoEstadosCaso: MaestroDto[] = [];
  listaTiemposOcurridoUnidad: string[] = [];
  catalogoTiemposOcurridoUnidad: MaestroDto[] = [];

  catalogoSexos: MaestroDto[] = [];
  catalogoEtnias: MaestroDto[] = [];
  catalogoProgramas: MaestroDto[] = [];
  catalogoIdentidadesSexuales: MaestroDto[] = [];
  catalogoOrientacionesSexuales: MaestroDto[] = [];
  catalogoVinculosUdea: MaestroDto[] = [];
  catalogoVinculosAgresorVictima: MaestroDto[] = [];
  catalogoUnidadesAdministrativas: MaestroDto[] = [];
  catalogoRegimenes: MaestroDto[] = [];
  catalogoEps: MaestroDto[] = [];
  catalogoTiposServicio: MaestroDto[] = [];
  catalogoCampus: MaestroDto[] = [];
  catalogoUnidadesAcademicas: MaestroDto[] = [];
  catalogoFormasOcurrencia: MaestroDto[] = [];
  catalogoAmbitoOcurrencia: MaestroDto[] = [];
  catalogoLugaresOcurrencia: MaestroDto[] = [];
  catalogoActividadesMisionales: MaestroDto[] = [];

  listaPsicologica: MaestroDto[] = [];
  listaFisica: MaestroDto[] = [];
  listaSexual: MaestroDto[] = [];
  listaInstitucional: MaestroDto[] = [];
  listaPatrimonial: MaestroDto[] = [];
  listaInformatica: MaestroDto[] = [];
  listaPrejuicio: MaestroDto[] = [];

  constructor(
    private fb: FormBuilder,
    private readonly http: HttpClient,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private readonly authService: AuthService,
    private readonly solicitudService: SolicitudService,
  ) { }

  ngOnInit(): void {
    const citaId = Number(this.route.snapshot.queryParamMap.get('citaId'));
    const casoId = Number(this.route.snapshot.queryParamMap.get('casoId'));
    if (Number.isInteger(citaId) && citaId > 0 && Number.isInteger(casoId) && casoId > 0) {
      this.citaSeguimientoPendiente = { citaId, casoId };
    }

    if (this.soloLectura) {
      this.displayedColumnsTablaInicial = this.displayedColumnsTablaInicial.filter((columna) => columna !== 'acciones');
    }
    this.initForm();
    this.configurarValidacionActividadMisional();
    this.configurarUnidadAdministrativaMunicipios();
    this.cargarListasMaestras();
    this.cargarCasos();
    if (this.citaSeguimientoPendiente) {
      const { citaId, casoId } = this.citaSeguimientoPendiente;
      this.citaSeguimientoPendiente = null;
      this.registroVbgDatos.obtenerCasoPorId(casoId).subscribe({
        next: (caso) => this.iniciarAtencion({
          ...this.mapearCasoATabla(caso),
          citaAtencionId: citaId
        }),
        error: (error) => this.notificacion.error(
          'No fue posible abrir el expediente de la cita de seguimiento.',
          error
        )
      });
    }
    const nombreUsuario = this.authService.currentUser?.nombre || '';
    this.atencionForm.get('personaRegistra')?.setValue(nombreUsuario);
    this.atencionForm.get('personaAtiende')?.setValue(nombreUsuario);

    this.dataSource.filterPredicate = (data: any, filter: string): boolean => {
      const searchTerms = JSON.parse(filter);
      return (data.id || '').toString().toLowerCase().includes(searchTerms.id)
        && (data.nombre || '').toLowerCase().includes(searchTerms.nombre)
        && `${data.tipoDocumento || ''} ${data.documento || ''}`.toLowerCase().includes(searchTerms.documento)
        && (data.fechaReparto || '').toLowerCase().includes(searchTerms.fechaReparto)
        && (data.fechaUltimaAtencion || '').toLowerCase().includes(searchTerms.fechaUltimaAtencion)
        && (data.tipoAsignacion || '').toLowerCase().includes(searchTerms.tipoAsignacion)
        && (data.profesional || '').toLowerCase().includes(searchTerms.profesional)
        && (searchTerms.etapa === 'todos'
          || (searchTerms.etapa === 'seguimiento' && data.tieneCodigoCaso))
        && this.coincideEstado(data, searchTerms.estado);
    };



    /**
     * EST-03 / decisión provisional del pendiente 13: Acuerdos = `No` ya no
     * vacía rutas y remisiones sin avisar. Si hay registros cargados, se
     * confirma antes; si se cancela, el radio vuelve a `Sí`.
     */
    this.atencionForm.get('logroAcuerdo')?.valueChanges.subscribe(valor => {
      if (valor !== 'NO') {
        return;
      }
      const hayDatosCargados = this.remisionesRegistrados.length > 0
        || this.rutasInternasSel.length > 0
        || this.rutasExternasSel.length > 0;
      if (!hayDatosCargados) {
        this.consentimientoAcuerdos = null;
        return;
      }
      this.dialogoServicio.confirmar({
        titulo: '¿Vaciar rutas y remisiones?',
        mensaje: 'Ya hay rutas activadas o remisiones registradas. Al marcar que no se logró un acuerdo, se eliminarán de este caso.',
        textoConfirmar: 'Vaciar'
      }).subscribe(confirmado => {
        if (confirmado) {
          this.remisionesRegistrados = [];
          this.rutasInternasSel = [];
          this.rutasExternasSel = [];
          this.consentimientoAcuerdos = null;
          this.atencionForm.patchValue({ rutaInternaOtraCual: '', rutaExternaOtraCual: '' });
        } else {
          this.atencionForm.get('logroAcuerdo')?.setValue('SI', { emitEvent: false });
        }
      });
    });

    this.atencionForm.get('vinculo')?.valueChanges.subscribe(valor => {
      const controlOtro = this.atencionForm.get('otroVinculo');
      if (controlOtro) {
        const idVinculo = this.resolverIdMaestro(valor, this.catalogoVinculosUdea);
        if (idVinculo === VinculoUdeAEnum.OTRO_TIPO_DE_VINCULO) {
          controlOtro.setValidators([Validators.required]);
        } else {
          controlOtro.clearValidators();
          controlOtro.setValue('');
        }
        controlOtro.updateValueAndValidity({ emitEvent: false });
      }

      // Habilitar/Deshabilitar programa según vínculo
      this.evaluarYcargarProgramas();
    });

    this.atencionForm.get('unidadAcademica')?.valueChanges.subscribe(() => {
      this.evaluarYcargarProgramas();
    });
  }

  esVinculoHabilitadoParaPrograma(): boolean {
    const vinculoVal = this.atencionForm.get('vinculo')?.value;
    if (!vinculoVal) return false;
    const idVinculo = this.resolverIdMaestro(vinculoVal, this.catalogoVinculosUdea);
    return idVinculo === VinculoUdeAEnum.ESTUDIANTE_PREGRADO || idVinculo === VinculoUdeAEnum.ESTUDIANTE_POSGRADO ||
      idVinculo === VinculoUdeAEnum.EGRESADO_PREGRADO || idVinculo === VinculoUdeAEnum.EGRESADO_POSGRADO;
  }


  evaluarYcargarProgramas(): void {
    const controlPrograma = this.atencionForm.get('programa');
    if (!this.esVinculoHabilitadoParaPrograma()) {
      controlPrograma?.setValue('');
      controlPrograma?.disable({ emitEvent: false });
      this.listaProgramas = [];
      return;
    }

    const unidadAcademicaVal = this.atencionForm.get('unidadAcademica')?.value;
    if (!unidadAcademicaVal) {
      controlPrograma?.setValue('');
      controlPrograma?.disable({ emitEvent: false });
      this.listaProgramas = [];
      return;
    }

    const idUnidad = this.resolverIdMaestro(unidadAcademicaVal, this.catalogoUnidadesAcademicas);
    if (!idUnidad || Number.isNaN(idUnidad)) {
      controlPrograma?.setValue('');
      controlPrograma?.disable({ emitEvent: false });
      this.listaProgramas = [];
      return;
    }

    const vinculoVal = this.atencionForm.get('vinculo')?.value;
    const idVinculo = this.resolverIdMaestro(vinculoVal, this.catalogoVinculosUdea);
    const pregrado = idVinculo === VinculoUdeAEnum.ESTUDIANTE_PREGRADO ||
      idVinculo === VinculoUdeAEnum.EGRESADO_PREGRADO;

    this.http.get<MaestroDto[]>(`${this.maestrosUrl}/programas?unidadAcademicaId=${idUnidad}&pregrado=${pregrado}`).subscribe({
      next: (data) => {
        this.catalogoProgramas = data;
        this.listaProgramas = this.mapNombres(data);
        controlPrograma?.enable({ emitEvent: false });
      },
      error: (err) => {
        this.notificacion.error('No fue posible cargar los programas académicos. Intente seleccionar de nuevo la unidad.', err);
        this.listaProgramas = [];
        controlPrograma?.disable({ emitEvent: false });
      }
    });
  }



  private configurarValidacionActividadMisional(): void {
    const controlViolenciaMisional = this.atencionForm.get('violenciaMisional');
    const controlActividadMisional = this.atencionForm.get('actividadMisional');

    if (!controlViolenciaMisional || !controlActividadMisional) {
      return;
    }

    const aplicarRegla = (valor: unknown) => {
      if (valor === 'SI') {
        controlActividadMisional.setValidators([Validators.required]);
      } else {
        controlActividadMisional.clearValidators();
        controlActividadMisional.setValue('');
      }
      controlActividadMisional.updateValueAndValidity({ emitEvent: false });
    };

    aplicarRegla(controlViolenciaMisional.value);
    controlViolenciaMisional.valueChanges.subscribe(aplicarRegla);
  }

  /** VBG-07-02, pendiente 4: "¿Cuál?" opcional al marcar "Otras" en rutas internas. */
  esRutaInternaOtraSeleccionada(): boolean {
    const otras = this.catalogoRutasInternas.find((c) => c.codigo === 'otras-rutas-internas');
    return otras ? this.rutasInternasSel.includes(otras.id) : false;
  }

  /** VBG-07-03, pendiente 4: "¿Cuál?" opcional al marcar "Otras" en rutas externas. */
  esRutaExternaOtraSeleccionada(): boolean {
    const otras = this.catalogoRutasExternas.find((c) => c.codigo === 'otras-rutas-externas');
    return otras ? this.rutasExternasSel.includes(otras.id) : false;
  }

  private cargarListasMaestras(): void {
    forkJoin({
      sexos: this.obtenerMaestro('sexos'),
      etnias: this.obtenerMaestro('etnias'),
      programas: this.obtenerMaestro('programas'),
      identidadesSexuales: this.obtenerMaestro('identidades-genero'),
      orientacionesSexuales: this.obtenerMaestro('orientaciones-sexuales'),
      vinculosUdea: this.obtenerMaestro('vinculos-udea'),
      vinculosAgresorVictima: this.obtenerMaestro('vinculos-agresor-victima'),
      unidadesAdministrativas: this.obtenerMaestro('unidades-administrativas'),
      tiposViolencia: this.obtenerMaestro('tipos-violencia'),
      tiposSolicitud: this.obtenerMaestro('tipos-solicitud'),
      departamentos: this.obtenerMaestro('departamentos'),
      regimenes: this.obtenerMaestro('regimenes'),
      eps: this.obtenerMaestro('eps'),
      tiposServicio: this.obtenerMaestro('tipos-servicio'),
      tiposIdentificacion: this.obtenerMaestro('tipos-identificacion'),
      campus: this.obtenerMaestro('campus'),
      unidadesAcademicas: this.obtenerMaestro('unidades-academicas'),
      formasOcurrencia: this.obtenerMaestro('formas-ocurrencia'),
      lugaresOcurrencia: this.obtenerMaestro('lugares-ocurrencia'),
      actividadesMisionales: this.obtenerMaestro('actividades-misionales'),
      estadosCaso: this.obtenerMaestro('estados-caso'),
      rutasInternas: this.obtenerMaestro('rutas-internas'),
      rutasExternas: this.obtenerMaestro('rutas-externas'),
      modalidadesPsicologicas: this.obtenerMaestro('modalidades-violencia/tipo/1'),
      modalidadesFisicas: this.obtenerMaestro('modalidades-violencia/tipo/2'),
      modalidadesSexuales: this.obtenerMaestro('modalidades-violencia/tipo/3'),
      modalidadesInstitucionales: this.obtenerMaestro('modalidades-violencia/tipo/4'),
      modalidadesPatrimoniales: this.obtenerMaestro('modalidades-violencia/tipo/5'),
      modalidadesInformaticas: this.obtenerMaestro('modalidades-violencia/tipo/6'),
      modalidadesPrejuicio: this.obtenerMaestro('modalidades-violencia/tipo/7'),
      tiemposOcurridoUnidad: this.obtenerMaestro('tiempos-ocurrido-unidad'),
      lugaresEntrevista: this.obtenerMaestro('lugares-entrevista')
    }).subscribe({
      next: (data) => {
        this.catalogoSexos = ordenarOpciones(data.sexos, x => x.nombre);
        this.catalogoEtnias = ordenarOpciones(data.etnias, x => x.nombre);
        this.catalogoProgramas = ordenarOpciones(data.programas, x => x.nombre);
        this.catalogoIdentidadesSexuales = ordenarOpciones(data.identidadesSexuales, x => x.nombre);
        this.catalogoOrientacionesSexuales = ordenarOpciones(data.orientacionesSexuales, x => x.nombre);
        this.catalogoVinculosUdea = ordenarOpciones(data.vinculosUdea, x => x.nombre);
        this.catalogoVinculosAgresorVictima = ordenarOpciones(data.vinculosAgresorVictima, x => x.nombre);
        this.catalogoUnidadesAdministrativas = ordenarOpciones(data.unidadesAdministrativas, x => x.nombre);
        this.catalogoRegimenes = ordenarOpciones(data.regimenes, x => x.nombre);
        this.catalogoEps = ordenarOpciones(data.eps, x => x.nombre);
        this.catalogoTiposServicio = ordenarOpciones(data.tiposServicio, x => x.nombre);
        this.catalogoCampus = ordenarOpciones(data.campus, x => x.nombre);
        this.catalogoUnidadesAcademicas = ordenarOpciones(data.unidadesAcademicas, x => x.nombre);
        this.catalogoFormasOcurrencia = ordenarOpciones(FORMA_OCURRENCIA.flatMap(opcion =>
          data.formasOcurrencia.filter(item => item.nombre === opcion.etiqueta)
        ), x => x.nombre);
        this.catalogoLugaresOcurrencia = ordenarOpciones(data.lugaresOcurrencia, x => x.nombre);
        this.catalogoActividadesMisionales = ordenarOpciones(data.actividadesMisionales, x => x.nombre);

        this.listaSexo = this.mapNombres(data.sexos);
        this.listaEtnias = this.mapNombres(data.etnias);
        this.listaProgramas = this.mapNombres(data.programas);
        this.listaIdentidadSexual = this.mapNombres(data.identidadesSexuales);
        this.listaOrientacionSexual = this.mapNombres(data.orientacionesSexuales);
        this.listaVinculos = this.mapNombres(data.vinculosUdea);
        this.listaVinculosAgresorVictima = this.mapNombres(data.vinculosAgresorVictima);
        this.listaUnidadesAdministrativas = this.mapNombres(data.unidadesAdministrativas);
        this.listaTipoViolencia = this.mapNombres(data.tiposViolencia);
        this.listaSubTipoViolencia = this.mapNombres(data.modalidadesPsicologicas);
        this.tiposSolicitud = this.mapNombres(data.tiposSolicitud);
        this.listaDepartamentos = ordenarOpciones(data.departamentos, x => x.nombre);
        this.listaDepartamentosFiltrados = this.listaDepartamentos;
        this.listaRegimenSalud = this.mapNombres(data.regimenes);
        this.listaEPSRegimen = this.mapNombres(data.eps);
        this.tiposServicio = this.mapNombres(data.tiposServicio.filter(s => servicioDisponibleEnEquipoAtencion(s.nombre)));
        this.tiposDoc = this.mapNombres(data.tiposIdentificacion);
        this.campusM = this.mapNombres(data.campus);
        this.unidadesAcademicasM = this.mapNombres(data.unidadesAcademicas);
        this.queForma = this.mapNombres(this.catalogoFormasOcurrencia);
        this.ambitoOcurrencia = ordenarOpciones(
          AMBITO_OCURRENCIA.filter(opcion => opcion.codigo !== 'pareja-expareja').map(opcion => opcion.etiqueta),
          nombre => nombre
        );
        this.lugarHechos = this.mapNombres(data.lugaresOcurrencia);
        this.actividadesMisionales = this.mapNombres(data.actividadesMisionales);
        this.catalogoEstadosCaso = ordenarOpciones(data.estadosCaso, x => x.nombre);
        this.estadosCaso = this.mapNombres(data.estadosCaso);
        this.catalogoRutasInternas = ordenarOpciones(data.rutasInternas, x => x.nombre);
        this.catalogoRutasExternas = ordenarOpciones(data.rutasExternas, x => x.nombre);
        this.listaPsicologica = ordenarOpciones(data.modalidadesPsicologicas, x => x.nombre);
        this.listaFisica = ordenarOpciones(data.modalidadesFisicas, x => x.nombre);
        this.listaSexual = ordenarOpciones(data.modalidadesSexuales, x => x.nombre);
        this.listaInstitucional = ordenarOpciones(data.modalidadesInstitucionales, x => x.nombre);
        this.listaPatrimonial = ordenarOpciones(data.modalidadesPatrimoniales, x => x.nombre);
        this.listaInformatica = ordenarOpciones(data.modalidadesInformaticas, x => x.nombre);
        this.listaPrejuicio = ordenarOpciones(data.modalidadesPrejuicio, x => x.nombre);
        this.catalogoTiemposOcurridoUnidad = ordenarOpciones(data.tiemposOcurridoUnidad, x => x.nombre);
        this.listaTiemposOcurridoUnidad = ordenarOpciones(data.tiemposOcurridoUnidad, item => item.nombre)
          .map(item => item.nombre);
        this.lugaresEntrevista = ordenarOpciones(data.lugaresEntrevista.filter(
          lugar => !lugar.nombre.toLowerCase().includes('sede posgrados')
        ), x => x.nombre);
      },
      error: (error) => {
        this.notificacion.error('No fue posible cargar las listas del formulario. Recargue la página o intente más tarde.', error);
      }
    });
  }

  private configurarUnidadAdministrativaMunicipios(): void {
    this.atencionForm.get('departamentoNacimiento')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.listaDepartamentosFiltrados = this.listaDepartamentos.filter(d => d.nombre.toLowerCase().includes(filterValue));
      } else if (value) {
        this.atencionForm.patchValue({ ciudadNacimiento: '' });
        this.municipiosNacimiento = [];
        this.municipiosNacimientoFiltrados = [];
        this.cargarMunicipiosPorDepartamento(Number(value), 'nacimiento');
      }
    });

    this.atencionForm.get('ciudadNacimiento')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.municipiosNacimientoFiltrados = this.municipiosNacimiento.filter(m => m.nombre.toLowerCase().includes(filterValue));
      }
    });

    this.atencionForm.get('departamentoResidencia')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.listaDepartamentosFiltrados = this.listaDepartamentos.filter(d => d.nombre.toLowerCase().includes(filterValue));
      } else if (value) {
        this.atencionForm.patchValue({ ciudadResidencia: '' });
        this.municipiosResidencia = [];
        this.municipiosResidenciaFiltrados = [];
        this.cargarMunicipiosPorDepartamento(Number(value), 'residencia');
      }
    });

    this.atencionForm.get('ciudadResidencia')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.municipiosResidenciaFiltrados = this.municipiosResidencia.filter(m => m.nombre.toLowerCase().includes(filterValue));
      }
    });

    this.atencionForm.get('departamentoHechos')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.listaDepartamentosFiltrados = this.listaDepartamentos.filter(d => d.nombre.toLowerCase().includes(filterValue));
      } else if (value) {
        this.atencionForm.patchValue({ ciudadHechos: '' });
        this.municipiosHechos = [];
        this.municipiosHechosFiltrados = [];
        this.cargarMunicipiosPorDepartamento(Number(value), 'hechos');
      }
    });

    this.atencionForm.get('ciudadHechos')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.municipiosHechosFiltrados = this.municipiosHechos.filter(m => m.nombre.toLowerCase().includes(filterValue));
      }
    });
  }

  private cargarMunicipiosPorDepartamento(departamentoId: number, destino: 'entrevista' | 'nacimiento' | 'residencia' | 'hechos'): void {
    this.http.get<MaestroDto[]>(`${this.maestrosUrl}/departamentos/${departamentoId}/ciudades`).subscribe({
      next: (lista) => {
        lista = ordenarOpciones(lista, x => x.nombre);
        if (destino === 'entrevista') {
          this.municipiosEntrevista = lista;
          return;
        }

        if (destino === 'nacimiento') {
          this.municipiosNacimiento = lista;
          this.municipiosNacimientoFiltrados = lista;
          return;
        }

        if (destino === 'residencia') {
          this.municipiosResidencia = lista;
          this.municipiosResidenciaFiltrados = lista;
          return;
        }

        this.municipiosHechos = lista;
        this.municipiosHechosFiltrados = lista;
      },
      error: () => {
        if (destino === 'entrevista') {
          this.municipiosEntrevista = [];
          return;
        }

        if (destino === 'nacimiento') {
          this.municipiosNacimiento = [];
          this.municipiosNacimientoFiltrados = [];
          return;
        }

        if (destino === 'residencia') {
          this.municipiosResidencia = [];
          this.municipiosResidenciaFiltrados = [];
          return;
        }

        this.municipiosHechos = [];
        this.municipiosHechosFiltrados = [];
      }
    });
  }

  displayDepartamento(id: number): string {
    if (!id) return '';
    const dep = this.listaDepartamentos.find(d => d.id === id);
    return dep ? dep.nombre : '';
  }

  displayMunicipioNacimiento(id: number): string {
    if (!id) return '';
    const mun = this.municipiosNacimiento.find(m => m.id === id);
    return mun ? mun.nombre : '';
  }

  displayMunicipioResidencia(id: number): string {
    if (!id) return '';
    const mun = this.municipiosResidencia.find(m => m.id === id);
    return mun ? mun.nombre : '';
  }

  displayMunicipioHechos(id: number): string {
    if (!id) return '';
    const mun = this.municipiosHechos.find(m => m.id === id);
    return mun ? mun.nombre : '';
  }

  /**
   * Catálogos del módulo. En modo de demostración no llama al backend (ver
   * `MaestrosVbgService`); el formulario es el mismo en ambos modos.
   */
  private obtenerMaestro(endpoint: string) {
    return this.maestrosVbg.obtenerCatalogo(endpoint);
  }

  private mapNombres(lista: MaestroDto[]): string[] {
    return ordenarOpciones(lista.map(item => item.nombre), nombre => nombre);
  }

  private resolverIdMaestro(valor: unknown, catalogo: MaestroDto[]): number {
    if (typeof valor === 'number' && Number.isFinite(valor)) {
      return valor;
    }

    const texto = String(valor ?? '').trim();
    if (!texto) {
      return Number.NaN;
    }

    const numero = Number(texto);
    if (Number.isFinite(numero)) {
      return numero;
    }

    const textoNormalizado = texto.toLowerCase();
    const maestro = catalogo.find((item) => {
      const nombre = item.nombre?.trim().toLowerCase();
      const codigo = item.codigo?.trim().toLowerCase();
      return nombre === textoNormalizado || codigo === textoNormalizado;
    });

    return maestro?.id ?? Number.NaN;
  }

  ngAfterViewInit() {
    if (this.sort) {
      this.dataSource.sort = this.sort;
    }

  }

  applyFilter(column: string, event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.filterValues[column] = filterValue.trim().toLowerCase();
    this.dataSource.filter = JSON.stringify(this.filterValues);
  }

  cambiarFiltroEtapa(etapa: 'todos' | 'seguimiento'): void {
    this.filterValues.etapa = etapa;
    this.aplicarFiltrosTabla();
  }

  cambiarFiltroEstado(estado: 'todos' | 'sin-asignar' | 'activo' | 'cerrado'): void {
    this.filterValues.estado = estado;
    this.aplicarFiltrosTabla();
  }

  esCasoConCodigo(caso: { codigo?: string | null }): boolean {
    return Boolean(caso.codigo?.trim());
  }

  private aplicarFiltrosTabla(): void {
    this.dataSource.filter = JSON.stringify(this.filterValues);
  }

  private coincideEstado(caso: any, estado: string): boolean {
    const cerrado = String(caso.estadoCaso || '').trim().toLowerCase() === 'cerrado';
    const sinAsignar = !caso.profesional || caso.profesional === 'Sin asignar';

    if (estado === 'sin-asignar') {
      return sinAsignar;
    }
    if (estado === 'cerrado') {
      return cerrado;
    }
    if (estado === 'activo') {
      return !sinAsignar && !cerrado;
    }
    return true;
  }

  onPageChangeCasos(event: PageEvent): void {
    this.pageIndexCasos = event.pageIndex;
    this.pageSizeCasos = event.pageSize;
    this.cargarCasos(this.pageIndexCasos, this.pageSizeCasos);
  }

  onCheckboxChange(event: any, valor: number, arrayName: string) {
    const lista = this[arrayName as keyof RegistroAtencionComponent] as number[];
    if (event.checked) {
      lista.push(valor);
    } else {
      const index = lista.indexOf(valor);
      if (index >= 0) lista.splice(index, 1);
    }

    const controlMap: Record<string, string> = {
      'psicologicaSel': 'detalleViolenciaPsicologica',
      'fisicaSel': 'detalleViolenciaFisica',
      'sexualSel': 'detalleViolenciaSexual',
      'institucionalSel': 'detalleViolenciaInstitucional',
      'economicaSel': 'detalleViolenciaEconomica',
      'informaticaSel': 'detalleViolenciaInformatica',
      'prejuicioSel': 'detalleViolenciaPrejuicio'
    };

    if (controlMap[arrayName]) {
      this.atencionForm.get(controlMap[arrayName])?.setValue(lista.join(', '));
    }
  }

  regresar(): void {
    this.modoAtencion = false;
    this.casoSeleccionado = null;
  }

  private cargarCasos(page = 0, size: number = this.pageSizeCasos): void {
    this.registroVbgDatos.listarCasosPaginados(page, size).subscribe({
      next: (respuesta) => {
        const filas = respuesta.content.map((caso) => this.mapearCasoATabla(caso));
        this.casoPorAtender = filas;
        this.dataSource.data = filas;
        this.totalElementosCasos = respuesta.totalElements;
        this.pageIndexCasos = respuesta.number;
        this.pageSizeCasos = respuesta.size;
      },
      error: (error) => {
        this.notificacion.error('No fue posible cargar los casos. Recargue la página o intente más tarde.', error);
        this.casoPorAtender = [];
        this.dataSource.data = [];
        this.totalElementosCasos = 0;
      }
    });
  }

  private mapearCasoATabla(caso: CasoDto): any {
    let fechaCasoFormateada = '';
    if (caso.fechaCaso) {
      const stringFecha = caso.fechaCaso.substring(0, 10);
      const partes = stringFecha.split('-');
      if (partes.length === 3) {
        fechaCasoFormateada = `${partes[2]}/${partes[1]}/${partes[0]}`;
      } else {
        fechaCasoFormateada = stringFecha;
      }
    }

    return {
      id: caso.codigo?.trim() || '',
      codigo: caso.codigo?.trim() || '',
      tieneCodigoCaso: this.esCasoConCodigo(caso),
      solicitudId: caso.solicitudId,
      citaId: caso.citaId,
      casoId: caso.id,
      nombre: caso.nombreSolicitante || '',
      documento: caso.documento || '',
      tipoDocumento: caso.tipoDocumento || '',
      tipoSolicitud: caso.tipoSolicitud || '',
      fecha: fechaCasoFormateada,
      fechaReparto: this.formatearFechaTabla(caso.fechaReparto),
      fechaUltimaAtencion: this.formatearFechaTabla(caso.fechaUltimaAtencion),
      estadoAtencion: this.nombreEstadoAtencion(caso.estadoCaso, this.esCasoConCodigo(caso)),
      tipoAsignacion: caso.tipoAsignacion || '',
      cantidadAtenciones: caso.cantidadAtenciones ?? 0,
      estadoCaso: caso.estadoCaso || '',
      unidadAdministrativa: caso.unidadAdministrativa || '',
      profesional: caso.profesional || 'Sin asignar',
      unidadAcademica: caso.unidadAcademica || '',
      campus: caso.campus || '',
      genero: caso.identidadGenero || '',
      element: null, // edad placeholder, matching mapping
      edad: null,
      celular: caso.celular || '',
      cargo: caso.estadoCaso || '',
      telefono: caso.telefonoAlterno || '',
      correoInst: caso.correoInstitucional || '',
      correoPers: caso.correoPersonal || '',
      primerNombre: caso.primerNombre || '',
      segundoNombre: caso.segundoNombre || '',
      primerApellido: caso.primerApellido || '',
      segundoApellido: caso.segundoApellido || '',
      fechaNacimiento: caso.fechaNacimiento || '',
      sexo: caso.sexo || '',
      etnia: caso.etnia || '',
      orientacionSexual: caso.orientacionSexual || '',
      eps: caso.eps || '',
      regimenSalud: caso.regimenSalud || '',
      departamentoNacimiento: caso.departamentoNacimiento || '',
      ciudadNacimiento: caso.ciudadNacimiento || '',
      departamentoResidencia: caso.departamentoResidencia || '',
      ciudadResidencia: caso.ciudadResidencia || '',
      direccionResidencia: caso.direccionResidencia || '',
      formaOcurrencia: caso.formaOcurrencia || '',
      ambitoOcurrencia: caso.ambitoOcurrencia || '',
      ambitoOcurrenciaOtro: caso.ambitoOcurrenciaOtro || '',
      // VBG-09-01, solo lectura (VBG-09-02): se conserva para mostrarlo en
      // «Estado del Caso»; no viene de ningún control del formulario.
      grupoAtencion: caso.grupoAtencion ?? null,
      grupoAtencionManual: caso.grupoAtencionManual ?? false
    };
  }

  private formatearFechaTabla(fecha?: string | null): string {
    if (!fecha) {
      return '';
    }

    const fechaCorta = fecha.substring(0, 10);
    const partes = fechaCorta.split('-');
    return partes.length === 3 && partes[0].length === 4
      ? `${partes[2]}/${partes[1]}/${partes[0]}`
      : fechaCorta;
  }

  private nombreEstadoAtencion(estadoCaso?: string | null, tieneCodigoCaso = false): string {
    if (!tieneCodigoCaso) {
      return 'Primera atención pendiente';
    }

    const estado = (estadoCaso || '').trim().toLocaleLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' ');
    switch (estado) {
      case 'abierto activo':
        return 'Abierta activa';
      case 'abierto en transicion':
        return 'Abierta en transición';
      case 'cerrado':
        return 'Cerrada';
      default:
        return estadoCaso || 'Estado no disponible';
    }
  }

  private obtenerPersonaAtiende(caso: any): string {
    const grupoProfesional = typeof caso?.grupoProfesional === 'string' ? caso.grupoProfesional.trim() : '';
    const profesionalAsignado = typeof caso?.profesional === 'string' ? caso.profesional.trim() : '';

    if (grupoProfesional) {
      return grupoProfesional;
    }

    if (profesionalAsignado) {
      return profesionalAsignado;
    }

    return 'Sin asignar';
  }

  iniciarAtencion(caso: any): void {
    if (this.soloLectura) {
      return;
    }
    this.casoSeleccionado = caso;
    this.consentimientoAcuerdos = null;
    this.compromisosPersona = [];
    this.compromisosProfesional = [];
    this.compromisosCargadosPara = null;
    this.estadoCompromisos = 'pendiente';
    this.detalleAtencionCargado = false;
    this.estadoDetalle = 'pendiente';
    this.apreciacionesJuridicas = [];
    this.apreciacionesPsicologicas = [];
    this.hechosRegistrados = [];
    this.medidasRegistradas = [];
    this.seguimientosRegistrados = [];
    this.remisionesRegistrados = [];
    this.rutasInternasSel = [];
    this.rutasExternasSel = [];
    this.modoAtencion = true;
    this.activeTabIndex = 0;
    this.discapacidadesRegistradas = [];
    this.correoRegistrados = [];
    this.telefonosRegistrados = [];
    this.agresoresRegistrados = [];
    this.agresoresCargados = false;
    this.atencionId = null;
    this.estadoCargaAtencion = 'listo';
    this.casoId = caso.casoId || null;
    this.citaAtencionId = caso.citaAtencionId ?? caso.citaId ?? null;
    this.fechaCitaSeguimiento = 'Sin cita seleccionada';
    const nombreUsuario = this.authService.currentUser?.nombre || '';
    this.atencionForm.reset({
      logroAcuerdo: 'NO', tiempoOcurridoUnidad: 'meses',
      personaRegistra: nombreUsuario, personaAtiende: nombreUsuario,
      quienRemite: 'Unidad de Bienestar Universitario',
      violenciaPsicologica: 'NO', violenciaFisica: 'NO', violenciaSexual: 'NO',
      violenciaInstitucional: 'NO', violenciaEconomica: 'NO', violenciaInformatica: 'NO',
      violenciaPrejuicio: 'NO'
    }, { emitEvent: false });
    if (this.casoId) this.cargarAgresores();

    let fechaNacimientoFormateada = '';
    if (caso.fechaNacimiento) {
      const partes = caso.fechaNacimiento.split('-');
      if (partes.length === 3) {
        fechaNacimientoFormateada = `${partes[2]}/${partes[1]}/${partes[0]}`;
      } else {
        fechaNacimientoFormateada = caso.fechaNacimiento;
      }
    }

    this.atencionForm.patchValue({
      tipoSolicitud: caso.tipoSolicitud || 'Indirecta',
      tipoServicio: '',
      documento: caso.documento || '',
      tipoViolencia: caso.tipoViolencia || '',
      tipoDocumento: caso.tipoDocumento || '',
      primerNombre: caso.primerNombre || '',
      segundoNombre: caso.segundoNombre || '',
      primerApellido: caso.primerApellido || '',
      segundoApellido: caso.segundoApellido || '',
      fechaNacimiento: fechaNacimientoFormateada,
      sexo: caso.sexo || '',
      etnia: caso.etnia || '',
      orientacionSexual: caso.orientacionSexual || '',
      eps: caso.eps || '',
      regimenSalud: caso.regimenSalud || '',
      departamentoNacimiento: caso.departamentoNacimiento || '',
      ciudadNacimiento: caso.ciudadNacimiento || '',
      departamentoResidencia: caso.departamentoResidencia || '',
      ciudadResidencia: caso.ciudadResidencia || '',
      direccionResidencia: caso.direccionResidencia || '',
      identidadSexual: caso.genero || '',
      unidadAdministrativa: caso.unidadAdministrativa || '',
      unidadAcademica: caso.unidadAcademica || '',
      campus: caso.campus || '',
      queForma: caso.queForma || caso.formaOcurrencia || '',
      ambitoOcurrencia: caso.ambitoOcurrencia || '',
      ambitoOcurrenciaOtro: caso.ambitoOcurrenciaOtro || '',
    });
    this.atencionForm.get('tipoServicio')?.markAsPristine();

    if (caso?.solicitudId) {
      this.registroVbgDatos.obtenerPorId(caso.solicitudId).subscribe({
        next: (solicitud) => {
          if (this.casoSeleccionado !== caso || !this.modoAtencion) return;
          if (!this.atencionId && !this.atencionForm.get('tipoServicio')?.dirty && solicitud.tipoServicio
              && servicioDisponibleEnEquipoAtencion(solicitud.tipoServicio)) {
            this.atencionForm.patchValue({ tipoServicio: solicitud.tipoServicio });
          }
          this.correoRegistrados = (solicitud.correos ?? []).map(c => ({
            tipoId: c.tipoId,
            tipo: c.tipo || '',
            correo: c.correo
          }));
          this.telefonosRegistrados = (solicitud.telefonos ?? []).map(t => ({
            tipoId: t.tipoId,
            tipo: t.tipo || '',
            telefono: t.telefono
          }));
        },
        error: (error) => {
          this.notificacion.error('No fue posible cargar el detalle de la solicitud. Intente abrir la cita de nuevo.', error);
        }
      });
    }
    if (caso.citaAtencionId && !this.registroVbgDatos.usandoDatosDemostracion()) {
      this.cargarAtencionExistente();
    }
    if (caso.citaAtencionId && this.casoId) {
      this.fechaCitaSeguimiento = 'Cargando fecha de la cita...';
      this.registroVbgDatos.listarHistorialAtenciones(this.casoId).subscribe({
        next: (citas) => {
          if (this.casoSeleccionado !== caso || !this.modoAtencion) return;
          const cita = citas.find(item => item.id === caso.citaAtencionId);
          this.fechaCitaSeguimiento = cita ? formatFechaHoraCita(cita.fechaCita) : 'Cita no encontrada';
          if (!cita) this.notificacion.error('No fue posible encontrar la cita seleccionada.');
        },
        error: (error) => {
          if (this.casoSeleccionado !== caso || !this.modoAtencion) return;
          this.fechaCitaSeguimiento = 'No fue posible cargar la cita';
          this.notificacion.error('No fue posible cargar la fecha de la cita.', error);
        }
      });
    }
  }

  get tiposApreciacion() {
    return tiposApreciacionPorServicio(this.atencionForm?.get('tipoServicio')?.value);
  }

  cargarAtencionExistente(): void {
    const caso = this.casoSeleccionado;
    const citaId = this.citaAtencionId;
    if (!citaId || !this.casoId) return;
    this.estadoCargaAtencion = 'cargando';
    this.registroVbgDatos.obtenerAtencionPorCita(citaId).subscribe({
      next: (atencion) => {
        if (this.casoSeleccionado !== caso || !this.modoAtencion) return;
        if (atencion.casoId !== this.casoId || !atencion.id
            || atencion.tipoServicio === undefined || atencion.lugarEntrevistaId === undefined) {
          this.estadoCargaAtencion = 'error';
          this.notificacion.error('La atención recuperada no corresponde al caso seleccionado.');
          return;
        }
        this.atencionId = atencion.id;
        if (!this.atencionForm.get('tipoServicio')?.dirty) {
          this.atencionForm.patchValue({ tipoServicio: atencion.tipoServicio ?? '' }, { emitEvent: false });
        }
        if (!this.atencionForm.get('lugarEntrevista')?.dirty) {
          this.atencionForm.patchValue({ lugarEntrevista: atencion.lugarEntrevistaId }, { emitEvent: false });
        }
        this.estadoCargaAtencion = 'listo';
        this.cargarDetalleAtencion(atencion.id);
        this.cargarCompromisos(atencion.id);
      },
      error: (error: unknown) => {
        if (this.casoSeleccionado !== caso || !this.modoAtencion) return;
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.estadoCargaAtencion = 'listo';
        } else {
          this.estadoCargaAtencion = 'error';
          this.notificacion.error('No fue posible consultar la atención de la cita. Reintente antes de guardar.', error);
        }
      }
    });
  }

  cargarAgresores(): void {
    const caso = this.casoSeleccionado;
    if (this.casoId) {
      this.agresoresCargados = false;
      this.registroVbgDatos.obtenerCasoPorId(this.casoId).subscribe({
        next: (detalle) => {
          if (this.casoSeleccionado !== caso || !this.modoAtencion) return;
          if (!Array.isArray(detalle.agresores) && !this.registroVbgDatos.usandoDatosDemostracion()) {
            this.notificacion.error('No fue posible recuperar los presuntos agresores del caso.');
            return;
          }
          this.agresoresRegistrados = detalle.agresores ?? [];
          this.agresoresCargados = true;
        },
        error: (error) => this.notificacion.error('No fue posible recuperar los presuntos agresores del caso.', error)
      });
    }
  }

  visualizarSolicitud(caso: any): void {
    this.abrirSolicitud(caso, 'visualizar');
  }

  verHistorialCaso(caso: any): void {
    const casoId = Number(caso?.casoId);
    if (!Number.isInteger(casoId) || casoId <= 0) {
      this.notificacion.error('No se pudo identificar el caso para consultar su historial.');
      return;
    }

    this.registroVbgDatos.listarHistorialAtenciones(casoId).subscribe({
      next: (atenciones) => this.dialog.open(ModalHistorialCasoComponent, {
        width: '700px',
        maxHeight: '85vh',
        data: {
          codigo: caso.codigo,
          nombre: caso.nombre,
          atenciones
        }
      }),
      error: (error) => this.notificacion.error('No fue posible cargar el historial de atenciones del caso.', error)
    });
  }

  programarSeguimiento(caso: any): void {
    const casoId = Number(caso?.casoId);
    if (this.soloLectura || !Number.isInteger(casoId) || casoId <= 0) {
      return;
    }

    this.agendamientoSeguimiento.programar(casoId, caso.codigo, caso.nombre);
  }

  editarSolicitud(caso: any): void {
    this.abrirSolicitud(caso, 'editar');
  }

  private abrirSolicitud(caso: any, modo: 'editar' | 'visualizar'): void {
    const abrirDialogo = (info: any) => {
      const dialogRef = this.dialog.open(ModalDetalleSolicitudComponent, {
        width: '1000px',
        maxHeight: '95vh',
        data: { info, modo },
        panelClass: 'custom-modal-container',
        autoFocus: false
      });

      dialogRef.afterClosed().subscribe((resultado) => {
        if (resultado && modo === 'editar') {
          this.cargarCasos(this.pageIndexCasos, this.pageSizeCasos);
        }
      });
    };

    if (!caso.solicitudId) {
      abrirDialogo(caso);
      return;
    }

    this.registroVbgDatos.obtenerPorId(caso.solicitudId).subscribe({
      next: (solicitud) => abrirDialogo({ ...solicitud, solicitudId: caso.solicitudId }),
      error: (error) => this.notificacion.error('No fue posible cargar el detalle de la solicitud.', error)
    });
  }

  repartirCaso(caso: any): void {
    if (!caso.solicitudId) {
      this.notificacion.error('No fue posible identificar la solicitud que se desea repartir.');
      return;
    }

    const dialogRef = this.dialog.open(RepartoModalComponent, {
      width: '550px',
      data: caso,
      autoFocus: false
    });

    dialogRef.afterClosed().subscribe((resultado) => {
      if (resultado) {
        this.cargarCasos(this.pageIndexCasos, this.pageSizeCasos);
      }
    });
  }

  private resolverNombreMaestroPorId(id: unknown, catalogo: MaestroDto[]): string {
    const idNumerico = Number(id);
    if (!Number.isFinite(idNumerico)) {
      return '';
    }

    const maestro = catalogo.find((item) => item.id === idNumerico);
    return maestro?.nombre ?? '';
  }

  mostrarQuienRemite(): boolean {
    return this.atencionForm.getRawValue().tipoSolicitud === 'Indirecta';
  }

  esAmbitoOtro(): boolean {
    const otro = this.catalogoAmbitoOcurrencia.find((c) => c.codigo === 'otro-ambito');
    const valor = this.atencionForm.get('ambitoOcurrencia')?.value;
    return otro ? valor === otro.nombre : (valor === 'Otro');
  }

  esOtroVinculo(): boolean {
    const valor = this.atencionForm.get('vinculo')?.value;
    return this.resolverIdMaestro(valor, this.catalogoVinculosUdea) === VinculoUdeAEnum.OTRO_TIPO_DE_VINCULO;
  }

  abrirModalDireccion(): void {
    const dialogRef = this.dialog.open(ModalDireccionComponent, { width: '600px' });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Mismo texto de siempre, con el barrio dentro: lo arma la función compartida.
        const direccionFinal = construirDireccion(result);
        this.atencionForm.patchValue({
          direccionResidencia: direccionFinal
        });
      }
    });
  }

  abrirModalDiscapacidad(): void {
    const dialogRef = this.dialog.open(ModalDiscapacidadComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.discapacidadesRegistradas = [...this.discapacidadesRegistradas, result];
        this.snackBar.open('Discapacidad agregada', 'Cerrar', { duration: 2000 });
      }
    });
  }

  abrirModalCorreo(): void {
    const dialogRef = this.dialog.open(ModalCorreoComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.correoRegistrados = [...this.correoRegistrados, result];
        this.snackBar.open('Correo agregado', 'Cerrar', { duration: 2000 });
      }
    });
  }

  abrirModalTelefono(): void {
    const dialogRef = this.dialog.open(ModalTelefonoComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.telefonosRegistrados = [...this.telefonosRegistrados, result];
        this.snackBar.open('Telefono agregado', 'Cerrar', { duration: 2000 });
      }
    });
  }

  abrirModalHechos(): void {
    const dialogRef = this.dialog.open(ModalHechosComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.hechosRegistrados = [...this.hechosRegistrados, result];
        this.snackBar.open('Hecho agregado', 'Cerrar', { duration: 2000 });
      }
    });
  }

  abrirModalMedida(): void {
    const dialogRef = this.dialog.open(ModalMedidasProteccionComponent, {
      width: '700px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.medidasRegistradas = [...this.medidasRegistradas, result];
        this.snackBar.open('Medida de protección académica/laboral agregada', 'Cerrar', { duration: 2000 });
      }
    });
  }

  /** Datos con los que se abre la remisión a Línea Alma (lo que la atención ya muestra). */
  readonly datosRemisionLineaAlma = (): DatosRemisionLineaAlma => {
    const valor = this.atencionForm.getRawValue();
    return {
      tipoDocumento: String(valor.tipoDocumento ?? ''),
      numeroDocumento: String(valor.documento ?? ''),
      primerNombre: String(valor.primerNombre ?? ''),
      segundoNombre: String(valor.segundoNombre ?? ''),
      primerApellido: String(valor.primerApellido ?? ''),
      segundoApellido: String(valor.segundoApellido ?? ''),
      telefono: String(this.telefonosRegistrados[0]?.telefono ?? ''),
      referencia: this.casoSeleccionado?.codigoCaso || (this.casoId ? `CAS-${this.casoId}` : null)
    };
  };

  abrirModalRemision(): void {
    const dialogRef = this.dialog.open(ModalRemisionComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.remisionesRegistrados = [...this.remisionesRegistrados, result];
        this.snackBar.open('Remisión agregada', 'Cerrar', { duration: 2000 });
      }
    });
  }

  abrirModalCompromisosPersona(): void {
    const dialogRef = this.dialog.open(ModalCompromisosPersonaComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.compromisosPersona = [...this.compromisosPersona, result];
        this.snackBar.open('Compromiso agregado', 'Cerrar', { duration: 2000 });
      }
    });
  }
  abrirModalCompromisosProfesional(): void {
    const dialogRef = this.dialog.open(ModalCompromisosProfesionalesComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.compromisosProfesional = [...this.compromisosProfesional, result];
        this.snackBar.open('Compromiso agregado', 'Cerrar', { duration: 2000 });
      }
    });
  }
  eliminarCompromisosProfesional(i: number) {
    this.compromisosProfesional.splice(i, 1);
    this.compromisosProfesional = [...this.compromisosProfesional];
  }
  eliminarDiscapacidad(i: number) {
    this.discapacidadesRegistradas.splice(i, 1);
    this.discapacidadesRegistradas = [...this.discapacidadesRegistradas];
  }
  eliminarCompromisosPersona(i: number) {
    this.compromisosPersona.splice(i, 1);
    this.compromisosPersona = [...this.compromisosPersona];
  }
  eliminarCorreo(i: number) {
    this.correoRegistrados.splice(i, 1);
    this.correoRegistrados = [...this.correoRegistrados];
  }
  eliminarTelefono(i: number) {
    this.telefonosRegistrados.splice(i, 1);
    this.telefonosRegistrados = [...this.telefonosRegistrados];
  }
  eliminarHechos(i: number) {
    this.hechosRegistrados.splice(i, 1);
    this.hechosRegistrados = [...this.hechosRegistrados];
  }
  eliminarRemision(i: number) {
    this.remisionesRegistrados.splice(i, 1);
    this.remisionesRegistrados = [...this.remisionesRegistrados];
  }
  eliminarMedida(i: number) {
    this.medidasRegistradas.splice(i, 1);
    this.medidasRegistradas = [...this.medidasRegistradas];
  }

  eliminarAcuerdo(index: number) {
    this.casoPorAtender.splice(index, 1);
    this.dataSource.data = [...this.casoPorAtender];
  }


  initForm(): void {
    this.atencionForm = this.fb.group({
      tipoSolicitud: [{ value: 'Indirecta', disabled: true }],
      departamentoNacimiento: [{ value: '', disabled: true }],
      ciudadNacimiento: [{ value: '', disabled: true }],
      departamentoResidencia: [{ value: '', disabled: true }],
      ciudadResidencia: [{ value: '', disabled: true }],
      personaRegistra: [{ value: '', disabled: true }],
      tipoServicio: [''],
      quienRemite: [{ value: 'Unidad de Bienestar Universitario', disabled: true }],
      lugarEntrevista: [''],
      queForma: [''],
      ambitoOcurrencia: [''],
      ambitoOcurrenciaOtro: [''],
      personaAtiende: [{ value: 'Sin asignar', disabled: true }],
      tipoDocumento: [{ value: '', disabled: true }],
      documento: [{ value: '', disabled: true }],
      fechaNacimiento: [{ value: '', disabled: true }],
      primerNombre: [{ value: '', disabled: true }],
      segundoNombre: [{ value: '', disabled: true }],
      primerApellido: [{ value: '', disabled: true }],
      segundoApellido: [{ value: '', disabled: true }],
      sexo: [{ value: '', disabled: true }],
      etnia: [{ value: '', disabled: true }],
      identidadSexual: [{ value: '', disabled: true }],
      orientacionSexual: [{ value: '', disabled: true }],
      eps: [{ value: '', disabled: true }],
      regimenSalud: [{ value: '', disabled: true }],
      unidadAdministrativa: [''],
      campus: [''],
      unidadAcademica: [''],
      vinculo: [''],
      otroVinculo: [''],
      programa: [{ value: '', disabled: true }],
      logroAcuerdo: ['NO'],
      rutaInternaOtraCual: [''],
      rutaExternaOtraCual: [''],
      tipoViolencia: [''],
      subcategoriaViolencia: [''],
      tiempoOcurridoValor: [''],
      tiempoOcurridoUnidad: ['meses'],
      departamentoHechos: [''],
      ciudadHechos: [''],
      lugarHechos: [''],
      violenciaGenero: [''],
      violenciaMisional: [''],
      actividadMisional: [''],
      direccionResidencia: [{ value: '', disabled: true }],
      violenciaPsicologica: ['NO'],
      detalleViolenciaPsicologica: [''],
      violenciaFisica: ['NO'],
      detalleViolenciaFisica: [''],
      violenciaSexual: ['NO'],
      detalleViolenciaSexual: [''],
      violenciaInstitucional: ['NO'],
      detalleViolenciaInstitucional: [''],
      violenciaEconomica: ['NO'],
      detalleViolenciaEconomica: [''],
      violenciaInformatica: ['NO'],
      detalleViolenciaInformatica: [''],
      violenciaPrejuicio: ['NO'],
      estadosCaso: [''],
      detalleViolenciaPrejuicio: [''],
      observacionesTelefono: [''],
      observacionesCorreo: [''],
    });
  }

  private validarFormulario(): boolean {
    this.atencionForm.markAllAsTouched();
    this.tabErrors = new Set<string>();
    const errorsByTab: Record<string, string[]> = {};

    for (const field of this.tabFieldMap) {
      if (field.condition && !field.condition()) continue;
      const ctrl = this.atencionForm.get(field.control);
      if (ctrl && ctrl.invalid) {
        this.tabErrors.add(field.tab);
        if (!errorsByTab[field.tab]) errorsByTab[field.tab] = [];
        errorsByTab[field.tab].push(field.label);
      }
    }

    if (this.tabErrors.size > 0) {
      const partes = Object.entries(errorsByTab)
        .map(([tab, fields]) => `[${tab}]: ${fields.join(', ')}`)
        .join(' · ');
      this.snackBar.open(`Campos requeridos faltantes — ${partes}`, 'Cerrar', {
        duration: 12000,
        panelClass: ['snack-error'],
      });
      return false;
    }
    return true;
  }

  guardarAtencion(tabIndex: number | null = null): void {
    if (this.soloLectura) {
      return;
    }
    /**
     * Hallazgo crítico de M3: este formulario no tiene las pestañas
     * «Datos complementarios», «Documentación» ni «VBG» que sí existen en
     * `registro-caso` (confirmado en M2). `getLogicalTabIndex()` asumía esa
     * numeración de todas formas y desplazaba el índice como si esas
     * pestañas pudieran aparecer — por eso cada guardado después de «Datos
     * de la persona» enviaba el payload de la pestaña equivocada. El índice
     * visual de la pestaña activa ahora coincide 1:1 con los `case` de
     * `construirRegistroAtencionRequest`, sin ninguna traducción.
     */
    const targetTabIndex = tabIndex !== null && tabIndex !== undefined ? tabIndex : this.activeTabIndex;
    if (targetTabIndex === 6) {
      this.notificacion.info('Use Agendar seguimiento para programar la próxima cita.');
      return;
    }
    if (!this.casoId) {
      this.notificacion.error('No se pudo identificar el caso para registrar la atención.');
      return;
    }
    if (this.estadoCargaAtencion !== 'listo') {
      this.notificacion.error('Espere o reintente la recuperación de la atención antes de guardar.');
      return;
    }
    if (targetTabIndex === 2 && !this.agresoresCargados) {
      this.notificacion.error('No se puede guardar hasta recuperar los presuntos agresores del caso.');
      return;
    }
    if ((targetTabIndex === 3 || targetTabIndex === 4) && !this.detalleAtencionCargado) {
      this.notificacion.error('No se puede guardar hasta recuperar los datos de la atención.');
      return;
    }
    if (targetTabIndex === 5 && this.estadoCompromisos !== 'listo') {
      this.notificacion.error('Recupere los compromisos de la atención antes de guardar.');
      return;
    }
    if (targetTabIndex === 1 && !this.resolverIdMaestro(this.atencionForm.get('tipoServicio')?.value, this.catalogoTiposServicio)) {
      this.notificacion.error('Seleccione el servicio de la atención.');
      return;
    }
    if (targetTabIndex > 1 && !this.atencionId) {
      this.notificacion.error('Guarde primero Registro de atención para habilitar las demás pestañas.');
      return;
    }
    this.guardandoCompromisos = true;
    this.construirRegistroAtencionRequest(targetTabIndex)
      .then((dataFinal) => {
        this.registroVbgDatos.registrarPestanaAtencion(
          targetTabIndex,
          dataFinal,
          this.casoId,
          this.citaAtencionId ?? undefined
        ).subscribe({
          next: (atencion) => {
            this.guardandoCompromisos = false;
            if (targetTabIndex === 4) this.consentimientoAcuerdos = null;
            if (targetTabIndex === 2 && !this.registroVbgDatos.usandoDatosDemostracion()) this.cargarAgresores();
            this.tabErrors = new Set<string>();
            const res = atencion as any;

            if (res) {
              if (targetTabIndex === 0) {
                if (res.id) {
                  this.casoId = res.id;
                }
              } else {
                if (res.id) {
                  this.atencionId = res.id;
                  if (targetTabIndex === 1) {
                    this.cargarCompromisos(res.id);
                    if (!this.detalleAtencionCargado) this.cargarDetalleAtencion(res.id);
                  }
                }
              }
            }

            let titulo = '¡Guardado exitoso!';
            let mensaje = 'Datos de la pestaña guardados exitosamente.';
            if (targetTabIndex === 0 && res && res.codigo) {
              titulo = '¡Caso registrado!';
              mensaje = `Se ha registrado exitosamente el caso con código: ${res.codigo}`;
            }

            this.dialog.open(DialogoExitoComponent, {
              width: '400px',
              data: {
                titulo: titulo,
                mensaje: mensaje
              }
            });
          },
          error: (error) => {
            this.guardandoCompromisos = false;
            this.notificacion.error('No fue posible guardar el registro de atención. Los datos siguen en el formulario; intente de nuevo.', error);
            const msg = 'No fue posible guardar los datos de la pestaña';
            this.snackBar.open(msg, 'Cerrar', { duration: 3500 });
          }
        });
      })
      .catch((error) => {
        this.guardandoCompromisos = false;
        this.notificacion.error('No fue posible preparar el registro de atención. Revise los datos e intente de nuevo.', error);
        this.snackBar.open('No fue posible preparar el archivo o los seguimientos', 'Cerrar', { duration: 3500 });
      });
  }

  cargarDetalleAtencion(idAtencion: number): void {
    if (this.estadoDetalle === 'cargando') return;
    this.estadoDetalle = 'cargando';
    this.registroVbgDatos.obtenerDetallePestanas(idAtencion).subscribe({
      next: (detalle) => {
        if (this.atencionId !== idAtencion) return;
        if (detalle.apreciaciones.some(a => a.idTipoApreciacion !== 1 && a.idTipoApreciacion !== 2)
            || detalle.rutas.some(r => r.idTipoRutaActivacion !== 1 && r.idTipoRutaActivacion !== 2)) {
          this.estadoDetalle = 'error';
          this.notificacion.error('La atención contiene tipos de apreciación o rutas que no se pueden editar en este formulario.');
          return;
        }
        this.apreciacionesJuridicas = detalle.apreciaciones.filter(a => a.idTipoApreciacion === 1);
        this.apreciacionesPsicologicas = detalle.apreciaciones.filter(a => a.idTipoApreciacion === 2);
        this.rutasInternasSel = detalle.rutas.filter(r => r.idTipoRutaActivacion === 1).map(r => r.idRutaActivacion);
        this.rutasExternasSel = detalle.rutas.filter(r => r.idTipoRutaActivacion === 2).map(r => r.idRutaActivacion);
        this.remisionesRegistrados = detalle.remisiones;
        this.atencionForm.patchValue({
          logroAcuerdo: detalle.logroAcuerdo ? 'SI' : 'NO',
          rutaInternaOtraCual: detalle.rutas.find(r => r.idTipoRutaActivacion === 1 && r.cual)?.cual ?? '',
          rutaExternaOtraCual: detalle.rutas.find(r => r.idTipoRutaActivacion === 2 && r.cual)?.cual ?? ''
        }, { emitEvent: false });
        this.detalleAtencionCargado = true;
        this.estadoDetalle = 'listo';
      },
      error: (error) => {
        if (this.atencionId !== idAtencion) return;
        this.estadoDetalle = 'error';
        this.notificacion.error('No fue posible recuperar los datos de la atención. Reintente la carga antes de editarlos.', error);
      }
    });
  }

  cargarCompromisos(idAtencion: number): void {
    if (this.compromisosCargadosPara === idAtencion) return;
    this.compromisosCargadosPara = idAtencion;
    this.estadoCompromisos = 'cargando';
    this.registroVbgDatos.listarCompromisos(idAtencion).subscribe({
      next: (datos) => {
        if (this.atencionId !== idAtencion) return;
        this.compromisosPersona = combinarCompromisos(datos, this.compromisosPersona, 'PERSONA');
        this.compromisosProfesional = combinarCompromisos(datos, this.compromisosProfesional, 'PROFESIONAL');
        this.estadoCompromisos = 'listo';
      },
      error: (error) => {
        if (this.atencionId !== idAtencion) return;
        this.compromisosCargadosPara = null;
        this.estadoCompromisos = 'error';
        this.notificacion.error('No fue posible cargar los compromisos guardados.', error);
      }
    });
  }

  private async construirRegistroAtencionRequest(tabIndex: number): Promise<any> {
    const formRawValue = this.atencionForm.getRawValue();
    const {
      tipoServicio,
      lugarEntrevista,
      queForma,
      ambitoOcurrencia,
      regimenSalud,
      eps,
      logroAcuerdo,
      sexo,
      etnia,
      ciudadResidencia,
      direccionResidencia,
      observacionesTelefono,
      observacionesCorreo
    } = formRawValue;

    const seguimientos = await this.mapearSeguimientosRequest(this.atencionId ?? 0);
    const hechos = this.mapearHechosRequest();

    const correos = this.correoRegistrados
      .filter((c) => c?.correo && c?.tipoId)
      .map((c) => ({
        tipoId: Number(c.tipoId),
        correo: String(c.correo).trim()
      }));

    const telefonos = this.telefonosRegistrados
      .filter((t) => t?.telefono && t?.tipoId)
      .map((t) => ({
        tipoId: Number(t.tipoId),
        telefono: String(t.telefono).trim()
      }));

    const citaId = Number(this.casoSeleccionado?.citaId ?? this.casoSeleccionado?.idCita ?? this.casoSeleccionado?.idcita ?? 0);

    switch (tabIndex) {
      case 0:
        const discapacidadesMapped = this.discapacidadesRegistradas.map(d => ({
          idSubTipoDiscapacidad: Number(d.idSubTipoDiscapacidad || d.subTipoId || d.id),
          descripcion: d.descripcion || null
        }));
        return {
          citaId,
          idCaso: this.casoId,
          idRegimen: this.resolverIdMaestro(regimenSalud, this.catalogoRegimenes),
          idEps: this.resolverIdMaestro(eps, this.catalogoEps),
          persona: {
            idSexo: this.resolverIdMaestro(sexo, this.catalogoSexos),
            idEtnia: this.resolverIdMaestro(etnia, this.catalogoEtnias),
            idCiudadResidencia: ciudadResidencia ? Number(ciudadResidencia) : null,
            direccionResidencia: direccionResidencia || null,
            correos: correos.length ? correos : undefined,
            telefonos: telefonos.length ? telefonos : undefined
          },
          discapacidades: discapacidadesMapped.length ? discapacidadesMapped : undefined
        };
      case 1:
        return {
          casoId: this.casoId,
          citaId: this.citaAtencionId ?? (citaId > 0 ? citaId : undefined),
          idAtencion: this.atencionId,
          idTipoServicio: this.resolverIdMaestro(tipoServicio, this.catalogoTiposServicio),
          idLugarEntrevista: Number(lugarEntrevista),
          idFormaOcurrencia: queForma ? this.resolverIdMaestro(queForma, this.catalogoFormasOcurrencia) : null,
          ambitoOcurrencia: ambitoOcurrencia || '',
          ambitoOcurrenciaOtro: formRawValue.ambitoOcurrenciaOtro || null
        };
      case 2:
        const agresoresMapped = this.agresoresRegistrados.map(a => ({
          id: a.id ?? null,
          primerNombre: a.primerNombre || null,
          segundoNombre: a.segundoNombre || null,
          primerApellido: a.primerApellido || null,
          segundoApellido: a.segundoApellido || null,
          idVinculoUniversidad: a.idVinculoUniversidad || null,
          cualVinculoUniversidad: a.cualVinculoUniversidad || null,
          idVinculoVictima: a.idVinculoVictima || null,
          cualVinculoVictima: a.cualVinculoVictima || null
        }));
        return {
          idCaso: this.casoId,
          agresores: agresoresMapped
        };
      case 3:
        const apreciaciones = [
          ...this.apreciacionesJuridicas.map(a => ({
            idTipoApreciacion: a.idTipoApreciacion,
            descripcion: a.descripcion
          })),
          ...this.apreciacionesPsicologicas.map(a => ({
            idTipoApreciacion: a.idTipoApreciacion,
            descripcion: a.descripcion
          }))
        ];
        return {
          idAtencion: this.atencionId,
          apreciaciones
        };
      case 4:
        const remisionesMapped = this.remisionesRegistrados.map(r => ({
          idTipoRemision: r.idTipoRemision,
          cual: r.cual || null,
          fecha: this.formatearFechaLocalDateTime(r.fecha)
        })).filter(r => r.idTipoRemision !== undefined);
        const rutasMapped = [
          ...this.rutasInternasSel.map(idRutaActivacion => ({
            idTipoRutaActivacion: 1,
            idRutaActivacion,
            ...(this.catalogoRutasInternas.find(r => r.id === idRutaActivacion)?.codigo === 'otras-rutas-internas'
              ? { cual: formRawValue.rutaInternaOtraCual || null } : {})
          })),
          ...this.rutasExternasSel.map(idRutaActivacion => ({
            idTipoRutaActivacion: 2,
            idRutaActivacion,
            ...(this.catalogoRutasExternas.find(r => r.id === idRutaActivacion)?.codigo === 'otras-rutas-externas'
              ? { cual: formRawValue.rutaExternaOtraCual || null } : {})
          }))
        ];

        return {
          idAtencion: this.atencionId || 0,
          archivoConsentimientoNombre: logroAcuerdo === true || logroAcuerdo === 'SI'
            ? this.consentimientoAcuerdos?.name : undefined,
          archivoConsentimientoTipo: logroAcuerdo === true || logroAcuerdo === 'SI'
            ? this.consentimientoAcuerdos?.type : undefined,
          archivoConsentimientoContenido: (logroAcuerdo === true || logroAcuerdo === 'SI') && this.consentimientoAcuerdos
            ? await this.solicitudService.convertirArchivoABase64(this.consentimientoAcuerdos) : undefined,
          logroAcuerdo: logroAcuerdo === true || logroAcuerdo === 'SI',
          rutas: rutasMapped,
          remisiones: remisionesMapped
        };
      // VBG-07-12: la pestaña «Medidas de protección» se retiró de la UI (ver plantilla).
      // `medidasRegistradas`, `abrirModalMedida` y `eliminarMedida` siguen intactos; solo
      // se retira el `case` de guardado, que ya no es alcanzable por ninguna pestaña visible.
      case 5:
        return {
          idAtencion: this.atencionId || 0,
          narrativos: prepararCompromisos(this.compromisosPersona, this.compromisosProfesional,
            fecha => this.formatearFechaLocalDateTime(fecha))
        };
      case 6:
        return {
          idAtencion: this.atencionId || 0,
          seguimientos: seguimientos
        };
      case 7:
        return {
          idCaso: this.casoId,
          idEstadoCaso: this.resolverIdMaestro(formRawValue.estadosCaso, this.catalogoEstadosCaso)
        };
      default:
        return { citaId, idAtencion: this.atencionId };
    }
  }

  private mapearHechosRequest(): HechoRequestDto[] {
    return this.hechosRegistrados
      .map((hecho): HechoRequestDto | null => {
        const lugar = String(hecho?.lugar ?? '').trim();
        const descripcion = String(hecho?.descripcion ?? '').trim();
        const fecha = this.formatearFechaLocalDateTime(hecho?.fecha) ?? String(hecho?.fecha ?? '').trim();

        if (!descripcion) {
          return null;
        }

        return {
          fecha: fecha || null,
          lugar,
          descripcion
        };
      })
      .filter((hecho): hecho is HechoRequestDto => hecho !== null);
  }

  private async mapearSeguimientosRequest(idAtencion: number): Promise<SeguimientoAtencionRequestDto[]> {
    const seguimientos = await Promise.all(
      this.seguimientosRegistrados.map((seguimiento) => this.mapearSeguimientoRequest(seguimiento, idAtencion))
    );

    return seguimientos.filter((seguimiento): seguimiento is SeguimientoAtencionRequestDto => seguimiento !== null);
  }

  private async mapearSeguimientoRequest(seguimiento: SeguimientoVbg, idAtencion: number): Promise<SeguimientoAtencionRequestDto | null> {
    const fecha = this.formatearFechaLocalDateTime(seguimiento?.fecha);
    if (!fecha) {
      return null;
    }

    const idTipoSeguimiento = Number(seguimiento?.idtiposeguimiento);
    const idAccion = Number(seguimiento?.idaccion);
    const idActividad = Number(seguimiento?.idactividad);

    if (!Number.isFinite(idTipoSeguimiento) || !Number.isFinite(idAccion) || !Number.isFinite(idActividad)) {
      return null;
    }

    const archivo = seguimiento?.archivo instanceof File ? seguimiento.archivo : null;
    const archivoContenido = archivo ? await this.solicitudService.convertirArchivoABase64(archivo) : undefined;

    return {
      idAtencion,
      idTipoSeguimiento,
      fecha,
      idAccion,
      idActividad,
      descripcion: String(seguimiento?.descripcion ?? ''),
      especialidad: seguimiento?.especialidad,
      estado: seguimiento?.estado,
      motivoCierre: seguimiento?.motivoCierre ?? null,
      archivoNombre: archivo?.name,
      archivoTipo: archivo?.type,
      archivoContenido
    };
  }

  private formatearFechaLocalDateTime(fecha: unknown): string | null {
    const fechaDate = fecha instanceof Date ? fecha : new Date(String(fecha));

    if (Number.isNaN(fechaDate.getTime())) {
      return null;
    }

    const yyyy = fechaDate.getFullYear();
    const mm = String(fechaDate.getMonth() + 1).padStart(2, '0');
    const dd = String(fechaDate.getDate()).padStart(2, '0');
    const hh = String(fechaDate.getHours()).padStart(2, '0');
    const min = String(fechaDate.getMinutes()).padStart(2, '0');
    const ss = String(fechaDate.getSeconds()).padStart(2, '0');

    return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`;
  }
}
