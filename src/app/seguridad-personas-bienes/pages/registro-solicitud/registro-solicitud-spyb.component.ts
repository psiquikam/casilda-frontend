import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';
import { MatTableModule } from '@angular/material/table';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ListasService, MaestroDto } from '../../../services/listas.service';
import { PersonaSearchDto, SolicitudAcompanamientoRequest } from '../../../services/solicitud.service';
import { SolicitudSpybRequest, SpybSolicitudService } from '../../services/spyb-solicitud.service';
import { DialogoExitoComponent } from '../../../components/dialog-exito/dialog-exito.component';
import { ModalCorreoComponent } from '../../../components/modal-correo/modal-correo.component';
import { ModalTelefonoComponent } from '../../../components/modal-telefono/modal-telefono.component';
import { ResumenErroresComponent } from '../../../core/a11y/resumen-errores.component';
import { DescripcionCampos, ErrorFormulario, recolectarErrores } from '../../../core/a11y/errores-formulario';
import { NotificacionService } from '../../../core/a11y/notificacion.service';
import {
  documentoEsAlfanumerico,
  fechaNacimientoPasadaValidator,
  limpiarDocumento,
  longitudMaximaDocumento,
  tarjetaIdentidadMenorEdadValidator
} from '../../../core/forms/documento-identidad';
import { DialogoService } from '../../../core/a11y/dialogo.service';
import { AuthService } from '../../../services/auth.service';
import { REGEX_EMAIL, REGEX_TELEFONO } from '../../shared/spyb-validadores';
import {
  CATALOGO_RELACION_REPORTANTE,
  CATALOGO_VINCULO_ROL_REPORTANTE,
  VINCULO_ROL_OTRO
} from '../../models/spyb-catalogos';

export type { SolicitudSpybRequest } from '../../services/spyb-solicitud.service';

@Component({
    selector: 'app-registro-solicitud-spyb',
    imports: [
        CommonModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule,
        MatInputModule, MatSelectModule, MatDatepickerModule, MatNativeDateModule,
        MatButtonModule, MatIconModule, MatSnackBarModule, MatRadioModule,
        MatDialogModule, MatTabsModule, MatProgressSpinnerModule, MatTableModule,
        MatTooltipModule, ResumenErroresComponent
    ],
    templateUrl: './registro-solicitud-spyb.component.html',
    styleUrls: ['./registro-solicitud-spyb.component.scss']
})
/**
 * Registro de solicitud de Seguridad a personas y bienes (analista y central de monitoreo).
 *
 * Es una **copia deliberada** de `FormularioAcompanamientoComponent` (Equipo de Atención), para que cada
 * área evolucione la suya: un arreglo en una **no llega** a la otra. Diferencias: el medio virtual pide
 * canal y contacto del remitente, al enviar se vuelve a la consola del rol y «Limpiar» confirma con
 * `DialogoService`.
 */
