import { MensajeErrorPipe } from '../../shared/mensaje-error.pipe';
import { SpybSoloNumerosDirective, SpybSoloLetrasDirective } from '../../shared/spyb-restricciones.directive';
import { Component, ViewChild, inject } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';

import { FormBuilder, FormGroup, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SpybRegistroService } from '../../services/spyb-registro.service';
import { SpybConsecutivoBadgeComponent } from '../../components/spyb-consecutivo-badge.component';
import {
  CATALOGO_ROLES_PERSONA,
  CATALOGO_TIPOS_EVIDENCIA,
  CATALOGO_TIPOS_REGISTRO,
  OPCIONES_CAMARAS,
  OPCIONES_SI_NO_NA
} from '../../models/spyb-catalogos';
import { ContrapartesSpybComponent } from '../../components/contrapartes-spyb.component';
import { construirContrapartes, crearGrupoContrapartes } from '../../shared/contrapartes';
import { ListasService, MaestroDto } from '../../../services/listas.service';
import { ControlDocumento, fechaNoFutura, hoyLocal, textoRequerido, validadoresCedula, validadoresNombre, validadoresTelefono } from '../../shared/spyb-validadores';
import { CrearRegistroSeguridadRequest } from '../../models/spyb-dtos';

import { SpybAvisoDemoComponent } from '../../shared/spyb-aviso-demo.component';
import { mensajeDelServidor } from '../../shared/mensaje-servidor';

@Component({
  selector: 'app-reporte-novedad-vigilante',
  standalone: true,
  imports: [
    SpybAvisoDemoComponent,
    MensajeErrorPipe, SpybSoloNumerosDirective, SpybSoloLetrasDirective,
    MatTooltipModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatRadioModule,
    MatCheckboxModule,
    DatePipe,
    DecimalPipe,
    ContrapartesSpybComponent,
    SpybConsecutivoBadgeComponent
],
  templateUrl: './reporte-novedad-vigilante.component.html',
  styleUrls: ['./reporte-novedad-vigilante.component.scss']
})
export class ReporteNovedadVigilanteComponent {
  @ViewChild(FormGroupDirective) private formDir?: FormGroupDirective;

  private readonly listasService = inject(ListasService);
  private readonly fb = inject(FormBuilder);
  private readonly registroService = inject(SpybRegistroService);
  private readonly snackBar = inject(MatSnackBar);

  tiposRegistro = CATALOGO_TIPOS_REGISTRO;
  rolesPersona = CATALOGO_ROLES_PERSONA;
  // Catálogos de la plataforma (los mismos que usa el formulario de Equipo de atención).
  campus: MaestroDto[] = [];
  tiposDocumento: MaestroDto[] = [];

  readonly opcionesSiNoNa = OPCIONES_SI_NO_NA;
  readonly opcionesCamaras = OPCIONES_CAMARAS;
  readonly tiposEvidencia = CATALOGO_TIPOS_EVIDENCIA;
  readonly hoy = hoyLocal();
  /** Fecha y hora de registro: la asigna el sistema, solo se muestran. */
  readonly registroEn = new Date();
  readonly maxArchivos = 5;
  readonly maxMegas = 10;
  archivos: File[] = [];
  errorArchivos: string | null = null;

  guardando = false;
  consecutivoGenerado: string | null = null;

  form: FormGroup = this.fb.group({
    tipoRegistroCodigo: [null, [Validators.required]],
    campusId: [null, [Validators.required]],
    fechaHechos: ['', [Validators.required, fechaNoFutura]],
    horaHechos: ['', [Validators.required]],
    lugarHechos: ['', textoRequerido(3, 200)],
    descripcionHechos: ['', textoRequerido(10, 2000)],
    rolPersonaCodigo: [null, [Validators.required]],
    // Datos persona atendida
    tipoIdentificacionId: [null, [Validators.required]],
    numeroDocumento: ['', [Validators.required]],
    primerNombre: ['', validadoresNombre(true)],
    segundoNombre: ['', validadoresNombre(false)],
    primerApellido: ['', validadoresNombre(true)],
    segundoApellido: ['', validadoresNombre(false)],
    telefono: ['', validadoresTelefono],
    // Identificación obligatoria del supervisor (RF-SPB-006, RF-SPB-009)
    cedulaSupervisor: ['', validadoresCedula],
    supervisorPrimerNombre: ['', validadoresNombre(true)],
    supervisorSegundoNombre: ['', validadoresNombre(false)],
    supervisorPrimerApellido: ['', validadoresNombre(true)],
    supervisorSegundoApellido: ['', validadoresNombre(false)],
    cargoSupervisor: ['', textoRequerido(3, 80)],
    contrapartes: crearGrupoContrapartes(),
    // Apartado 5: descripción de la actuación
    descripcionActuacion: ['', [Validators.maxLength(2000)]],
    acompanamientoPreventivo: [null, [Validators.required]],
    apoyoAdicional: [null, [Validators.required]],
    informoCentral: [null, [Validators.required]],
    tieneEvidencias: [null, [Validators.required]],
    tiposEvidencia: [[]],
    camaras: [null, [Validators.required]]
  });

