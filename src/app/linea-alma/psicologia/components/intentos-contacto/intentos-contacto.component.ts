import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { NotificacionService } from '../../../../core/a11y/notificacion.service';
import { bloqueActivo } from '../../../shared/bloques/bloques-alma';
import { CatalogosAlmaService, etiquetaDe } from '../../../shared/catalogos/catalogos-alma.service';
import { momentoRedondeado } from '../../../shared/components/selector-fecha/fecha-hora';
import { SelectorFechaComponent } from '../../../shared/components/selector-fecha/selector-fecha.component';
import { ErrorAlma } from '../../../shared/http/alma-error';
import { aplicarErroresServidor, mensajeDeError } from '../../../shared/http/errores-servidor';
import {
  ETIQUETA_INICIO_ATENCION,
  ETIQUETA_PROTOCOLO_INTENTO,
  INICIOS_ATENCION,
  InicioAtencion,
  ItemCatalogo,
  RESULTADO_CONTACTO_EFECTIVO
} from '../../../shared/types/alma.types';
import { advertenciasIntento, cierraPorNoContacto, puedeRegistrarIntento, requiereJustificacion } from '../../dominio/protocolo-intentos';
import { desdeFechaLocal, fechaFuturaValidator } from '../../dominio/seguimientos';
import { NovedadPsicologia, NovedadesPsicologiaService } from '../../services/novedades-psicologia.service';

/**
 * Protocolo de intentos de contacto (J-1.3, `RF-ALMA-PSI-002`, `RN-ALMA-03`).
 *
 * Intentos con fecha, hora, resultado (catálogo), protocolo y **nota independiente**, hasta el máximo
 * vigente (5, `maximoIntentosContacto()`). Contador
 * `n/máximo`; desde el 4.º se exige justificación; advertencia suave si repite día u horario del
 * intento anterior (la validación dura la hace el Backend, Q11). Con el último sin éxito el
 * servidor cierra por «No contacto» y la UI lo refleja. El historial es de solo agregar. La
 * CTA «Contacto efectivo» abre el primer contacto (J-1.4).
 *
 * Con la bandera `contactoEfectivo` (ajustes post-revisión, puntos 2 y 4) el contacto efectivo se
 * **registra como un intento más**, con la decisión de iniciar la atención en la llamada o
 * concertarla para otra fecha. Queda en el historial y es lo que habilita «Datos de la persona», el
 * primer contacto y las derivaciones.
 */
