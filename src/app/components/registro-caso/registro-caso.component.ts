import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormControl } from '@angular/forms';
import { animate, state, style, transition, trigger } from '@angular/animations';
import { HttpClient } from '@angular/common/http';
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
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { Router } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';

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

import { ModalCompromisosPersonaComponent } from '../modal-compromisos-persona/modal-compromisos-persona.component';
import { ModalCompromisosProfesionalesComponent } from '../modal-compromisos-profesionales/modal-compromisos-profesionales.component';
import { SeguimientoVbg } from '../seccion-seguimientos/seccion-seguimientos.component';
import { DialogoExitoComponent } from '../dialog-exito/dialog-exito.component';
import { ModalCodigosPaisComponent } from '../modal-codigos-pais/modal-codigos-pais.component';
import { GrupoAtencionComponent } from '../grupo-atencion/grupo-atencion.component';
import { AuthService } from '../../services/auth.service';
import { AtencionContextoRequestDto, AtencionRegistroRequestDto, CitaDto, EstadoCitaEnum, HechoRequestDto, SeguimientoAtencionRequestDto, SolicitudService, VinculoUdeAEnum } from '../../services/solicitud.service';
import { MaestroDto } from '../../services/listas.service';
import { MaestrosVbgService } from '../../services/maestros-vbg.service';
import { RegistroVbgDatosService } from '../../services/registro-vbg-datos.service';
import { AgendamientoSeguimientoService } from '../../services/agendamiento-seguimiento.service';
import { AMBITO_OCURRENCIA, FORMA_OCURRENCIA, LUGAR_OCURRENCIA, RELACION_MISIONAL, TEXTO_PROTOCOLO_RELACION_MISIONAL } from '../../core/catalogos/catalogo-vbg';
import { ordenarOpciones } from '../../core/catalogos/ordenar-opciones';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { DialogoService } from '../../core/a11y/dialogo.service';
import { formatFechaHoraCita } from '../../custom-date-adapter';
import { ConsentimientoAcuerdosComponent } from '../consentimiento-acuerdos/consentimiento-acuerdos.component';
import { CompromisoRegistrado, combinarCompromisos, prepararCompromisos } from '../../core/vbg/compromiso-narrativo';
import { servicioDisponibleEnEquipoAtencion, tiposApreciacionPorServicio } from '../../core/vbg/servicios-atencion';

@Component({
    selector: 'app-registro-caso',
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
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatAutocompleteModule,
        SeccionPresuntoAgresorComponent,
        SeccionApreciacionesComponent,
        ConsentimientoAcuerdosComponent,
        MatCheckboxModule,
        FormsModule
    ],
    templateUrl: './registro-caso.component.html',
    styleUrls: ['./registro-caso.component.scss', './registro-caso.consulta.scss'],
    animations: [
        trigger('detailExpand', [
            state('collapsed', style({ height: '0px', minHeight: '0', visibility: 'hidden' })),
            state('expanded', style({ height: '*', visibility: 'visible' })),
            transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
        ]),
    ]
})
export class RegistroCasoComponent implements OnInit {
  get tiposApreciacion() {
    return tiposApreciacionPorServicio(this.casoForm?.get('tipoServicio')?.value);
  }
  readonly formatFechaHoraCita = formatFechaHoraCita;
  private readonly notificacion = inject(NotificacionService);
  private readonly dialogoServicio = inject(DialogoService);
  private readonly maestrosVbg = inject(MaestrosVbgService);
  private readonly router = inject(Router);

  readonly textoProtocoloRelacionMisional = TEXTO_PROTOCOLO_RELACION_MISIONAL;
  readonly ambitosOcurrencia = ordenarOpciones(AMBITO_OCURRENCIA.filter(x => x.codigo !== 'pareja-expareja'), x => x.etiqueta);
  private readonly registroVbgDatos = inject(RegistroVbgDatosService);
  private readonly agendamientoSeguimiento = inject(AgendamientoSeguimientoService);
  casoForm!: FormGroup;
  atencionId: number | null = null;
  casoId: number | null = null;
  activeTabIndex = 0;
  private readonly maestrosUrl = `${environment.apiBaseUrl}/maestros`;

  modoAtencion = false;
  citaNoSeleccionada = true;
  casoSeleccionado: any = null;


  private readonly longitudesPorTipoDocumento: Record<string, number> = {
    CC: 10, TI: 11, CE: 6, RC: 11, NUIP: 10, NIP: 11, PA: 16, PAS: 16
  };

  get maxLongitudDocumento(): number {
    const tipo = String(this.casoForm?.get('tipoDocumento')?.value ?? '').toUpperCase().trim();
    const docActual = String(this.casoForm?.get('documento')?.value ?? '').trim();
    for (const key of Object.keys(this.longitudesPorTipoDocumento)) {
      if (tipo.includes(key)) {
        return this.longitudesPorTipoDocumento[key];
      }
    }
    if (/[A-Z]/i.test(docActual) || !tipo) {
      return 20;
    }
    return 20;
  }

