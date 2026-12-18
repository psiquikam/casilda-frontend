import { MensajeErrorPipe } from '../../shared/mensaje-error.pipe';
import { SpybSoloNumerosDirective, SpybSoloLetrasDirective } from '../../shared/spyb-restricciones.directive';
import { Component, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormBuilder, FormGroup, FormGroupDirective, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SpybRegistroService } from '../../services/spyb-registro.service';
import { SpybRemisionesService } from '../../services/spyb-remisiones.service';
import { SolicitudesAcompanamientoSpybComponent } from '../../components/solicitudes-acompanamiento-spyb.component';
import { SpybSolicitudesAcompanamientoStore } from '../../services/spyb-solicitudes-acompanamiento.store';
import { SpybConsecutivoBadgeComponent } from '../../components/spyb-consecutivo-badge.component';
import { ModalNuevaOrdenComponent } from '../../components/modal-nueva-orden.component';
import {
  CATALOGO_CANALES_RECEPCION,
  CATALOGO_ROLES_PERSONA,
  CATALOGO_TIPOS_REGISTRO
} from '../../models/spyb-catalogos';
import {
  ConsultaMedidaActivaResponse,
  RegistroSeguridad
} from '../../models/spyb.models';
import { ListasService, MaestroDto } from '../../../services/listas.service';
import { ControlDocumento, hoyLocal, textoRequerido, validadoresCorreo, validadoresNombre, validadoresTelefono } from '../../shared/spyb-validadores';
import { CrearRegistroSeguridadRequest } from '../../models/spyb-dtos';

import { SpybAvisoDemoComponent } from '../../shared/spyb-aviso-demo.component';
import { mensajeDelServidor } from '../../shared/mensaje-servidor';
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-central-monitoreo',
  standalone: true,
  imports: [
    SpybAvisoDemoComponent,
    MensajeErrorPipe, SpybSoloNumerosDirective, SpybSoloLetrasDirective,
    MatTooltipModule,
    FormsModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatSnackBarModule,
    MatDialogModule,
    MatTableModule,
    DatePipe,
    RouterLink,
    SolicitudesAcompanamientoSpybComponent,
    SpybConsecutivoBadgeComponent
],
  templateUrl: './central-monitoreo.component.html',
  styleUrls: ['./central-monitoreo.component.scss']
})
export class CentralMonitoreoComponent {
  @ViewChild(FormGroupDirective) private formDir?: FormGroupDirective;