  constructor() {
    this.form.get('tieneEvidencias')?.valueChanges.subscribe((tiene) => {
      const tipos = this.form.get('tiposEvidencia');
      if (tiene === true) tipos?.setValidators(Validators.required);
      else { tipos?.clearValidators(); tipos?.setValue([]); this.archivos = []; this.errorArchivos = null; }
      tipos?.updateValueAndValidity();
    });
  }

  /** Agrega archivos al reporte, con los mismos límites que el reporte de caso (5 archivos, 10 MB c/u). */
  alElegirArchivos(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const nuevos = Array.from(entrada.files ?? []);
    entrada.value = '';
    this.errorArchivos = null;
    for (const f of nuevos) {
      if (f.size > this.maxMegas * 1024 * 1024) { this.errorArchivos = `«${f.name}» pesa más de ${this.maxMegas} MB.`; continue; }
      if (this.archivos.length >= this.maxArchivos) { this.errorArchivos = `Solo se pueden adjuntar ${this.maxArchivos} archivos.`; break; }
      this.archivos = [...this.archivos, f];
    }
  }

  quitarArchivo(indice: number): void {
    this.archivos = this.archivos.filter((_, i) => i !== indice);
    this.errorArchivos = null;
  }

  /** Número de documento según el tipo elegido (longitud y formato). */
  readonly documento = new ControlDocumento(this.form, 'tipoIdentificacionId', 'numeroDocumento', () => this.tiposDocumento);

  private readonly cargaCatalogos = this.listasService.listas$.pipe(takeUntilDestroyed()).subscribe((listas) => {
    this.tiposDocumento = listas.tiposDocumento;
    this.campus = listas.campus;
    this.documento.actualizar();
  });

  private unir(...partes: (string | undefined)[]): string {
    return partes.map((p) => (p ?? '').trim()).filter(Boolean).join(' ');
  }

  enviarReporte(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando = true;
    const v = this.form.value;
    const req: CrearRegistroSeguridadRequest = {
      tipoRegistroCodigo: v.tipoRegistroCodigo,
      canalRecepcionCodigo: 'REVISION_INTERNA',
      fechaHoraHechos: new Date(`${v.fechaHechos}T${v.horaHechos}`).toISOString(),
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
        nombreCompleto: this.unir(v.primerNombre, v.segundoNombre, v.primerApellido, v.segundoApellido),
        telefono: v.telefono
      },
      reportante: {
        cedula: v.cedulaSupervisor,
        nombre: this.unir(v.supervisorPrimerNombre, v.supervisorSegundoNombre, v.supervisorPrimerApellido, v.supervisorSegundoApellido),
        cargo: v.cargoSupervisor
      },
      consentimientoRutaVioleta: {
        lecturaConsentimiento: false,
        autorizaActivacionRuta: false
      },
      contrapartes: construirContrapartes(v.contrapartes, v.rolPersonaCodigo),
      actuacion: {
        descripcion: (v.descripcionActuacion ?? '').trim(),
        acompanamientoPreventivo: v.acompanamientoPreventivo,
        apoyoAdicional: v.apoyoAdicional,
        informoCentral: v.informoCentral,
        tieneEvidencias: v.tieneEvidencias === true,
        tiposEvidencia: v.tieneEvidencias === true ? v.tiposEvidencia : [],
        camaras: v.camaras,
        archivos: this.archivos.map((a) => a.name)
      }
    };

    const archivos = this.archivos;
    this.registroService.crearRegistro(req).pipe(
      // El servidor guarda los archivos en una segunda llamada, con el id del registro recién creado.
      switchMap((res) => (archivos.length === 0 ? of({ res, archivosSubidos: true }) : this.registroService.adjuntarEvidencias(res.id, archivos).pipe(
        map(() => ({ res, archivosSubidos: true })),
        catchError(() => of({ res, archivosSubidos: false }))
      )))
    ).subscribe({
      next: ({ res, archivosSubidos }) => {
        this.guardando = false;
        this.consecutivoGenerado = res.consecutivo;
        this.snackBar.open(
          archivosSubidos
            ? `Reporte enviado con consecutivo ${res.consecutivo}`
            : `Reporte ${res.consecutivo} enviado, pero los archivos no se pudieron adjuntar. Avise a la Central para agregarlos.`,
          'Aceptar',
          { duration: archivosSubidos ? 6000 : 9000 }
        );
        this.archivos = [];
        this.errorArchivos = null;
        if (this.formDir) {
          this.formDir.resetForm();
        } else {
          this.form.reset();
        }
      },
      error: (error) => {
        this.guardando = false;
        this.snackBar.open(mensajeDelServidor(error, 'No se pudo radicar el reporte.'), 'Cerrar', { duration: 9000 });
      }
    });
  }
}