  formatoDocumento(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, this.maxLongitudDocumento);
    if (input.value !== limpio) {
      input.value = limpio;
      this.casoForm.get('documento')?.setValue(limpio, { emitEvent: false });
    }
  }

  soloDigitos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = input.value.replace(/\D/g, '').slice(0, this.maxLongitudDocumento);
    if (input.value !== limpio) {
      input.value = limpio;
      this.casoForm.get('documento')?.setValue(limpio, { emitEvent: false });
    }
  }



  discapacidadesRegistradas: any[] = [];
  discapacidadesCargadas = false;
  private discapacidadesModificadas = false;
  private versionCargaSolicitud = 0;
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
  agresoresCargados = true;

  compromisosPersona: CompromisoRegistrado[] = [];
  consentimientoAcuerdos: File | null = null;
  compromisosProfesional: CompromisoRegistrado[] = [];
  private compromisosCargadosPara: number | null = null;
  seguimientosRegistrados: SeguimientoVbg[] = [];
  guardandoCompromisos = false;
  tabErrors = new Set<string>();

  private readonly tabFieldMap: { tab: string; label: string; control: string; condition?: () => boolean }[] = [
    { tab: 'Registro de atención', label: 'Tipo de servicio', control: 'tipoServicio' },
    { tab: 'Registro de atención', label: 'Forma de la entrevista', control: 'lugarEntrevista' },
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
    { tab: 'Documentación del caso', label: 'Tiempo ocurrido (valor)', control: 'tiempoOcurridoValor' },
    { tab: 'Documentación del caso', label: 'Tiempo ocurrido (unidad)', control: 'tiempoOcurridoUnidad' },
    { tab: 'Documentación del caso', label: '¿De qué forma?', control: 'queForma' },
    { tab: 'Documentación del caso', label: 'Lugar de los hechos', control: 'lugarHechos' },
    { tab: 'Documentación del caso', label: 'Violencia de género', control: 'violenciaGenero' },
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
  lugarHechos: string[] = [];
  catalogoActividadesMisionales: MaestroDto[] = [];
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
  catalogoLugaresOcurrencia: MaestroDto[] = [];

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
    this.initForm();
    this.configurarValidacionDocumentacionVbg();
    this.configurarUnidadAdministrativaMunicipios();
    this.cargarListasMaestras();
    const cita = this.router.getCurrentNavigation()?.extras.state?.['cita']
      ?? history.state?.cita as CitaDto | undefined;
    if (cita) {
      this.citaNoSeleccionada = false;
      this.iniciarAtencion(this.mapearCitaATabla(cita));
    }
    const nombreUsuario = this.authService.currentUser?.nombre || '';
    this.casoForm.get('personaRegistra')?.setValue(nombreUsuario);
    this.casoForm.get('personaAtiende')?.setValue(nombreUsuario);

    /**
     * EST-03 / decisión provisional del pendiente 13: Acuerdos = `No` ya no
     * vacía rutas y remisiones sin avisar. Si hay registros cargados, se
     * confirma antes; si se cancela, el radio vuelve a `Sí`.
     */
    this.casoForm.get('logroAcuerdo')?.valueChanges.subscribe(valor => {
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
          this.casoForm.patchValue({ rutaInternaOtraCual: '', rutaExternaOtraCual: '' });
        } else {
          this.casoForm.get('logroAcuerdo')?.setValue('SI', { emitEvent: false });
        }
      });
    });

    this.casoForm.get('vinculo')?.valueChanges.subscribe(valor => {
      const controlOtro = this.casoForm.get('otroVinculo');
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

    this.casoForm.get('unidadAcademica')?.valueChanges.subscribe(() => {
      this.evaluarYcargarProgramas();
    });
  }

  esVinculoHabilitadoParaPrograma(): boolean {
    const vinculoVal = this.casoForm.get('vinculo')?.value;
    if (!vinculoVal) return false;
    const idVinculo = this.resolverIdMaestro(vinculoVal, this.catalogoVinculosUdea);
    return idVinculo === VinculoUdeAEnum.ESTUDIANTE_PREGRADO || idVinculo === VinculoUdeAEnum.ESTUDIANTE_POSGRADO ||
      idVinculo === VinculoUdeAEnum.EGRESADO_PREGRADO || idVinculo === VinculoUdeAEnum.EGRESADO_POSGRADO;
  }


  evaluarYcargarProgramas(): void {
    const controlPrograma = this.casoForm.get('programa');
    if (!this.esVinculoHabilitadoParaPrograma()) {
      controlPrograma?.setValue('');
      controlPrograma?.disable({ emitEvent: false });
      this.listaProgramas = [];
      return;
    }

    const unidadAcademicaVal = this.casoForm.get('unidadAcademica')?.value;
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

    const vinculoVal = this.casoForm.get('vinculo')?.value;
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



  /**
   * VBG-01-06/01-07: Forma de Ocurrencia pasa a obligatoria
   * cuando Violencia Basada en Género = `Sí` (§3 de la matriz); con `No`
   * sigue visible pero opcional, no se oculta.
   */
  private configurarValidacionDocumentacionVbg(): void {
    const controlViolenciaGenero = this.casoForm.get('violenciaGenero');
    const controlForma = this.casoForm.get('queForma');

    if (!controlViolenciaGenero || !controlForma) {
      return;
    }

    const aplicarRegla = (valor: unknown) => {
      const obligatorio = valor === 'SI';
      controlForma.setValidators(obligatorio ? [Validators.required] : null);
      controlForma.updateValueAndValidity({ emitEvent: false });
    };

    aplicarRegla(controlViolenciaGenero.value);
    controlViolenciaGenero.valueChanges.subscribe(aplicarRegla);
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
        ).map(item => ({ ...item, nombre: item.nombre === 'N/A' ? 'No Aplica' : item.nombre })), x => x.nombre);
        this.catalogoLugaresOcurrencia = ordenarOpciones(LUGAR_OCURRENCIA.flatMap(opcion =>
          data.lugaresOcurrencia.filter(item => item.nombre === opcion.etiqueta)
        ).map(item => ({ ...item, nombre: item.nombre === 'N/A' ? 'No Aplica' : item.nombre })), x => x.nombre);
        this.catalogoActividadesMisionales = ordenarOpciones(RELACION_MISIONAL.flatMap(opcion =>
          data.actividadesMisionales.filter(item => item.nombre === opcion.etiqueta)
        ), x => x.nombre);

        this.listaSexo = this.mapNombres(data.sexos);
        this.listaEtnias = this.mapNombres(data.etnias);
        this.listaProgramas = this.mapNombres(data.programas);
        this.listaIdentidadSexual = this.mapNombres(data.identidadesSexuales);
        this.listaOrientacionSexual = this.mapNombres(data.orientacionesSexuales);
        this.listaVinculos = this.mapNombres(this.catalogoVinculosUdea);
        this.listaVinculosAgresorVictima = this.mapNombres(this.catalogoVinculosAgresorVictima);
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
        this.lugarHechos = this.mapNombres(this.catalogoLugaresOcurrencia);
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
    this.casoForm.get('departamentoNacimiento')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.listaDepartamentosFiltrados = this.listaDepartamentos.filter(d => d.nombre.toLowerCase().includes(filterValue));
      } else if (value) {
        this.casoForm.patchValue({ ciudadNacimiento: '' });
        this.municipiosNacimiento = [];
        this.municipiosNacimientoFiltrados = [];
        this.cargarMunicipiosPorDepartamento(Number(value), 'nacimiento');
      }
    });

    this.casoForm.get('ciudadNacimiento')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.municipiosNacimientoFiltrados = this.municipiosNacimiento.filter(m => m.nombre.toLowerCase().includes(filterValue));
      }
    });

    this.casoForm.get('departamentoResidencia')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.listaDepartamentosFiltrados = this.listaDepartamentos.filter(d => d.nombre.toLowerCase().includes(filterValue));
      } else if (value) {
        this.casoForm.patchValue({ ciudadResidencia: '' });
        this.municipiosResidencia = [];
        this.municipiosResidenciaFiltrados = [];
        this.cargarMunicipiosPorDepartamento(Number(value), 'residencia');
      }
    });

    this.casoForm.get('ciudadResidencia')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.municipiosResidenciaFiltrados = this.municipiosResidencia.filter(m => m.nombre.toLowerCase().includes(filterValue));
      }
    });

    this.casoForm.get('departamentoHechos')?.valueChanges.subscribe((value) => {
      if (typeof value === 'string') {
        const filterValue = value.toLowerCase();
        this.listaDepartamentosFiltrados = this.listaDepartamentos.filter(d => d.nombre.toLowerCase().includes(filterValue));
      } else if (value) {
        this.casoForm.patchValue({ ciudadHechos: '' });
        this.municipiosHechos = [];
        this.municipiosHechosFiltrados = [];
        this.cargarMunicipiosPorDepartamento(Number(value), 'hechos');
      }
    });

    this.casoForm.get('ciudadHechos')?.valueChanges.subscribe((value) => {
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

  onCheckboxChange(event: any, valor: number, arrayName: string) {
    const lista = this[arrayName as keyof RegistroCasoComponent] as number[];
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
      this.casoForm.get(controlMap[arrayName])?.setValue(lista.join(', '));
    }
  }

  regresar(): void {
    this.router.navigate(['/cita']);
  }

  private mapearCitaATabla(cita: CitaDto): any {
    return {
      id: cita.codigoSolicitud || String(cita.solicitudId),
      solicitudId: cita.solicitudId,
      citaId: cita.id,
      casoId: cita.casoId ?? null,
      codigoCaso: cita.codigoCaso || '',
      nombre: cita.nombreSolicitante || '',
      documento: cita.documento || '',
      tipoDocumento: '',
      tipoSolicitud: cita.tipoSolicitud || '',
      fecha: cita.fechaCita ? cita.fechaCita.substring(0, 10) : '',
      fechaCita: cita.fechaCita || null,
      idEstadoCita: cita.idEstadoCita,
      estadoCita: cita.estadoCita || 'Sin estado',
      tipoAsignacion: (cita as any).tipoAsignacion || '',
      unidadAdministrativa: cita.unidadAdministrativa || '',
      profesional: (cita as any).grupoProfesional || (cita as any).profesional || 'Sin asignar',
      unidadAcademica: cita.unidadAcademica || '',
      campus: cita.campus || '',
      genero: cita.identidadGenero || '',
      edad: null,
      celular: cita.celular || '',
      cargo: cita.estadoCita || '',
      telefono: cita.telefonoAlterno || '',
      correoInst: cita.correoInstitucional || '',
      correoPers: cita.correoPersonal || '',
      // VBG-09-01, solo lectura (VBG-09-02): se conserva para mostrarlo en
      // «Estado del Caso»; no viene de ningún control del formulario.
      grupoAtencion: cita.grupoAtencion ?? null,
      grupoAtencionManual: cita.grupoAtencionManual ?? false
    };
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
    if (caso?.casoId != null || caso?.tipoAtencion === 'SEGUIMIENTO') {
      this.notificacion.error(
        'La primera atención solo se registra desde una cita inicial sin caso.',
        new Error('La cita seleccionada no es una cita inicial pendiente.')
      );
      return;
    }

    const citaProgramada = caso?.idEstadoCita === EstadoCitaEnum.PROGRAMADA
      || caso?.idEstadoCita === EstadoCitaEnum.REPROGRAMADA;
    if (caso?.idEstadoCita !== EstadoCitaEnum.ATENDIDA && !citaProgramada) {
      this.notificacion.error(
        'La primera atención solo puede iniciarse desde una cita programada o atendida.',
        new Error('La cita no está programada para atención inicial.')
      );
      return;
    }

    this.casoSeleccionado = caso;
    this.consentimientoAcuerdos = null;
    this.compromisosPersona = [];
    this.compromisosProfesional = [];
    this.compromisosCargadosPara = null;
    this.hechosRegistrados = [];
    this.medidasRegistradas = [];
    this.seguimientosRegistrados = [];
    this.apreciacionesJuridicas = [];
    this.apreciacionesPsicologicas = [];
    this.remisionesRegistrados = [];
    this.rutasInternasSel = [];
    this.rutasExternasSel = [];
    this.psicologicaSel = [];
    this.fisicaSel = [];
    this.sexualSel = [];
    this.institucionalSel = [];
    this.economicaSel = [];
    this.informaticaSel = [];
    this.prejuicioSel = [];
    this.modoAtencion = true;
    this.discapacidadesRegistradas = [];
    this.discapacidadesCargadas = false;
    this.discapacidadesModificadas = false;
    const versionCarga = ++this.versionCargaSolicitud;
    this.correoRegistrados = [];
    this.telefonosRegistrados = [];
    this.agresoresRegistrados = [];
    this.agresoresCargados = true;
    this.atencionId = null;
    this.casoId = caso.casoId ?? null;

    const nombreUsuario = this.authService.currentUser?.nombre || '';
    this.casoForm.reset({
      logroAcuerdo: 'NO', tiempoOcurridoUnidad: 'meses',
      personaRegistra: nombreUsuario, personaAtiende: nombreUsuario,
      quienRemite: 'Unidad de Bienestar Universitario',
      violenciaPsicologica: 'NO', violenciaFisica: 'NO', violenciaSexual: 'NO',
      violenciaInstitucional: 'NO', violenciaEconomica: 'NO', violenciaInformatica: 'NO',
      violenciaPrejuicio: 'NO'
    }, { emitEvent: false });
    this.casoForm.patchValue({
      tipoSolicitud: caso.tipoSolicitud || 'Indirecta',
      documento: caso.documento || '',
      tipoViolencia: caso.tipoViolencia || '',
      tipoServicio: '',
      consentimientoArchivo: null
    });
    this.casoForm.get('tipoServicio')?.markAsPristine();

    if (caso?.solicitudId) {
      this.registroVbgDatos.obtenerPorId(caso.solicitudId).subscribe({
        next: (solicitud) => {
          if (versionCarga !== this.versionCargaSolicitud || !this.modoAtencion) return;
          if (Array.isArray(solicitud.discapacidades)) {
            this.discapacidadesRegistradas = [...solicitud.discapacidades];
            this.discapacidadesCargadas = true;
          } else if (this.registroVbgDatos.usandoDatosDemostracion()) {
            this.discapacidadesCargadas = true;
          } else {
            this.notificacion.error('No fue posible cargar las discapacidades de la persona. No se pueden modificar.');
          }
          this.casoForm.patchValue({
            tipoDocumento: solicitud.tipoDocumento || this.casoForm.get('tipoDocumento')?.value,
            documento: solicitud.numeroDocumento || caso.documento || '',
            primerNombre: solicitud.primerNombre || '',
            segundoNombre: solicitud.segundoNombre || '',
            primerApellido: solicitud.primerApellido || '',
            segundoApellido: solicitud.segundoApellido || '',
            fechaNacimiento: solicitud.fechaNacimiento ? new Date(solicitud.fechaNacimiento) : '',
            unidadAdministrativa: solicitud.remitenteUnidadAdministrativa || solicitud.unidadAdministrativa || caso.unidadAdministrativa || '',
            unidadAcademica: solicitud.remitenteUnidadAcademica || caso.unidadAcademica || '',
            campus: solicitud.remitenteCampus || caso.campus || '',
            identidadSexual: solicitud.identidadGenero || '',
            departamentoResidencia: solicitud.idDepartamentoResidencia ?? '',
            ciudadResidencia: solicitud.idCiudadResidencia ?? '',
            direccionResidencia: solicitud.direccionResidencia || ''
          });
          if (!this.casoForm.get('tipoServicio')?.dirty && solicitud.tipoServicio
              && servicioDisponibleEnEquipoAtencion(solicitud.tipoServicio)) {
            this.casoForm.patchValue({ tipoServicio: solicitud.tipoServicio });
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
          if (versionCarga !== this.versionCargaSolicitud || !this.modoAtencion) return;
          this.notificacion.error('No fue posible cargar el detalle de la solicitud. Intente abrir la cita de nuevo.', error);
        }
      });
    }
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
    return this.casoForm.getRawValue().tipoSolicitud === 'Indirecta';
  }

  esOtroVinculo(): boolean {
    const valor = this.casoForm.get('vinculo')?.value;
    return this.resolverIdMaestro(valor, this.catalogoVinculosUdea) === VinculoUdeAEnum.OTRO_TIPO_DE_VINCULO;
  }

  abrirCatalogoPaises(): void {
    const dialogRef = this.dialog.open(ModalCodigosPaisComponent, {
      width: '560px',
      maxWidth: '95vw'
    });

    dialogRef.afterClosed().subscribe((codigo?: string) => {
      if (codigo) {
        const ctrl = this.casoForm.get('documento');
        const valorActual = String(ctrl?.value ?? '').trim();
        const sinPrefijo = valorActual.replace(/^[A-Z]{2,4}/i, '');
        const nuevoValor = `${codigo}${sinPrefijo}`.toUpperCase();
        ctrl?.setValue(nuevoValor);
        ctrl?.markAsDirty();
      }
    });
  }

  abrirModalDireccion(): void {
    const dialogRef = this.dialog.open(ModalDireccionComponent, { width: '600px' });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        // Mismo texto de siempre, con el barrio dentro: lo arma la función compartida.
        const direccionFinal = construirDireccion(result);
        this.casoForm.patchValue({
          direccionResidencia: direccionFinal
        });
      }
    });
  }

  abrirModalDiscapacidad(): void {
    if (!this.discapacidadesCargadas) return;
    const versionCarga = this.versionCargaSolicitud;
    const dialogRef = this.dialog.open(ModalDiscapacidadComponent, {
      width: '800px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && versionCarga === this.versionCargaSolicitud && this.modoAtencion) {
        if (this.discapacidadesRegistradas.some(d =>
          Number(d.idSubTipoDiscapacidad || d.subTipoId || d.id) === Number(result.idSubTipoDiscapacidad || result.subTipoId || result.id)
        )) {
          this.notificacion.error('Esta discapacidad ya está registrada.');
          return;
        }
        this.discapacidadesRegistradas = [...this.discapacidadesRegistradas, result];
        this.discapacidadesModificadas = true;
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
    const valor = this.casoForm.getRawValue();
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
    if (!this.discapacidadesCargadas) return;
    this.discapacidadesRegistradas.splice(i, 1);
    this.discapacidadesRegistradas = [...this.discapacidadesRegistradas];
    this.discapacidadesModificadas = true;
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

  initForm(): void {
    this.casoForm = this.fb.group({
      tipoSolicitud: [{ value: 'Indirecta', disabled: true }],
      departamentoNacimiento: [''],
      ciudadNacimiento: [''],
      departamentoResidencia: [''],
      ciudadResidencia: [''],
      personaRegistra: [{ value: '', disabled: true }],
      tipoServicio: [''],
      quienRemite: [{ value: 'Unidad de Bienestar Universitario', disabled: true }],
      lugarEntrevista: [''],
      consentimientoArchivo: [null],
      personaAtiende: [{ value: 'Sin asignar', disabled: true }],
      tipoDocumento: [{ value: '', disabled: true }],
      documento: [{ value: '', disabled: true }],
      fechaNacimiento: [{ value: '', disabled: true }],
      primerNombre: [{ value: '', disabled: true }],
      segundoNombre: [{ value: '', disabled: true }],
      primerApellido: [{ value: '', disabled: true }],
      segundoApellido: [{ value: '', disabled: true }],
      sexo: [''],
      etnia: [''],
      identidadSexual: [''],
      orientacionSexual: [''],
      eps: ['', Validators.required],
      regimenSalud: ['', Validators.required],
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
      queForma: [''],
      ambitoOcurrencia: [''],
      ambitoOcurrenciaOtro: [''],
      departamentoHechos: [''],
      ciudadHechos: [''],
      lugarHechos: [''],
      violenciaGenero: [''],
      actividadMisional: [null],
      direccionResidencia: [''],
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

  private static readonly TAMANO_MAXIMO_CONSENTIMIENTO_BYTES = 10 * 1024 * 1024;

  subirArchivo(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) {
        return;
      }
      if (file.type !== 'application/pdf') {
        this.notificacion.error('El consentimiento de atención solo admite archivos en formato PDF.');
        return;
      }
      if (file.size === 0) {
        this.notificacion.error('El archivo de consentimiento está vacío.');
        return;
      }
      if (file.size > RegistroCasoComponent.TAMANO_MAXIMO_CONSENTIMIENTO_BYTES) {
        this.notificacion.error('El consentimiento de atención no puede superar los 10 MB.');
        return;
      }
      this.casoForm.patchValue({ consentimientoArchivo: file });
      this.snackBar.open(`Archivo ${file.name} cargado`, 'Cerrar', { duration: 2000 });
    };
    input.click();
  }

  /** VBG-00-03: estado visible del consentimiento, sin inventar un tercer valor. */
  estadoConsentimiento(): 'Consentimiento pendiente' | 'Consentimiento cargado' {
    return this.casoForm.get('consentimientoArchivo')?.value ? 'Consentimiento cargado' : 'Consentimiento pendiente';
  }

  private validarFormulario(): boolean {
    this.casoForm.markAllAsTouched();
    this.tabErrors = new Set<string>();
    const errorsByTab: Record<string, string[]> = {};

    for (const field of this.tabFieldMap) {
      if (field.condition && !field.condition()) continue;
      const ctrl = this.casoForm.get(field.control);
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

  getLogicalTabIndex(visualIndex: number): number {
    const isVbgVisible = this.casoForm.get('violenciaGenero')?.value === 'SI';
    const indices = isVbgVisible
      ? [0, 1, 5, 2, 3, 4, 6, 7, 8, 9, 10]
      : [0, 1, 5, 2, 4, 6, 7, 8, 9, 10];
    return indices[visualIndex];
  }

  guardarAtencion(tabIndex: number | null = null): void {
    if (this.guardandoCompromisos) return;
    const targetVisualIndex = tabIndex !== null && tabIndex !== undefined ? tabIndex : this.activeTabIndex;
    const targetTabIndex = this.getLogicalTabIndex(targetVisualIndex);
    if (targetTabIndex === 4 && !this.agresoresCargados) {
      this.notificacion.error('Recupere los presuntos agresores antes de guardar.');
      return;
    }
    if (targetTabIndex === 9) {
      this.notificacion.info('Use Agendar seguimiento para programar la próxima cita.');
      return;
    }
    if (!this.casoId && (targetTabIndex === 0 || targetTabIndex === 1)) {
      this.notificacion.info('Los datos permanecen en el formulario. Se guardarán al guardar la documentación del caso.');
      return;
    }
    if (!this.casoId && targetTabIndex !== 2 && targetTabIndex !== 5) {
      this.notificacion.error('Guarde primero la documentación del caso para crear el caso.');
      return;
    }
    if (!this.casoId && !(this.casoForm.get('consentimientoArchivo')?.value instanceof File)) {
      this.notificacion.error('Cargue el consentimiento de atención antes de crear el caso.');
      return;
    }
    if ((targetTabIndex === 5 || (!this.casoId && targetTabIndex === 2))
        && !this.resolverIdMaestro(this.casoForm.get('tipoServicio')?.value, this.catalogoTiposServicio)) {
      this.notificacion.error('Seleccione el servicio de la atención.');
      return;
    }
    if (!this.casoId && targetTabIndex === 5) {
      this.notificacion.info('El consentimiento y los datos permanecen en el formulario. Guarde la documentación para crear el caso.');
      return;
    }
    if (!this.casoId && targetTabIndex === 2) {
      if (!this.resolverIdMaestro(this.casoForm.get('regimenSalud')?.value, this.catalogoRegimenes)
          || !this.resolverIdMaestro(this.casoForm.get('eps')?.value, this.catalogoEps)) {
        this.casoForm.get('regimenSalud')?.markAsTouched();
        this.casoForm.get('eps')?.markAsTouched();
        this.tabErrors.add('Datos de la persona');
        this.notificacion.error('Seleccione la EPS y el régimen de salud en Datos de la persona antes de crear el caso.');
        return;
      }
      const violencia = this.casoForm.get('violenciaGenero')?.value;
      if (violencia !== 'SI' && violencia !== 'NO') {
        this.notificacion.error('Indique si el hecho corresponde a violencia basada en género.');
        return;
      }
      if (violencia === 'SI' && !this.resolverIdMaestro(this.casoForm.get('queForma')?.value, this.catalogoFormasOcurrencia)) {
        this.notificacion.error('Seleccione la forma de ocurrencia en la documentación del caso.');
        return;
      }
    }
    if (targetTabIndex > 5 && !this.atencionId) {
      this.notificacion.error('Guarde primero Registro de atención para habilitar las demás pestañas.');
      return;
    }
    this.guardandoCompromisos = true;
    this.construirRegistroAtencionRequest(targetTabIndex)
      .then(async (dataFinal) => {
        const esPrimeraAtencion = targetTabIndex === 2 && this.casoId == null;
        const guardado: Observable<{ id?: number; casoId?: number; codigoCaso?: string }> = esPrimeraAtencion
          ? this.registroVbgDatos.registrarPrimeraAtencion({
              ...await this.construirRegistroAtencionRequest(5),
              citaId: this.casoSeleccionado?.citaId,
              datosPersona: await this.construirRegistroAtencionRequest(0),
              datosComplementarios: await this.construirRegistroAtencionRequest(1),
              documentacionCaso: dataFinal
            }, this.casoSeleccionado?.idEstadoCita === EstadoCitaEnum.ATENDIDA)
          : this.registroVbgDatos.registrarPestana(
              targetTabIndex, dataFinal, this.casoId, this.casoSeleccionado?.citaId);
        guardado.subscribe({
          next: (atencion) => {
            this.guardandoCompromisos = false;
            if (targetTabIndex === 7) this.consentimientoAcuerdos = null;
            if (targetTabIndex === 4 && !this.registroVbgDatos.usandoDatosDemostracion()) {
              this.cargarAgresores();
            }
            this.tabErrors = new Set<string>();
            if (esPrimeraAtencion && atencion.casoId) {
              this.casoId = atencion.casoId;
              this.casoSeleccionado.codigoCaso = atencion.codigoCaso;
              this.casoSeleccionado.idEstadoCita = EstadoCitaEnum.ATENDIDA;
              this.discapacidadesModificadas = false;
            }
            if ((esPrimeraAtencion || targetTabIndex === 5) && atencion.id) {
              this.atencionId = atencion.id;
              this.cargarCompromisos(atencion.id);
            }
            let titulo = '¡Guardado exitoso!';
            let mensaje = 'Datos de la pestaña guardados exitosamente.';
            if (esPrimeraAtencion && atencion.codigoCaso) {
              titulo = '¡Caso registrado!';
              mensaje = `Se ha registrado exitosamente el caso con código: ${atencion.codigoCaso}`;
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

  programarSeguimiento(): void {
    const nombre = [this.casoForm.get('primerNombre')?.value, this.casoForm.get('primerApellido')?.value]
      .filter(Boolean).join(' ');
    this.agendamientoSeguimiento.programar(this.casoId, this.casoSeleccionado?.codigoCaso || `CAS-${this.casoId}`, nombre);
  }

  cargarAgresores(): void {
    const idCaso = this.casoId;
    const versionCarga = this.versionCargaSolicitud;
    if (!idCaso) return;
    this.agresoresCargados = false;
    this.registroVbgDatos.obtenerCasoPorId(idCaso).subscribe({
      next: (detalle) => {
        if (versionCarga !== this.versionCargaSolicitud || !this.modoAtencion) return;
        if (!Array.isArray(detalle.agresores)) {
          this.notificacion.error('No fue posible recuperar los presuntos agresores. Intente nuevamente.');
          return;
        }
        this.agresoresRegistrados = detalle.agresores;
        this.agresoresCargados = true;
      },
      error: (error) => this.notificacion.error('No fue posible recuperar los presuntos agresores. Intente nuevamente.', error)
    });
  }

  private cargarCompromisos(idAtencion: number): void {
    if (this.compromisosCargadosPara === idAtencion) return;
    this.compromisosCargadosPara = idAtencion;
    this.registroVbgDatos.listarCompromisos(idAtencion).subscribe({
      next: (datos) => {
        if (this.atencionId !== idAtencion) return;
        this.compromisosPersona = combinarCompromisos(datos, this.compromisosPersona, 'PERSONA');
        this.compromisosProfesional = combinarCompromisos(datos, this.compromisosProfesional, 'PROFESIONAL');
      },
      error: (error) => {
        if (this.atencionId !== idAtencion) return;
        this.compromisosCargadosPara = null;
        this.notificacion.error('No fue posible cargar los compromisos guardados.', error);
      }
    });
  }

  private async construirRegistroAtencionRequest(tabIndex: number): Promise<any> {
    const formRawValue = this.casoForm.getRawValue();
    const {
      tipoServicio,
      lugarEntrevista,
      regimenSalud,
      eps,
      logroAcuerdo,
      consentimientoArchivo,
      sexo,
      etnia,
      identidadSexual,
      orientacionSexual,
      ciudadResidencia,
      direccionResidencia,
      unidadAdministrativa,
      campus,
      unidadAcademica,
      vinculo,
      programa,
      tiempoOcurridoValor,
      tiempoOcurridoUnidad,
      queForma,
      ciudadHechos,
      lugarHechos,
      violenciaGenero,
      direccionLugar,
      observacionesTelefono,
      observacionesCorreo
    } = formRawValue;

    const archivoConsentimientoContenido = consentimientoArchivo instanceof File
      ? await this.solicitudService.convertirArchivoABase64(consentimientoArchivo)
      : undefined;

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
          discapacidades: this.discapacidadesModificadas ? discapacidadesMapped : undefined
        };
      case 1:
        return {
          idCaso: this.casoId,
          idvinculoudea: this.resolverIdMaestro(vinculo, this.catalogoVinculosUdea),
          otrovinculo: this.resolverIdMaestro(vinculo, this.catalogoVinculosUdea) === VinculoUdeAEnum.OTRO_TIPO_DE_VINCULO ? formRawValue.otroVinculo : null,
          idprograma: this.resolverIdMaestro(programa, this.catalogoProgramas),
          idunidadacademica: this.resolverIdMaestro(unidadAcademica, this.catalogoUnidadesAcademicas),
          idunidadadministrativa: this.resolverIdMaestro(unidadAdministrativa, this.catalogoUnidadesAdministrativas),
          idcampus: this.resolverIdMaestro(campus, this.catalogoCampus),
          observacionesTelefono: observacionesTelefono || null,
          observacionesCorreo: observacionesCorreo || null,
          correos: correos.length ? correos : undefined,
          telefonos: telefonos.length ? telefonos : undefined
        };
      case 2:
        return {
          idCaso: this.casoId,
          hechos: hechos.length ? hechos : undefined,
          hacecuantooccurrio: tiempoOcurridoValor ? Number(tiempoOcurridoValor) : 0,
          idtiempoocurridounidad: this.resolverIdMaestro(tiempoOcurridoUnidad, this.catalogoTiemposOcurridoUnidad),
          idformaocurrencia: this.resolverIdMaestro(queForma, this.catalogoFormasOcurrencia),
          ambitoOcurrencia: formRawValue.ambitoOcurrencia,
          ambitoOcurrenciaOtro: formRawValue.ambitoOcurrenciaOtro || null,
          idciudadhechos: ciudadHechos ? Number(ciudadHechos) : null,
          idlugarocurrencia: this.resolverIdMaestro(lugarHechos, this.catalogoLugaresOcurrencia),
          violenciabasadagenero: violenciaGenero === true || violenciaGenero === 'SI',
          hechoviolenciaocurrioactividadesmisionales: this.catalogoActividadesMisionales.some(
            item => item.id === formRawValue.actividadMisional && item.nombre !== 'No aplica'
          ),
          idactivadmisional: formRawValue.actividadMisional || null
        };
      case 3:
        return {
          idCaso: this.casoId,
          modalidadesViolenciaPsicologica: this.psicologicaSel,
          modalidadesViolenciaFisica: this.fisicaSel,
          modalidadesViolenciaSexual: this.sexualSel,
          modalidadesViolenciaInstitucional: this.institucionalSel,
          modalidadesViolenciaEconomica: this.economicaSel,
          modalidadesViolenciaInformatica: this.informaticaSel,
          modalidadesViolenciaPrejuicio: this.prejuicioSel
        };
      case 4:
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
      case 5:
        return {
          casoId: this.casoId,
          idAtencion: this.atencionId,
          idTipoServicio: this.resolverIdMaestro(tipoServicio, this.catalogoTiposServicio),
          idLugarEntrevista: Number(lugarEntrevista),
          archivoConsentimientoNombre: consentimientoArchivo?.name,
          archivoConsentimientoTipo: consentimientoArchivo?.type,
          archivoConsentimientoContenido
        };
      case 6:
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
      case 7:
        const remisionesMapped = this.remisionesRegistrados.map(r => ({
          idTipoRemision: r.idTipoRemision,
          cual: r.cual || null,
          fecha: this.formatearFechaLocalDateTime(r.fecha)
        })).filter(r => r.idTipoRemision !== undefined);

        return {
          idAtencion: this.atencionId || 0,
          archivoConsentimientoNombre: logroAcuerdo === 'SI' ? this.consentimientoAcuerdos?.name : undefined,
          archivoConsentimientoTipo: logroAcuerdo === 'SI' ? this.consentimientoAcuerdos?.type : undefined,
          archivoConsentimientoContenido: logroAcuerdo === 'SI' && this.consentimientoAcuerdos
            ? await this.solicitudService.convertirArchivoABase64(this.consentimientoAcuerdos) : undefined,
          logroAcuerdo: logroAcuerdo === true || logroAcuerdo === 'SI',
          rutas: [
            ...this.rutasInternasSel.map(idRutaActivacion => ({
              idTipoRutaActivacion: 1, idRutaActivacion,
              ...(this.catalogoRutasInternas.find(r => r.id === idRutaActivacion)?.codigo === 'otras-rutas-internas'
                ? { cual: formRawValue.rutaInternaOtraCual || null } : {})
            })),
            ...this.rutasExternasSel.map(idRutaActivacion => ({
              idTipoRutaActivacion: 2, idRutaActivacion,
              ...(this.catalogoRutasExternas.find(r => r.id === idRutaActivacion)?.codigo === 'otras-rutas-externas'
                ? { cual: formRawValue.rutaExternaOtraCual || null } : {})
            }))
          ],
          remisiones: remisionesMapped
        };
      // VBG-07-12: la pestaña «Medidas de protección» se retiró de la UI (ver plantilla).
      // `medidasRegistradas`, `abrirModalMedida` y `eliminarMedida` siguen intactos; solo
      // se retira el `case` de guardado, que ya no es alcanzable por ninguna pestaña visible.
      case 8:
        return {
          idAtencion: this.atencionId || 0,
          narrativos: prepararCompromisos(this.compromisosPersona, this.compromisosProfesional,
            fecha => this.formatearFechaLocalDateTime(fecha))
        };
      case 9:
        return {
          idAtencion: this.atencionId || 0,
          seguimientos: seguimientos
        };
      case 10:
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