  private readonly auth = inject(AuthService);
  private readonly listasService = inject(ListasService);
  private readonly fb = inject(FormBuilder);
  private readonly registroService = inject(SpybRegistroService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly remisiones = inject(SpybRemisionesService);
  protected readonly solicitudesStore = inject(SpybSolicitudesAcompanamientoStore);

  canales = CATALOGO_CANALES_RECEPCION;
  tiposRegistro = CATALOGO_TIPOS_REGISTRO;
  rolesPersona = CATALOGO_ROLES_PERSONA;
  // Catálogos de la plataforma (los mismos que usa el formulario de Equipo de atención).
  campus: MaestroDto[] = [];
  tiposDocumento: MaestroDto[] = [];
  vinculos: MaestroDto[] = [];
  readonly hoy = hoyLocal();

  // Formulario Consulta Medidas
  docConsulta = '';
  readonly regexDocConsulta = /^[0-9]{5,20}$/;
  get docConsultaValido(): boolean {
    return this.regexDocConsulta.test(this.docConsulta.trim());
  }
  consultandoMedidas = false;
  resultadoConsultaMedidas: ConsultaMedidaActivaResponse | null = null;
  haConsultado = false;

  // Formulario Registro Recepción
  formRecepcion: FormGroup = this.fb.group({
    tipoRegistroCodigo: [null, [Validators.required]],
    canalRecepcionCodigo: [null, [Validators.required]],
    fechaHoraHechos: [''],
    campusId: [null, [Validators.required]],
    lugarHechos: ['', textoRequerido(3, 200)],
    descripcionHechos: ['', textoRequerido(10, 2000)],
    observacionesCentral: ['', [Validators.maxLength(2000)]],
    enviarALineaAlma: [false],
    motivoLineaAlma: [''],
    rolPersonaCodigo: [null, [Validators.required]],
    // Datos persona atendida
    tipoIdentificacionId: [null, [Validators.required]],
    numeroDocumento: ['', [Validators.required]],
    primerNombre: ['', validadoresNombre(true)],
    segundoNombre: ['', validadoresNombre(false)],
    primerApellido: ['', validadoresNombre(true)],
    segundoApellido: ['', validadoresNombre(false)],
    telefono: ['', validadoresTelefono],
    correo: ['', validadoresCorreo],
    vinculoUdeAId: [null],
    // Funcionario reportante
    cedulaReportante: ['', [Validators.required]],
    nombreReportante: [this.auth.currentUser?.nombre ?? '', [Validators.required]],
    cargoReportante: ['Operador/a Central de monitoreo'],
    // Consentimiento Ruta Violeta
    lecturaConsentimiento: [false],
    autorizaActivacionRuta: [false]
  });

  /** Número de documento según el tipo elegido (longitud y formato). */
  readonly documento = new ControlDocumento(this.formRecepcion, 'tipoIdentificacionId', 'numeroDocumento', () => this.tiposDocumento);

  private readonly cargaCatalogos = this.listasService.listas$.pipe(takeUntilDestroyed()).subscribe((listas) => {
    this.tiposDocumento = listas.tiposDocumento;
    this.campus = listas.campus;
    this.documento.actualizar();
  });

  private readonly cargaVinculos = this.listasService.obtenerMaestro('vinculos-udea').pipe(takeUntilDestroyed()).subscribe((v) => {
    this.vinculos = v;
  });

  protected readonly pantallas = environment.seguridadPyB.pantallas;

  constructor() {
    // Línea Alma solo recibe el caso si la persona autorizó activar la Ruta Violeta.
    const autoriza = this.formRecepcion.get('autorizaActivacionRuta')!;
    const enviar = this.formRecepcion.get('enviarALineaAlma')!;
    enviar.disable({ emitEvent: false });
    autoriza.valueChanges.subscribe((si: boolean) => {
      if (si) {
        enviar.enable({ emitEvent: false });
      } else {
        enviar.setValue(false);
        enviar.disable({ emitEvent: false });
      }
    });
    // «Enviar a Línea Alma» pide el motivo de la remisión.
    this.formRecepcion.get('enviarALineaAlma')?.valueChanges.subscribe((envia: boolean) => {
      const motivo = this.formRecepcion.get('motivoLineaAlma');
      motivo?.setValidators(envia ? textoRequerido(10, 500) : []);
      if (!envia) motivo?.setValue('');
      motivo?.updateValueAndValidity();
    });
  }

  /** La Central también emite órdenes de acompañamiento, sin partir de una medida ni de una actuación. */
  emitirOrden(): void {
    const ref = this.dialog.open(ModalNuevaOrdenComponent, { width: '650px', data: {} });
    ref.afterClosed().subscribe((res) => {
      if (res) this.snackBar.open(`Orden ${res.codigoOrden} generada con éxito`, 'Aceptar', { duration: 4000 });
    });
  }

  /** Reportes que registró la Central: desde aquí abre el expediente y agrega seguimientos. */
  misReportes: RegistroSeguridad[] = [];
  readonly columnasMisReportes = ['consecutivo', 'fecha', 'persona', 'estado', 'acciones'];

  cargarMisReportes(): void {
    this.registroService.listarRegistros({ propios: 'true' }).subscribe({
      next: (r) => (this.misReportes = r.items),
      error: () => (this.misReportes = [])
    });
  }

  guardandoRegistro = false;
  ultimoRegistroCreado: { consecutivo: string; id: number } | null = null;

  buscarMedidas(): void {
    if (!this.docConsulta.trim()) return;
    this.consultandoMedidas = true;
    this.haConsultado = true;
    this.registroService.consultarMedidaActiva(this.docConsulta.trim()).subscribe({
      next: (resp) => {
        this.resultadoConsultaMedidas = resp;
        this.consultandoMedidas = false;
      },
      error: () => {
        this.consultandoMedidas = false;
        this.snackBar.open('Error al consultar medidas activas', 'Cerrar', { duration: 3000 });
      }
    });
  }

  generarOrdenDesdeMedida(medida: unknown): void {
    const dialogRef = this.dialog.open(ModalNuevaOrdenComponent, {
      width: '650px',
      data: {
        idCaso: (medida as { idCaso: number }).idCaso,
        idMedida: (medida as { idMedida: number }).idMedida
      }
    });
    dialogRef.afterClosed().subscribe((res) => {
      if (res) {
        this.snackBar.open(`Orden ${res.codigoOrden} generada con éxito`, 'Aceptar', { duration: 4000 });
      }
    });
  }

  registrarRecepcion(): void {
    if (this.formRecepcion.invalid) {
      this.formRecepcion.markAllAsTouched();
      return;
    }

    this.guardandoRegistro = true;
    const v = this.formRecepcion.value;
    const req: CrearRegistroSeguridadRequest = {
      tipoRegistroCodigo: v.tipoRegistroCodigo,
      canalRecepcionCodigo: v.canalRecepcionCodigo,
      fechaHoraHechos: v.fechaHoraHechos ? new Date(v.fechaHoraHechos).toISOString() : new Date().toISOString(),
      campusId: v.campusId,
      lugarHechos: v.lugarHechos,
      descripcionHechos: v.descripcionHechos,
      rolPersonaCodigo: v.rolPersonaCodigo,
      persona: {
        tipoIdentificacionId: v.tipoIdentificacionId,
        numeroDocumento: v.numeroDocumento,
        primerNombre: v.primerNombre,
        segundoNombre: v.segundoNombre,
        primerApellido: v.primerApellido,
        segundoApellido: v.segundoApellido,
        nombreCompleto: [v.primerNombre, v.segundoNombre, v.primerApellido, v.segundoApellido]
          .map((p: string) => (p ?? '').trim()).filter(Boolean).join(' '),
        telefono: v.telefono,
        correo: v.correo,
        vinculoUdeAId: v.vinculoUdeAId
      },
      reportante: {
        cedula: v.cedulaReportante,
        nombre: v.nombreReportante,
        cargo: v.cargoReportante
      },
      consentimientoRutaVioleta: {
        lecturaConsentimiento: v.lecturaConsentimiento,
        autorizaActivacionRuta: v.autorizaActivacionRuta,
        funcionarioLectura: v.nombreReportante,
        fechaHora: new Date().toISOString()
      },
      observacionesCentral: (v.observacionesCentral ?? '').trim() || undefined
    };

    this.registroService.crearRegistro(req).subscribe({
      next: (res) => {
        this.guardandoRegistro = false;
        this.ultimoRegistroCreado = { consecutivo: res.consecutivo, id: res.id };
        this.cargarMisReportes();
        this.snackBar.open(`Actuación registrada con consecutivo ${res.consecutivo}`, 'Aceptar', { duration: 5000 });
        if (v.enviarALineaAlma) {
          this.remisiones
            .crearRemision({ idRegistroSeguridad: res.id, destino: 'LINEA_ALMA', motivo: String(v.motivoLineaAlma).trim() })
            .subscribe({
              next: () => this.snackBar.open('El caso se envió a Línea Alma.', 'Aceptar', { duration: 5000 }),
              error: (error) =>
                this.snackBar.open(
                  mensajeDelServidor(error, 'La actuación quedó registrada, pero no se pudo enviar a Línea Alma.'),
                  'Cerrar',
                  { duration: 9000 }
                )
            });
        }
        const valoresIniciales = {
          // Quien registra sigue siendo la misma persona.
          cedulaReportante: v.cedulaReportante,
          nombreReportante: v.nombreReportante,
          cargoReportante: 'Operador/a central de monitoreo',
          lecturaConsentimiento: false,
          autorizaActivacionRuta: false,
          enviarALineaAlma: false
        };
        if (this.formDir) {
          this.formDir.resetForm(valoresIniciales);
        } else {
          this.formRecepcion.reset(valoresIniciales);
        }
      },
      error: (error) => {
        this.guardandoRegistro = false;
        this.snackBar.open(mensajeDelServidor(error, 'No se pudo registrar la actuación.'), 'Cerrar', { duration: 9000 });
      }
    });
  }
}
