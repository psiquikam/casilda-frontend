import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { SpybRegistroService } from '../../services/spyb-registro.service';
import { SpybConsecutivoBadgeComponent } from '../../components/spyb-consecutivo-badge.component';
import { SpybEstadoBadgeComponent } from '../../components/spyb-estado-badge.component';
import { ModalVincularCasoComponent } from '../../components/modal-vincular-caso.component';
import { ModalSolicitarSubsanacionComponent } from '../../components/modal-solicitar-subsanacion.component';
import { ModalNuevaOrdenComponent } from '../../components/modal-nueva-orden.component';
import { ModalSolicitudCamaraComponent } from '../../components/modal-solicitud-camara.component';
import { ModalRemisionSpybComponent } from '../../components/modal-remision-spyb.component';
import { EvidenciaSpyb, InformeAcompanamiento, RegistroSeguridad } from '../../models/spyb.models';
import { SpybAnalistaService } from '../../services/spyb-analista.service';
import { SpybAcompanamientoService } from '../../services/spyb-acompanamiento.service';
import { SugerenciaCasoDto } from '../../models/spyb-dtos';
import { MODALIDADES_VIOLENCIA } from '../../../core/catalogos/catalogo-vbg';
import { textoRequerido } from '../../shared/spyb-validadores';
import { AuthService } from '../../../services/auth.service';