export class RegistroSolicitudSpybComponent implements OnInit {
  private readonly notificacion = inject(NotificacionService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private listasService = inject(ListasService);
  private solicitudService = inject(SpybSolicitudService);
  /** Radicación simulada: nada sale hacia el backend (ver `SpybSolicitudService`). */
  readonly simulado = this.solicitudService.simulado;
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private authService = inject(AuthService);
  private dialogo = inject(DialogoService);


  acompanamientoForm!: FormGroup;
  tiposSolicitud: MaestroDto[] = [];
  campusLista: MaestroDto[] = [];
  unidadesAdministrativas: MaestroDto[] = [];
  unidadesAcademicas: MaestroDto[] = [];
  tiposDocumento: MaestroDto[] = [];
  identidadesGenero: MaestroDto[] = [];
  cargos: MaestroDto[] = [];
  readonly relacionesReportante = CATALOGO_RELACION_REPORTANTE;
  readonly vinculosRolReportante = CATALOGO_VINCULO_ROL_REPORTANTE;
  vinculosUniversidad: MaestroDto[] = [];
  vinculosAgresorVictima: MaestroDto[] = [];
  correoRegistrados: any[] = [];
  telefonosRegistrados: any[] = [];
  enviando = false;
  buscandoRemitente = false;
  buscandoSolicitante = false;

  readonly rolesUdeaVictimario: string[] = [
    'Estudiante',
    'Docente',
    'Personal Administrativo',
    'Personal no docente',
    'Personal Directivo',
    'Contratista / Proveedor'
  ];

  readonly REGEX_NUMEROS_IDENTIFICACION = /^[0-9]{5,15}$/;
  readonly REGEX_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

  readonly maxFechaNacimiento: Date = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    d.setHours(23, 59, 59, 999);
    return d;
  })();

  get form(): FormGroup {
    return this.acompanamientoForm;
  }

  archivosEvidencia: { nombre: string; tamano: string; file: File }[] = [];

  constructor() {
    this.listasService.listas$
      .pipe(takeUntilDestroyed())
      .subscribe(data => {
        this.tiposSolicitud = data.tiposSolicitud;
        this.campusLista = data.campus;
        this.unidadesAdministrativas = data.unidadesAdministrativas;
        this.unidadesAcademicas = data.unidadesAcademicas;
        this.tiposDocumento = data.tiposDocumento;
        this.identidadesGenero = data.identidadesGenero;
        this.cargos = data.cargos;
        if (this.acompanamientoForm) {
          this.actualizarValidadoresDocumento('tipoDocumento', 'numeroDocumento', true);
          this.actualizarValidadoresDocumento('remitenteTipoDocumento', 'remitenteNumeroDocumento', false);
        }
      });

    this.listasService.obtenerMaestro('vinculos-udea')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (vinculos) => { this.vinculosUniversidad = vinculos; },
        error: () => { this.vinculosUniversidad = []; }
      });

    this.listasService.obtenerMaestro('vinculos-agresor-victima')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (vinculos) => { this.vinculosAgresorVictima = vinculos; },
        error: () => { this.vinculosAgresorVictima = []; }
      });
  }

  ngOnInit(): void {
    this.initForm();
    this.setupConditionalValidation();
  }

  /** En una solicitud indirecta, quien reporta debe dejar correo o teléfono: falla si ambos están vacíos. */
  private contactoRemitenteRequerido(otro: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const form = control.parent;
      if (form?.get('tipoReporte')?.value !== 'indirecta') return null;
      const propio = String(control.value ?? '').trim();
      const ajeno = String(form.get(otro)?.value ?? '').trim();
      return propio || ajeno ? null : { required: true };
    };
  }

  initForm(): void {
    this.acompanamientoForm = this.fb.group({
      tipoReporte: ['', Validators.required],
      medioSolicitud: [null, Validators.required],
      canalVirtual: [null],
      contactoVirtualCorreo: ['', [Validators.email, Validators.maxLength(150)]],
      contactoVirtualTelefono: ['', Validators.pattern(REGEX_TELEFONO)],

      remitentePrimerNombre: [''],
      remitenteSegundoNombre: [''],
      remitentePrimerApellido: [''],
      remitenteSegundoApellido: [''],
      remitenteVinculoRol: [null],
      remitenteVinculoRolOtro: [''],
      remitenteRelaciones: [[]],
      remitenteCampus: [null],
      remitenteCorreo: ['', [Validators.maxLength(100), Validators.pattern(REGEX_EMAIL), this.contactoRemitenteRequerido('remitenteTelefono')]],
      remitenteTelefono: ['', [Validators.pattern(REGEX_TELEFONO), this.contactoRemitenteRequerido('remitenteCorreo')]],
      remitenteUnidadAdministrativa: [null],
      remitenteUnidadAcademica: [null],
      remitenteTipoDocumento: [null],
      remitenteNumeroDocumento: ['', [Validators.maxLength(20), Validators.pattern('^[0-9A-Za-z]*$')]],

      tipoDocumento: [null, [
        Validators.required,
        tarjetaIdentidadMenorEdadValidator(
          () => this.acompanamientoForm?.get('fechaNacimiento')?.value,
          () => this.tiposDocumento
        )
      ]],
      numeroDocumento: ['', [Validators.required, Validators.maxLength(20), Validators.pattern('^[0-9A-Za-z]+$')]],
      fechaNacimiento: [null, fechaNacimientoPasadaValidator],
      primerNombre: ['', Validators.required],
      segundoNombre: [''],
      primerApellido: ['', Validators.required],
      segundoApellido: [''],
      identidadGenero: [null, Validators.required],
      vinculoUniversidad: [null],
      correos: [[], Validators.required],
      telefonos: [[]],
      observacionesTelefono: [''],
      observacionesCorreo: [''],

      // Paso 3: Hechos (El Caso)
      tipoLugar: [null],
      sedeCampus: [''],
      facultad: [''],
      bloque: [''],
      espacio: [''],
      lugarDetalleExterno: [''],
      descripcionHechos: ['', Validators.required],

      // Paso 4: Presunto agresor (Victimario)
      agresorIdentificacion: ['', [Validators.pattern(this.REGEX_NUMEROS_IDENTIFICACION)]],
      agresorPrimerNombre: ['', [Validators.pattern(this.REGEX_LETRAS)]],
      agresorSegundoNombre: ['', [Validators.pattern(this.REGEX_LETRAS)]],
      agresorPrimerApellido: ['', [Validators.pattern(this.REGEX_LETRAS)]],
      agresorSegundoApellido: ['', [Validators.pattern(this.REGEX_LETRAS)]],
      agresorVinculoUniversidad: [''],
      agresorOtroVinculoUniversidad: [''],
      agresorVinculoVictima: [''],
      agresorOtroVinculoVictima: [''],
      agresorCorreo: [''],
      agresorRemitirUad: ['no']
    });
  }

  get pideDatosCanalVirtual(): boolean {
    return this.acompanamientoForm.get('medioSolicitud')?.value === 'virtual';
  }

  setupConditionalValidation(): void {
    this.acompanamientoForm.get('medioSolicitud')?.valueChanges.subscribe(() => {
      const canal = this.acompanamientoForm.get('canalVirtual');
      if (this.pideDatosCanalVirtual) {
        canal?.setValidators(Validators.required);
      } else {
        canal?.clearValidators();
        // Lo escrito para un medio virtual no puede quedar oculto ni viajar con otro medio.
        this.acompanamientoForm.patchValue({ canalVirtual: null, contactoVirtualCorreo: '', contactoVirtualTelefono: '' });
      }
      canal?.updateValueAndValidity();
    });

    this.acompanamientoForm.get('tipoDocumento')?.valueChanges.subscribe(() => {
      this.actualizarValidadoresDocumento('tipoDocumento', 'numeroDocumento', true);
    });
    this.acompanamientoForm.get('fechaNacimiento')?.valueChanges.subscribe(() => {
      this.acompanamientoForm.get('tipoDocumento')?.updateValueAndValidity({ emitEvent: false });
    });
    this.acompanamientoForm.get('remitenteTipoDocumento')?.valueChanges.subscribe(() => {
      this.actualizarValidadoresDocumento('remitenteTipoDocumento', 'remitenteNumeroDocumento', false);
    });

    // Quien reporta debe dejar al menos un medio de contacto: correo o teléfono.
    const contactoRemitente = ['remitenteCorreo', 'remitenteTelefono'];
    contactoRemitente.forEach((campo, i) => {
      this.acompanamientoForm.get(campo)?.valueChanges.subscribe(() => {
        this.acompanamientoForm.get(contactoRemitente[1 - i])?.updateValueAndValidity({ emitEvent: false });
      });
    });

    this.acompanamientoForm.get('tipoReporte')?.valueChanges.subscribe(tipo => {
      if (tipo !== 'indirecta') {
        contactoRemitente.forEach(c => this.acompanamientoForm.get(c)?.setValue(''));
      }
      contactoRemitente.forEach(c => this.acompanamientoForm.get(c)?.updateValueAndValidity({ emitEvent: false }));
      const remitenteFields = [
        'remitentePrimerNombre', 'remitentePrimerApellido',
        'remitenteVinculoRol', 'remitenteRelaciones', 'remitenteCampus', 'remitenteUnidadAdministrativa', 'remitenteUnidadAcademica'
      ];

      remitenteFields.forEach(f => {
        const control = this.acompanamientoForm.get(f);
        if (tipo === 'indirecta') {
          control?.setValidators([Validators.required]);
        } else {
          control?.clearValidators();
          control?.setValue(f === 'remitenteRelaciones' ? [] : ['remitenteVinculoRol', 'remitenteCampus', 'remitenteUnidadAdministrativa', 'remitenteUnidadAcademica'].includes(f) ? null : '');
        }
        control?.updateValueAndValidity();
      });
    });

    this.acompanamientoForm.get('remitenteVinculoRol')?.valueChanges.subscribe(() => {
      const otro = this.acompanamientoForm.get('remitenteVinculoRolOtro');
      if (this.esOtroVinculoRolReportante) {
        otro?.setValidators([Validators.required, Validators.maxLength(100)]);
      } else {
        otro?.clearValidators();
        otro?.setValue('');
      }
      otro?.updateValueAndValidity();
    });

    this.acompanamientoForm.get('agresorVinculoUniversidad')?.valueChanges.subscribe(() => {
      if (!this.esVictimarioUdea) {
        this.acompanamientoForm.get('agresorRemitirUad')?.setValue('no');
      }
    });
  }

  get esOtroVinculoRolReportante(): boolean {
    return this.acompanamientoForm?.get('remitenteVinculoRol')?.value === VINCULO_ROL_OTRO;
  }

  get maxLongitudDocumentoSolicitante(): number {
    return longitudMaximaDocumento(this.acompanamientoForm?.get('tipoDocumento')?.value, this.tiposDocumento);
  }

  get maxLongitudDocumentoRemitente(): number {
    return longitudMaximaDocumento(this.acompanamientoForm?.get('remitenteTipoDocumento')?.value, this.tiposDocumento);
  }

  formatoDocumento(event: Event, controlNombre: 'numeroDocumento' | 'remitenteNumeroDocumento', tipoControlNombre: 'tipoDocumento' | 'remitenteTipoDocumento'): void {
    const input = event.target as HTMLInputElement;
    const tipo = this.acompanamientoForm.get(tipoControlNombre)?.value;
    const limpio = limpiarDocumento(input.value, tipo, this.tiposDocumento);
    input.value = limpio;
    this.acompanamientoForm.get(controlNombre)?.setValue(limpio, { emitEvent: false });
  }

  private actualizarValidadoresDocumento(
    tipoControlNombre: 'tipoDocumento' | 'remitenteTipoDocumento',
    documentoControlNombre: 'numeroDocumento' | 'remitenteNumeroDocumento',
    requerido: boolean
  ): void {
    const tipo = this.acompanamientoForm.get(tipoControlNombre)?.value;
    const documento = this.acompanamientoForm.get(documentoControlNombre);
    const validators = [
      Validators.maxLength(longitudMaximaDocumento(tipo, this.tiposDocumento)),
      Validators.pattern(documentoEsAlfanumerico(tipo, this.tiposDocumento) ? '^[0-9A-Za-z]*$' : '^[0-9]*$')
    ];
    if (requerido) validators.unshift(Validators.required);
    documento?.setValidators(validators);

    const valorLimpio = limpiarDocumento(String(documento?.value ?? ''), tipo, this.tiposDocumento);
    if (valorLimpio !== documento?.value) documento?.setValue(valorLimpio, { emitEvent: false });
    documento?.updateValueAndValidity({ emitEvent: false });
  }

  buscarRemitente(event?: Event): void {
    event?.preventDefault();

    const tipoDocumentoId = this.acompanamientoForm.get('remitenteTipoDocumento')?.value;
    const documento = this.acompanamientoForm.get('remitenteNumeroDocumento')?.value?.trim();

    if (!tipoDocumentoId) {
      this.snackBar.open('Seleccione el tipo de documento del remitente.', 'Cerrar', { duration: 3000 });
      return;
    }

    if (!documento) {
      this.snackBar.open('Ingrese el número de documento del remitente.', 'Cerrar', { duration: 3000 });
      return;
    }

    this.buscandoRemitente = true;
    this.solicitudService.buscarPersonaPorDocumento(Number(tipoDocumentoId), documento).subscribe({
      next: (res: PersonaSearchDto) => {
        this.buscandoRemitente = false;
        this.acompanamientoForm.patchValue({
          remitentePrimerNombre: res.primerNombre ?? '',
          remitenteSegundoNombre: res.segundoNombre ?? '',
          remitentePrimerApellido: res.primerApellido ?? '',
          remitenteSegundoApellido: res.segundoApellido ?? '',
          remitenteTipoDocumento: res.tipoDocumentoId ?? null
        });
      },
      error: (err) => {
        this.buscandoRemitente = false;
        const mensaje = err?.error?.message || 'No se encontró ningún funcionario con ese documento.';
        this.snackBar.open(mensaje, 'Cerrar', { duration: 5000 });
      }
    });
  }

  buscarSolicitante(event?: Event): void {
    event?.preventDefault();

    const tipoDocumentoId = this.acompanamientoForm.get('tipoDocumento')?.value;
    const documento = this.acompanamientoForm.get('numeroDocumento')?.value?.trim();

    if (!tipoDocumentoId) {
      this.snackBar.open('Seleccione el tipo de documento del solicitante.', 'Cerrar', { duration: 3000 });
      return;
    }

    if (!documento) {
      this.snackBar.open('Ingrese el número de documento del solicitante.', 'Cerrar', { duration: 3000 });
      return;
    }

    this.buscandoSolicitante = true;
    this.solicitudService.buscarPersonaPorDocumento(Number(tipoDocumentoId), documento).subscribe({
      next: (res: PersonaSearchDto) => {
        this.buscandoSolicitante = false;
        this.acompanamientoForm.patchValue({
          tipoDocumento: res.tipoDocumentoId ?? tipoDocumentoId,
          numeroDocumento: res.numeroDocumento ?? documento,
          fechaNacimiento: this.toDateControlValue(res.fechaNacimiento),
          primerNombre: res.primerNombre ?? '',
          segundoNombre: res.segundoNombre ?? '',
          primerApellido: res.primerApellido ?? '',
          segundoApellido: res.segundoApellido ?? ''
        });
        this.correoRegistrados = (res.correos ?? []).map(c => ({
          tipoId: c.tipoId,
          tipo: c.tipo ?? '',
          correo: c.correo,
          descripcion: c.descripcion ?? ''
        }));
        this.telefonosRegistrados = (res.telefonos ?? []).map(t => ({
          tipoId: t.tipoId,
          tipo: t.tipo ?? '',
          telefono: t.telefono,
          descripcion: t.descripcion ?? ''
        }));
        this.actualizarContactosEnFormulario();
      },
      error: (err) => {
        this.buscandoSolicitante = false;
        const mensaje = err?.error?.message || 'No se encontró solicitante con ese documento.';
        this.snackBar.open(mensaje, 'Cerrar', { duration: 5000 });
      }
    });
  }

  abrirModalCorreo(): void {
    const dialogRef = this.dialog.open(ModalCorreoComponent, { width: '800px' });
    dialogRef.afterClosed().subscribe(res => {
      if (res) {
        this.correoRegistrados = [...this.correoRegistrados, res];
        this.actualizarContactosEnFormulario();
      }
    });
  }

  abrirModalTelefono(): void {
    const dialogRef = this.dialog.open(ModalTelefonoComponent, { width: '800px' });
    dialogRef.afterClosed().subscribe(res => {
      if (res) {
        this.telefonosRegistrados = [...this.telefonosRegistrados, res];
        this.actualizarContactosEnFormulario();
      }
    });
  }

  eliminarCorreo(i: number): void {
    this.correoRegistrados = this.correoRegistrados.filter((_, idx) => idx !== i);
    this.actualizarContactosEnFormulario();
  }

  eliminarTelefono(i: number): void {
    this.telefonosRegistrados = this.telefonosRegistrados.filter((_, idx) => idx !== i);
    this.actualizarContactosEnFormulario();
  }

  private actualizarContactosEnFormulario(): void {
    this.acompanamientoForm.patchValue({
      correos: this.correoRegistrados,
      telefonos: this.telefonosRegistrados
    });
    this.acompanamientoForm.get('correos')?.updateValueAndValidity();
    this.acompanamientoForm.get('telefonos')?.updateValueAndValidity();
  }

  private toDateControlValue(value?: string | null): Date | null {
    if (!value) return null;
    return new Date(`${value}T00:00:00`);
  }

  private formatDate(date: Date | null): string | null {
    if (!date) return null;
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${day}/${month}/${year}`;
  }

  onArchivosSeleccionados(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      for (const file of Array.from(input.files)) {
        const tamanoFormateado = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
        this.archivosEvidencia.push({
          nombre: file.name,
          tamano: tamanoFormateado,
          file
        });
      }
      input.value = '';
    }
  }

  eliminarArchivo(index: number): void {
    this.archivosEvidencia.splice(index, 1);
  }

  get esVictimarioUdea(): boolean {
    const vinculoId = Number(this.acompanamientoForm?.get('agresorVinculoUniversidad')?.value);
    const vinculo = this.vinculosUniversidad.find(item => item.id === vinculoId)?.nombre;
    if (!vinculo) {
      return false;
    }
    return this.rolesUdeaVictimario.some(r => vinculo.toLowerCase().includes(r.toLowerCase())) ||
           vinculo.includes('Estudiante') ||
           vinculo.includes('Docente') ||
           vinculo.includes('Personal no docente') ||
           vinculo.includes('Personal Administrativo') ||
           vinculo.includes('Personal Directivo') ||
           vinculo.includes('Contratista');
  }

  get esOtroVinculoAgresorUniversidad(): boolean {
    const vinculoId = Number(this.acompanamientoForm?.get('agresorVinculoUniversidad')?.value);
    return this.vinculosUniversidad.find(item => item.id === vinculoId)?.nombre.trim().toLowerCase() === 'otro';
  }

  get esOtroVinculoAgresorVictima(): boolean {
    const vinculoId = Number(this.acompanamientoForm?.get('agresorVinculoVictima')?.value);
    return this.vinculosAgresorVictima.find(item => item.id === vinculoId)?.nombre.trim().toLowerCase() === 'otro';
  }

  /** Errores del envío para el resumen enfocable (WCAG 3.3.1); pestaña activa del formulario. */
  erroresEnvio: ErrorFormulario[] = [];
  tabSeleccionada = 0;

  private readonly camposEnvio: DescripcionCampos = {
    tipoReporte: { etiqueta: 'Tipo de solicitud', mensajes: { required: 'Indica si la solicitud es directa o indirecta.' } },
    medioSolicitud: { etiqueta: 'Medio de la solicitud', mensajes: { required: 'Indica si llegó de forma presencial o virtual.' } },
    canalVirtual: { etiqueta: 'Canal virtual', mensajes: { required: 'Indique si llegó por correo o por WhatsApp.' } },
    contactoVirtualCorreo: { etiqueta: 'Correo del remitente', mensajes: { email: 'Verifique que el correo tenga el formato nombre@dominio.com.' } },
    contactoVirtualTelefono: { etiqueta: 'Teléfono del remitente', mensajes: { pattern: 'Escriba solo números (de 7 a 12 dígitos).' } },
    remitentePrimerNombre: { etiqueta: 'Primer nombre del remitente' },
    remitentePrimerApellido: { etiqueta: 'Primer apellido del remitente' },
    remitenteVinculoRol: { etiqueta: 'Vínculo o rol institucional del reportante' },
    remitenteVinculoRolOtro: { etiqueta: '¿Cuál vínculo o rol?' },
    remitenteRelaciones: { etiqueta: 'Relación del reportante con la situación', mensajes: { required: 'Elija al menos una relación.' } },
    remitenteCampus: { etiqueta: 'Campus del remitente' },
    remitenteCorreo: { etiqueta: 'Correo de quien reporta', mensajes: { required: 'Escriba un correo o un teléfono de quien reporta.', pattern: 'Escriba un correo válido.' } },
    remitenteTelefono: { etiqueta: 'Teléfono de quien reporta', mensajes: { required: 'Escriba un teléfono o un correo de quien reporta.', pattern: 'Use solo números (7 a 12 dígitos).' } },
    remitenteUnidadAdministrativa: { etiqueta: 'Unidad administrativa del remitente' },
    remitenteUnidadAcademica: { etiqueta: 'Unidad académica del remitente' },
    tipoDocumento: { etiqueta: 'Tipo de documento del solicitante' },
    numeroDocumento: { etiqueta: 'Número de documento del solicitante', mensajes: { pattern: 'Ingrese únicamente números, sin puntos ni espacios.' } },
    fechaNacimiento: { etiqueta: 'Fecha de nacimiento del solicitante' },
    primerNombre: { etiqueta: 'Primer nombre del solicitante' },
    primerApellido: { etiqueta: 'Primer apellido del solicitante' },
    identidadGenero: { etiqueta: 'Identidad de género del solicitante' },
    correos: { etiqueta: 'Correo electrónico del solicitante', mensajes: { required: 'Agregue al menos un correo electrónico.' } },
    descripcionHechos: { etiqueta: 'Descripción de los hechos', mensajes: { required: 'Describa los hechos para continuar.' } },
    agresorIdentificacion: { etiqueta: 'Identificación del presunto agresor', mensajes: { pattern: 'Solo números (entre 5 y 15 dígitos).' } },
    agresorPrimerNombre: { etiqueta: 'Primer nombre del presunto agresor', mensajes: { pattern: 'Solo debe contener letras.' } },
    agresorSegundoNombre: { etiqueta: 'Segundo nombre del presunto agresor', mensajes: { pattern: 'Solo debe contener letras.' } },
    agresorPrimerApellido: { etiqueta: 'Primer apellido del presunto agresor', mensajes: { pattern: 'Solo debe contener letras.' } },
    agresorSegundoApellido: { etiqueta: 'Segundo apellido del presunto agresor', mensajes: { pattern: 'Solo debe contener letras.' } }
  };

  /** Muestra la pestaña que contiene el campo antes de que el resumen lo enfoque. */
  revelarCampo(id: string): void {
    if (this.acompanamientoForm.get('tipoReporte')?.value !== 'indirecta') return;
    this.tabSeleccionada = id.startsWith('acomp-remitente') ? 0 : 1;
  }

  enviarSolicitud(): void {
    if (this.acompanamientoForm.invalid) {
      this.acompanamientoForm.markAllAsTouched();
      // Nueva referencia en cada intento para que el resumen recupere el foco.
      this.erroresEnvio = recolectarErrores(this.acompanamientoForm, this.camposEnvio, 'acomp');
      return;
    }
    this.erroresEnvio = [];

    const fv = this.acompanamientoForm.value;
    const tipoReporte = fv.tipoReporte as 'directa' | 'indirecta';

    // tipoSolicitudId: 1 = Solicitud Directa, 2 = Solicitud Indirecta
    const tipoSolicitudId = tipoReporte === 'directa' ? 1 : 2;

    // medioSolicitudId: 1 = Presencial, 2 = Virtual
    const medioSolicitudId = fv.medioSolicitud === 'presencial' ? 1 : 2;

    // Mapear todos los correos y teléfonos registrados en los modales
    const correos = this.correoRegistrados
      .filter(c => c.correo)
      .map(c => ({
        tipoId: c.tipoId as number,
        correo: String(c.correo).trim()
      }));

    const telefonos = this.telefonosRegistrados
      .filter(t => t.telefono)
      .map(t => ({
        tipoId: t.tipoId as number,
        telefono: String(t.telefono).trim()
      }));

    const nombreAgresorCompleto = [
      fv.agresorPrimerNombre,
      fv.agresorSegundoNombre,
      fv.agresorPrimerApellido,
      fv.agresorSegundoApellido
    ].filter(Boolean).join(' ').trim();

    const vinculoAgresorUniversidad = this.vinculosUniversidad.find(
      vinculo => vinculo.id === Number(fv.agresorVinculoUniversidad)
    );
    const vinculoAgresorVictima = this.vinculosAgresorVictima.find(
      vinculo => vinculo.id === Number(fv.agresorVinculoVictima)
    );
    const agresorVinculoUdeaNombre = this.esOtroVinculoAgresorUniversidad
      ? fv.agresorOtroVinculoUniversidad?.trim() || vinculoAgresorUniversidad?.nombre || null
      : vinculoAgresorUniversidad?.nombre || null;
    const agresorVinculoVictimaNombre = this.esOtroVinculoAgresorVictima
      ? fv.agresorOtroVinculoVictima?.trim() || vinculoAgresorVictima?.nombre || null
      : vinculoAgresorVictima?.nombre || null;
    const hayDatosAgresor = Boolean(
      fv.agresorIdentificacion?.trim() ||
      nombreAgresorCompleto ||
      fv.agresorVinculoUniversidad ||
      fv.agresorVinculoVictima ||
      fv.agresorCorreo?.trim()
    );

    const lugarCompleto = fv.tipoLugar === 'interno'
      ? [fv.sedeCampus, fv.facultad, fv.bloque, fv.espacio].filter(Boolean).join(' - ') || null
      : fv.tipoLugar === 'externo'
        ? fv.lugarDetalleExterno?.trim() || null
        : null;

    const datosCaso = {
      tipoLugar: fv.tipoLugar,
      sedeCampus: fv.sedeCampus,
      facultad: fv.facultad,
      bloque: fv.bloque,
      espacio: fv.espacio,
      lugarDetalleExterno: fv.lugarDetalleExterno,
      lugarOcurrencia: lugarCompleto,
      descripcionHechos: fv.descripcionHechos || 'No se registró descripción detallada.',
      vinculoUniversidadId: fv.vinculoUniversidad,
      agresorIdentificacion: fv.agresorIdentificacion,
      agresorNombre: nombreAgresorCompleto || null,
      agresorVinculoUdeaId: fv.agresorVinculoUniversidad || null,
      agresorVinculoUdea: agresorVinculoUdeaNombre,
      agresorOtroVinculoUdea: this.esOtroVinculoAgresorUniversidad ? fv.agresorOtroVinculoUniversidad?.trim() || null : null,
      agresorVinculoVictimaId: fv.agresorVinculoVictima || null,
      agresorVinculoVictima: agresorVinculoVictimaNombre,
      agresorOtroVinculoVictima: this.esOtroVinculoAgresorVictima ? fv.agresorOtroVinculoVictima?.trim() || null : null,
      agresorCorreo: fv.agresorCorreo,
      agresorRemitirUad: hayDatosAgresor ? fv.agresorRemitirUad : null,
      evidenciasResumen: this.archivosEvidencia.length ? `${this.archivosEvidencia.length} archivo(s) adjunto(s)` : 'Sin archivos adjuntos'
    };

    const payload: SolicitudSpybRequest = {
      tipoSolicitudId,
      medioSolicitudId,
      ...(this.pideDatosCanalVirtual
        ? {
            canalVirtual: fv.canalVirtual,
            contactoVirtualCorreo: fv.contactoVirtualCorreo?.trim() || null,
            contactoVirtualTelefono: fv.contactoVirtualTelefono?.trim() || null
          }
        : {}),
      observacionesTelefono: fv.observacionesTelefono || null,
      observacionesCorreo: fv.observacionesCorreo || null,
      datosSolicitante: {
        primerNombre: fv.primerNombre,
        segundoNombre: fv.segundoNombre || null,
        primerApellido: fv.primerApellido,
        segundoApellido: fv.segundoApellido || null,
        tipoDocumentoId: fv.tipoDocumento,
        numeroDocumento: fv.numeroDocumento,
        fechaNacimiento: this.formatDate(fv.fechaNacimiento),
        identidadGeneroId: fv.identidadGenero,
        vinculoUniversidadId: fv.vinculoUniversidad ?? null,
        correos,
        telefonos
      },
      datosRemitente: tipoReporte === 'indirecta' ? {
        primerNombre: fv.remitentePrimerNombre,
        segundoNombre: fv.remitenteSegundoNombre || null,
        primerApellido: fv.remitentePrimerApellido,
        segundoApellido: fv.remitenteSegundoApellido || null,
        tipoDocumentoId: fv.remitenteTipoDocumento ?? null,
        numeroDocumento: fv.remitenteNumeroDocumento || null,
        vinculoRolInstitucional: fv.remitenteVinculoRol,
        vinculoRolInstitucionalOtro: this.esOtroVinculoRolReportante ? fv.remitenteVinculoRolOtro?.trim() || null : null,
        relacionesConLaSituacion: fv.remitenteRelaciones ?? [],
        correo: fv.remitenteCorreo?.trim() || null,
        telefono: fv.remitenteTelefono?.trim() || null,
        campusId: fv.remitenteCampus,
        unidadAdministrativaId: fv.remitenteUnidadAdministrativa,
        unidadAcademicaId: fv.remitenteUnidadAcademica
      } : null,
      descripcionHechos: fv.descripcionHechos || null,
      lugarOcurrencia: lugarCompleto,
      agresorIdentificacion: fv.agresorIdentificacion || null,
      agresorNombre: nombreAgresorCompleto || null,
      agresorVinculoUdeaId: fv.agresorVinculoUniversidad || null,
      agresorVinculoUdea: agresorVinculoUdeaNombre,
      agresorOtroVinculoUdea: this.esOtroVinculoAgresorUniversidad ? fv.agresorOtroVinculoUniversidad?.trim() || null : null,
      agresorVinculoVictimaId: fv.agresorVinculoVictima || null,
      agresorVinculoVictima: agresorVinculoVictimaNombre,
      agresorOtroVinculoVictima: this.esOtroVinculoAgresorVictima ? fv.agresorOtroVinculoVictima?.trim() || null : null,
      agresorCorreo: fv.agresorCorreo?.trim() || null,
      agresorRemitirUad: hayDatosAgresor ? fv.agresorRemitirUad || null : null,
      evidenciasResumen: this.archivosEvidencia.length ? `${this.archivosEvidencia.length} archivo(s) adjunto(s)` : null,
      datosCaso
    };

    this.enviando = true;
    const archivos = this.archivosEvidencia.map((evidencia) => evidencia.file);
    this.solicitudService.crearAcompanamiento(payload).pipe(
      switchMap((resp) => {
        if (!resp?.id || archivos.length === 0) {
          return of({ resp, errorEvidencias: null });
        }
        return this.solicitudService.subirEvidencias(resp.id, archivos).pipe(
          map(() => ({ resp, errorEvidencias: null })),
          catchError((errorEvidencias) => of({ resp, errorEvidencias }))
        );
      })
    ).subscribe({
      next: ({ resp, errorEvidencias }) => {
        this.enviando = false;
        try {
          // En la demostración no se guarda nada: los `id` simulados se cruzarían con solicitudes reales.
          if (resp?.id && !this.simulado) {
            localStorage.setItem(`casilda_caso_${resp.id}`, JSON.stringify(datosCaso));
          }
          if (resp?.codigo && !this.simulado) {
            localStorage.setItem(`casilda_caso_${resp.codigo}`, JSON.stringify(datosCaso));
          }
          if (fv.numeroDocumento && !this.simulado) {
            localStorage.setItem(`casilda_doc_${fv.numeroDocumento}`, JSON.stringify(datosCaso));
          }
        } catch {
          // Si el almacenamiento local no está disponible, continuar sin error
        }

        if (errorEvidencias) {
          this.notificacion.error(
            'La solicitud se creó, pero no fue posible adjuntar las evidencias. Puede agregarlas al editar la solicitud.',
            errorEvidencias
          );
        }

        const dialogRef = this.dialog.open(DialogoExitoComponent, {
          width: '400px',
          data: {
            titulo: '¡Solicitud creada!',
            mensaje: this.simulado
              ? this.resumenSimulado(resp.codigo, payload)
              : errorEvidencias
              ? 'El requerimiento fue registrado, pero las evidencias no pudieron adjuntarse.'
              : 'El requerimiento ha sido registrado en el sistema.',
          }
        });
        dialogRef.afterClosed().subscribe(() => {
          this.router.navigate([this.rutaTrasEnvio()]);
        });
        this.acompanamientoForm.reset({
          tipoLugar: null,
          correos: [],
          telefonos: [],
          agresorRemitirUad: 'no'
        });
        this.correoRegistrados = [];
        this.telefonosRegistrados = [];
        this.archivosEvidencia = [];
      },
      error: (error) => {
        this.enviando = false;
        this.notificacion.error('No fue posible enviar la solicitud. Los datos siguen en el formulario; intente de nuevo.', error);
        const msg = error?.error?.message || 'Error al enviar la solicitud. Intente de nuevo.';
        this.snackBar.open(msg, 'Cerrar', { duration: 5000 });
      }
    });
  }

  /** Lo que el cliente necesita ver para comprobar la prueba: no hay dónde consultar después una solicitud simulada. */
  private resumenSimulado(codigo: string, solicitud: SolicitudSpybRequest): string {
    const partes = [`Solicitud ${codigo} registrada en la demostración (no se envió al sistema real).`];
    if (solicitud.canalVirtual) {
      partes.push(`Canal: ${solicitud.canalVirtual === 'CORREO' ? 'correo electrónico' : 'WhatsApp'}.`);
      if (solicitud.contactoVirtualCorreo) partes.push(`Correo del remitente: ${solicitud.contactoVirtualCorreo}.`);
      if (solicitud.contactoVirtualTelefono) partes.push(`Teléfono del remitente: ${solicitud.contactoVirtualTelefono}.`);
    }
    return partes.join(' ');
  }

  /** Los roles de SPyB no entran a la bandeja de reparto: cada uno vuelve a su propia consola. */
  private rutaTrasEnvio(): string {
    return this.authService.isSpbCentral() ? '/seguridad/central' : '/seguridad/bandeja';
  }

  cancelar(): void {
    this.dialogo.confirmar({
      titulo: '¿Limpiar el formulario?',
      mensaje: 'Se borrarán todos los campos diligenciados.',
      textoConfirmar: 'Limpiar'
    }).subscribe(confirmado => {
      if (!confirmado) return;
      this.acompanamientoForm.reset({
        tipoLugar: null,
        correos: [],
        telefonos: [],
        agresorRemitirUad: 'no'
      });
      this.correoRegistrados = [];
      this.telefonosRegistrados = [];
      this.archivosEvidencia = [];
    });
  }
}
