import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { environment } from '../../../environments/environment';
import { UadMisReportesPort } from '../../uad/contratos/uad-mis-reportes.port';
import { MiReporteResumen } from '../../uad/contratos/uad-api.types';
import { NotificacionService } from '../../core/a11y/notificacion.service';
import { MiReporteDetalleDto, MiReporteDto, ReporteCasoService } from '../../services/reporte-caso.service';

/** Mensaje para la persona usuaria según el error de la consulta (sin jerga ni códigos). */
export function mensajeConsultaReportes(error: unknown): string {
  const estado = error instanceof HttpErrorResponse ? error.status : -1;
  if (estado === 0) return 'No hay conexión con el servidor. Verifique su conexión e intente de nuevo.';
  if (estado === 404) return 'No encontramos ese reporte entre los suyos.';
  if (estado === 401 || estado === 403) return 'Su sesión no permite consultar reportes. Inicie sesión de nuevo.';
  return 'No pudimos consultar sus reportes en este momento. Intente de nuevo en unos minutos.';
}

/**
 * «Seguimiento de trámite» de la persona con sesión: lista de sus reportes y el detalle de uno.
 * Solo muestra lo que el servidor entrega (estado, ruta, fecha, resumen); nada de otras personas.
 */
@Component({
  selector: 'app-seguimiento-tramite',
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './seguimiento-tramite.component.html',
  styleUrls: ['./seguimiento-tramite.component.scss']
})
export class SeguimientoTramiteComponent implements OnInit {
  private readonly servicio = inject(ReporteCasoService);
  private readonly notificacion = inject(NotificacionService);
  private readonly destroyRef = inject(DestroyRef);
  /** Lo que la UAD sabe de cada reporte. Solo existe con «Mis reportes disciplinarios» habilitado en la ruta. */
  private readonly uadPuerto = environment.features.uadMisReportes ? inject(UadMisReportesPort, { optional: true }) : null;

  readonly uad = signal<ReadonlyMap<string, MiReporteResumen>>(new Map());

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly reportes = signal<MiReporteDto[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly totalPaginas = signal(0);
  readonly detalle = signal<MiReporteDetalleDto | null>(null);
  readonly cargandoDetalle = signal(false);

  ngOnInit(): void {
    this.cargar(0);
    this.cargarUad();
  }

  /** Complementa la lista: si la consulta a la UAD falla, el seguimiento sigue funcionando sin ese dato. */
  private cargarUad(): void {
    this.uadPuerto?.listar(0, 50).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (p) => this.uad.set(new Map(p.content.map((r) => [r.codigo, r]))),
      error: () => this.uad.set(new Map())
    });
  }

  enUad(codigo: string): MiReporteResumen | undefined {
    return this.uad().get(codigo);
  }

  cargar(pagina: number): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.misReportes(pagina).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.reportes.set(r.content ?? []);
        this.total.set(r.totalElements ?? 0);
        this.pagina.set(r.number ?? pagina);
        this.totalPaginas.set(r.totalPages ?? 0);
        this.cargando.set(false);
      },
      error: (e) => {
        this.cargando.set(false);
        this.error.set(mensajeConsultaReportes(e));
      }
    });
  }

  verDetalle(codigo: string): void {
    this.cargandoDetalle.set(true);
    this.servicio.miReporte(codigo).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        this.detalle.set(d);
        this.cargandoDetalle.set(false);
      },
      error: (e) => {
        this.cargandoDetalle.set(false);
        this.notificacion.error(mensajeConsultaReportes(e), e);
      }
    });
  }

  cerrarDetalle(): void {
    this.detalle.set(null);
  }

  etiquetaTamano(bytes: number): string {
    return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
}