import { SpybAvisoDemoComponent } from '../../shared/spyb-aviso-demo.component';
import { mensajeDelServidor } from '../../shared/mensaje-servidor';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-detalle-registro',
  standalone: true,
  imports: [
    SpybAvisoDemoComponent,
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatSnackBarModule,
    MatDialogModule,
    SpybConsecutivoBadgeComponent,
    SpybEstadoBadgeComponent
  ],
  templateUrl: './detalle-registro.component.html',
  styleUrls: ['./detalle-registro.component.scss']
})
export class DetalleRegistroComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly registroService = inject(SpybRegistroService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly analista = inject(SpybAnalistaService);
  private readonly acompanamiento = inject(SpybAcompanamientoService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  /** Todas las categorías de violencia del módulo de atención; las subcategorías llevan el nombre de su tipo. */
  readonly categoriasViolencia = MODALIDADES_VIOLENCIA.map((m) => ({
    codigo: m.codigo,
    etiqueta: m.padre ? `${MODALIDADES_VIOLENCIA.find((p) => p.codigo === m.padre)?.etiqueta ?? ''}: ${m.etiqueta}` : m.etiqueta
  }));

  /** Casos que ya existen con la identificación de la persona: solo entonces se ofrece vincular. */
  sugerencias: SugerenciaCasoDto[] = [];
  informes: InformeAcompanamiento[] = [];
  guardandoObservacion = false;
  creandoCaso = false;

  readonly formObservacion = this.fb.nonNullable.group({ texto: ['', textoRequerido(5, 2000)] });
  readonly formCaso = this.fb.group({
    esVbg: this.fb.control<boolean | null>(null, Validators.required),
    categorias: this.fb.nonNullable.control<string[]>([])
  });

  constructor() {
    this.formCaso.controls.esVbg.valueChanges.subscribe((esVbg) => {
      const categorias = this.formCaso.controls.categorias;
      categorias.setValidators(esVbg ? Validators.required : []);
      if (!esVbg) categorias.setValue([]);
      categorias.updateValueAndValidity();
    });
  }

  cargando = true;
  registro: RegistroSeguridad | null = null;
  errorCarga = false;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.cargarDetalle(id);
    } else {
      this.cargando = false;
      this.errorCarga = true;
    }
  }

  /** Coordinación consulta, pero el servidor solo deja decidir al analista y observar a analista y Central. */
  protected readonly pantallas = environment.seguridadPyB.pantallas;

  get soloLectura(): boolean {
    return this.auth.isSpbCoordinacion();
  }

  cargarDetalle(id: number): void {
    this.cargando = true;
    this.registroService.obtenerRegistro(id).subscribe({
      next: (res) => {
        this.registro = res;
        this.cargando = false;
        this.analista.obtenerSugerenciasCasos(res.persona.numeroDocumento).subscribe({ next: (s) => (this.sugerencias = s), error: () => (this.sugerencias = []) });
        if (this.pantallas.ordenes) this.acompanamiento.listarInformes(res.id).subscribe({ next: (i) => (this.informes = i), error: () => (this.informes = []) });
      },
      error: () => {
        this.cargando = false;
        this.errorCarga = true;
      }
    });
  }

  agregarObservacion(): void {
    if (!this.registro) return;
    if (this.formObservacion.invalid) {
      this.formObservacion.markAllAsTouched();
      return;
    }
    this.guardandoObservacion = true;
    this.analista.agregarObservacion(this.registro.id, this.formObservacion.getRawValue().texto.trim(), this.auth.isSpbCentral() ? 'CENTRAL' : 'ANALISTA').subscribe({
      next: (res) => {
        this.registro = res;
        this.guardandoObservacion = false;
        this.formObservacion.reset({ texto: '' });
        this.snackBar.open('Observación agregada. Las anteriores se conservan.', 'Aceptar', { duration: 4000 });
      },
      error: (error) => {
        this.guardandoObservacion = false;
        this.snackBar.open(mensajeDelServidor(error, 'No se pudo guardar la observación. Intente de nuevo.'), 'Cerrar', { duration: 9000 });
      }
    });
  }

  /** Descarga un adjunto; el servidor deja constancia de quién lo abrió. */
  descargarEvidencia(e: EvidenciaSpyb): void {
    if (!this.registro) return;
    this.registroService.descargarEvidencia(this.registro.id, e.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = e.nombre;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.snackBar.open('No se pudo descargar el archivo.', 'Cerrar', { duration: 5000 })
    });
  }

  crearCaso(): void {
    if (!this.registro) return;
    if (this.formCaso.invalid) {
      this.formCaso.markAllAsTouched();
      return;
    }
    const v = this.formCaso.getRawValue();
    this.creandoCaso = true;
    this.analista.crearCaso(this.registro.id, { esVbg: v.esVbg === true, categorias: v.categorias }).subscribe({
      next: (res) => {
        this.registro = res;
        this.creandoCaso = false;
        this.snackBar.open(
          res.codigoSolicitud ? `Solicitud ${res.codigoSolicitud} enviada al Equipo de Atención.` : `Caso ${res.codigoCaso} creado.`,
          'Aceptar',
          { duration: 5000 }
        );
      },
      error: (error) => {
        this.creandoCaso = false;
        this.snackBar.open(mensajeDelServidor(error, 'No se pudo crear el caso. Intente de nuevo.'), 'Cerrar', { duration: 9000 });
      }
    });
  }

  abrirModalVincular(): void {
    if (!this.registro) return;
    const ref = this.dialog.open(ModalVincularCasoComponent, {
      width: '600px',
      data: { registro: this.registro }
    });
    ref.afterClosed().subscribe((res) => {
      if (res) {
        this.registro = res;
        this.snackBar.open(`Vinculado a ${res.codigoCaso}`, 'Aceptar', { duration: 4000 });
      }
    });
  }

  abrirModalSubsanar(): void {
    if (!this.registro) return;
    const ref = this.dialog.open(ModalSolicitarSubsanacionComponent, {
      width: '550px',
      data: { registro: this.registro }
    });
    ref.afterClosed().subscribe((res) => {
      if (res) {
        this.registro = res;
        this.snackBar.open('Subsanación solicitada', 'Aceptar', { duration: 4000 });
      }
    });
  }

  abrirModalNuevaOrden(): void {
    if (!this.registro) return;
    const ref = this.dialog.open(ModalNuevaOrdenComponent, {
      width: '650px',
      data: { registro: this.registro, idCaso: this.registro.idCaso }
    });
    ref.afterClosed().subscribe((res) => {
      if (res) {
        this.snackBar.open(`Orden ${res.codigoOrden} emitida`, 'Aceptar', { duration: 4000 });
      }
    });
  }

  abrirModalCamara(): void {
    if (!this.registro) return;
    const ref = this.dialog.open(ModalSolicitudCamaraComponent, {
      width: '600px',
      data: { registro: this.registro }
    });
    ref.afterClosed().subscribe((res) => {
      if (res) {
        this.snackBar.open(`Solicitud de cámara ${res.codigoSolicitud} radicada`, 'Aceptar', { duration: 4000 });
      }
    });
  }

  abrirModalRemision(): void {
    if (!this.registro) return;
    const ref = this.dialog.open(ModalRemisionSpybComponent, {
      width: '600px',
      data: { registro: this.registro }
    });
    ref.afterClosed().subscribe((res) => {
      if (res) {
        this.snackBar.open('Remisión emitida', 'Aceptar', { duration: 4000 });
      }
    });
  }
}