@Component({
  selector: 'app-intentos-contacto',
  imports: [DatePipe, ReactiveFormsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatRadioModule, MatSelectModule, SelectorFechaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './intentos-contacto.component.html',
  styleUrl: './intentos-contacto.component.scss'
})
export class IntentosContactoComponent implements OnInit {
  private readonly servicio = inject(NovedadesPsicologiaService);
  private readonly catalogos = inject(CatalogosAlmaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly novedad = input.required<NovedadPsicologia>();
  readonly soloLectura = input(false);
  /** Se emite con la novedad actualizada tras registrar un intento. */
  readonly actualizada = output<NovedadPsicologia>();
  readonly conflicto = output<void>();
  /** La persona contestó: pasar al primer contacto efectivo. */
  readonly contactoEfectivo = output<void>();

  protected readonly etiquetaProtocolo = ETIQUETA_PROTOCOLO_INTENTO;
  protected readonly resultados = signal<ItemCatalogo[]>([]);
  protected readonly errorCatalogo = signal(false);
  protected readonly enviando = signal(false);
  protected readonly formularioAbierto = signal(false);
  /** Bandera `contactoEfectivo`: el contacto efectivo se registra aquí en vez de abrir directamente el primer contacto. */
  protected readonly registraEfectivo = bloqueActivo('contactoEfectivo');
  protected readonly efectivoAbierto = signal(false);
  protected readonly inicios = INICIOS_ATENCION;
  protected readonly etiquetaInicio = ETIQUETA_INICIO_ATENCION;
  protected readonly codigoEfectivo = RESULTADO_CONTACTO_EFECTIVO;
  /** Tope del calendario: un intento no se registra en un día futuro. Se refresca al abrir el formulario. */
  protected readonly hoy = signal(new Date());

  protected readonly form = this.fb.nonNullable.group({
    fechaHora: [momentoRedondeado(), Validators.required],
    resultado: ['', Validators.required],
    nota: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
    justificacion: ['', Validators.maxLength(1000)]
  });
  private readonly valores = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  protected readonly formEfectivo = this.fb.nonNullable.group({
    fechaHora: [momentoRedondeado(), Validators.required],
    nota: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
    inicioAtencion: ['' as InicioAtencion | '', Validators.required],
    fechaConcertada: ['', fechaFuturaValidator()]
  });
  private readonly valoresEfectivo = toSignal(this.formEfectivo.valueChanges, { initialValue: this.formEfectivo.getRawValue() });
  protected readonly concertada = computed(() => this.valoresEfectivo().inicioAtencion === 'CONCERTADA');
  /** El resultado «Contacto efectivo» tiene su propio registro: no se ofrece entre los resultados fallidos. */
  protected readonly resultadosFallidos = computed(() => this.resultados().filter((r) => r.codigo !== RESULTADO_CONTACTO_EFECTIVO));

  protected readonly resumen = computed(() => this.novedad().intentosResumen);
  protected readonly bloqueo = computed(() => puedeRegistrarIntento(this.novedad().estado, this.novedad().tomadaPorMi, this.novedad().intentos));
  protected readonly puedeRegistrar = computed(() => !this.soloLectura() && this.bloqueo().permitido);
  protected readonly maximo = computed(() => this.resumen().maximo);
  protected readonly siguiente = computed(() => this.resumen().siguiente);
  protected readonly exigeJustificacion = computed(() => !!this.siguiente() && requiereJustificacion(this.siguiente()!));
  protected readonly esElUltimo = computed(() => !!this.siguiente() && cierraPorNoContacto(this.siguiente()!));
  protected readonly advertencias = computed(() => {
    const iso = desdeFechaLocal(this.valores().fechaHora);
    return iso ? advertenciasIntento(iso, this.novedad().intentos) : [];
  });
  protected readonly intentosOrdenados = computed(() => [...this.novedad().intentos].sort((a, b) => b.numeroIntento - a.numeroIntento));

  ngOnInit(): void {
    this.cargarCatalogo();
  }

  protected cargarCatalogo(): void {
    this.errorCatalogo.set(false);
    this.catalogos.obtener('resultados-intento').subscribe({
      next: (items) => this.resultados.set(items),
      error: () => {
        this.catalogos.invalidar('resultados-intento');
        this.errorCatalogo.set(true);
      }
    });
  }

  protected etiquetaResultado(codigo: string): string {
    // El servidor no publica `CONTACTO_EFECTIVO` en `resultados-intento`: es un valor fijo que admite aparte.
    if (codigo === RESULTADO_CONTACTO_EFECTIVO && !this.resultados().some((r) => r.codigo === codigo)) {
      return 'Contacto efectivo';
    }
    return etiquetaDe(this.resultados(), codigo);
  }

  protected abrir(): void {
    this.hoy.set(new Date());
    // La hora se elige de una lista cada 5 minutos: «ahora» se propone redondeada hacia abajo.
    this.form.reset({ fechaHora: momentoRedondeado(), resultado: '', nota: '', justificacion: '' });
    this.efectivoAbierto.set(false);
    this.formularioAbierto.set(true);
  }

  protected cancelar(): void {
    this.formularioAbierto.set(false);
  }

  /** La persona contestó. Sin la bandera se conserva el flujo anterior: se abre el primer contacto. */
  protected personaContesto(): void {
    if (!this.registraEfectivo) {
      this.contactoEfectivo.emit();
      return;
    }
    this.hoy.set(new Date());
    this.formularioAbierto.set(false);
    this.formEfectivo.reset({ fechaHora: momentoRedondeado(), nota: '', inicioAtencion: '', fechaConcertada: '' });
    this.efectivoAbierto.set(true);
  }

  protected cancelarEfectivo(): void {
    this.efectivoAbierto.set(false);
  }

  protected errorEfectivo(control: 'fechaHora' | 'nota' | 'inicioAtencion' | 'fechaConcertada', etiqueta: string): string | null {
    return mensajeDeError(this.formEfectivo.controls[control], etiqueta);
  }

  protected registrarEfectivo(): void {
    this.formEfectivo.markAllAsTouched();
    const v = this.formEfectivo.getRawValue();
    const fechaHora = desdeFechaLocal(v.fechaHora);
    if (!fechaHora) this.formEfectivo.controls.fechaHora.setErrors({ servidor: 'Indique una fecha y hora válidas.' });
    const fechaConcertada = v.inicioAtencion === 'CONCERTADA' ? desdeFechaLocal(v.fechaConcertada) : null;
    if (v.inicioAtencion === 'CONCERTADA' && !fechaConcertada) {
      this.formEfectivo.controls.fechaConcertada.setErrors({ servidor: 'Indique la fecha y hora concertadas con la persona.' });
    }
    if (this.formEfectivo.invalid || !fechaHora || !v.inicioAtencion || !this.puedeRegistrar()) return;

    this.enviando.set(true);
    const novedad = this.novedad();
    this.servicio
      .registrarIntento(novedad.idAtencion, {
        version: novedad.version,
        fechaHora,
        resultado: RESULTADO_CONTACTO_EFECTIVO,
        nota: v.nota.trim(),
        inicioAtencion: v.inicioAtencion,
        fechaConcertada
      })
      .subscribe({
        next: (actualizada) => {
          this.enviando.set(false);
          this.efectivoAbierto.set(false);
          this.notificacion.exito(
            v.inicioAtencion === 'AHORA'
              ? 'Contacto efectivo registrado. Ya puede completar los datos de la persona y el primer contacto.'
              : 'Contacto efectivo registrado. La atención quedó concertada; iníciela cuando llegue la fecha.'
          );
          this.actualizada.emit(actualizada);
        },
        error: (e: ErrorAlma) => {
          this.enviando.set(false);
          const sinCampo = aplicarErroresServidor(this.formEfectivo, e);
          this.notificacion.error(sinCampo[0] ?? e.mensaje, e);
          if (e.tipo === 'conflicto') this.conflicto.emit();
        }
      });
  }

  protected error(control: 'fechaHora' | 'resultado' | 'nota' | 'justificacion', etiqueta: string): string | null {
    return mensajeDeError(this.form.controls[control], etiqueta);
  }

  protected registrar(): void {
    this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    const fechaHora = desdeFechaLocal(v.fechaHora);
    if (!fechaHora) this.form.controls.fechaHora.setErrors({ servidor: 'Indique una fecha y hora válidas.' });
    if (this.exigeJustificacion() && v.justificacion.trim().length < 10) {
      this.form.controls.justificacion.setErrors({ servidor: 'A partir del cuarto intento la justificación es obligatoria (mínimo 10 caracteres).' });
    }
    if (this.form.invalid || !fechaHora || !this.puedeRegistrar()) return;

    this.enviando.set(true);
    const novedad = this.novedad();
    this.servicio
      .registrarIntento(novedad.idAtencion, {
        version: novedad.version,
        fechaHora,
        resultado: v.resultado,
        nota: v.nota.trim(),
        justificacion: this.exigeJustificacion() ? v.justificacion.trim() : null
      })
      .subscribe({
        next: (actualizada) => {
          this.enviando.set(false);
          this.formularioAbierto.set(false);
          if (actualizada.cerradaPorNoContacto) {
            this.notificacion.info(`Se agotaron los ${actualizada.intentosResumen.maximo} intentos. El sistema cerró la novedad por «No contacto».`);
          } else {
            this.notificacion.exito(`Intento ${actualizada.intentosResumen.texto} registrado.`);
          }
          this.actualizada.emit(actualizada);
        },
        error: (e: ErrorAlma) => {
          this.enviando.set(false);
          const sinCampo = aplicarErroresServidor(this.form, e);
          this.notificacion.error(sinCampo[0] ?? e.mensaje, e);
          if (e.tipo === 'conflicto') this.conflicto.emit();
        }
      });
  }
}
