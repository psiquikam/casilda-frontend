import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { NotificacionService } from '../../../core/a11y/notificacion.service';
import { CasoUadResumen, FaseUad, FiltroEstadoGestion } from '../../contratos/uad-api.types';
import { PanelSimulacionComponent } from '../../componentes/panel-simulacion/panel-simulacion.component';
import { esSoloConsulta, tieneLecturaGlobal } from '../../dominio/contexto-uad';
import { ETIQUETA_EQUIPO, ETIQUETA_FASE, ETIQUETA_FILTRO_ESTADO_GESTION, ETIQUETA_VINCULACION } from '../../dominio/etiquetas';
import { ErrorUad } from '../../infraestructura/uad-error';
import { UadFacade } from '../../servicios/uad.facade';
import { AvisoBandeja } from '../bandeja-noticias/bandeja-noticias.page';

const TAMANO_PAGINA = 10;

/**
 * Bandeja de casos UAD — `/uad/casos` (P-UAD-06; UAD-CAS-01 a 07, 12).
 *
 * Tercera bandeja, separada de NDI y NDA. Muestra los casos con gestión UAD activa del equipo del
 * usuario **en la fase actual** (lo filtra el servidor): tras «Finalizar etapa de instrucción» el
 * caso sale de la bandeja del instructor y aparece en la del decisor. Acción: «Gestionar caso».
 *
 * Con lectura global (coordinación y ADMIN, decisión P2) ve los casos de ambos equipos y puede filtrar por
 * estado de la gestión: activos, finalizados o todos. La coordinación solo consulta («Consultar caso»).
 */
@Component({
  selector: 'app-uad-bandeja-casos-page',
  imports: [DatePipe, FormsModule, RouterLink, MatFormFieldModule, MatIconModule, MatPaginatorModule, MatSelectModule, PanelSimulacionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bandeja">
      <header>
        <h1 class="bandeja__titulo">Bandeja de casos UAD</h1>
        <p class="bandeja__intro">
          @if (lecturaGlobal()) {
            Casos admitidos para trámite en los dos equipos, activos o finalizados.
          } @else {
            Casos admitidos para trámite. Cada equipo ve los casos de su competencia según la fase actual.
          }
        </p>
      </header>

      <app-uad-panel-simulacion (equipoCambiado)="iniciar()" />

      @if (soloConsulta()) {
        <p class="casilda-alerta" role="note">
          <mat-icon aria-hidden="true">visibility</mat-icon>
          <span><strong>Solo consulta.</strong> Su rol puede ver los casos, su historial y sus pruebas, pero no registrar actuaciones.</span>
        </p>
      }

      @if (aviso(); as a) {
        <div class="casilda-alerta casilda-alerta--precaucion" role="status">
          <mat-icon aria-hidden="true">info</mat-icon>
          <div>
            <p>{{ a }}</p>
            <button type="button" class="boton boton--secundario" (click)="aviso.set(null)">Entendido</button>
          </div>
        </div>
      }

      <form class="bandeja__filtros" (ngSubmit)="filtrar()" aria-label="Filtros de la bandeja de casos">
        <mat-form-field appearance="outline">
          <mat-label>Fase actual</mat-label>
          <mat-select [ngModel]="fase()" name="fase" (ngModelChange)="fase.set($event); filtrar()">
            <mat-option value="">Todas</mat-option>
            <mat-option value="INSTRUCCION">Instrucción</mat-option>
            <mat-option value="DECISION">Decisión</mat-option>
          </mat-select>
        </mat-form-field>
        @if (lecturaGlobal()) {
          <mat-form-field appearance="outline">
            <mat-label>Estado de la gestión</mat-label>
            <mat-select [ngModel]="estadoGestion()" name="estadoGestion" (ngModelChange)="estadoGestion.set($event); filtrar()">
              @for (e of estadosGestion; track e) {
                <mat-option [value]="e">{{ etiquetaEstadoGestion[e] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
      </form>

      @if (cargando()) {
        <p role="status" aria-busy="true" class="bandeja__meta">Cargando casos…</p>
      } @else if (error()) {
        <div class="casilda-alerta casilda-alerta--peligro" role="alert">
          <mat-icon aria-hidden="true">error_outline</mat-icon>
          <div>
            <p>{{ error() }}</p>
            <button type="button" class="boton boton--secundario" (click)="cargar()">Intentar de nuevo</button>
          </div>
        </div>
      } @else if (items().length === 0) {
        <p class="bandeja__vacio">No hay casos en su bandeja con este filtro.</p>
      } @else {
        <div class="bandeja__tabla-contenedor">
          <table class="bandeja__tabla" aria-label="Casos UAD">
            <thead>
              <tr>
                <th scope="col">ID de caso Casilda</th>
                <th scope="col">Expediente UAD</th>
                <th scope="col">Víctima</th>
                <th scope="col">Vínculo del investigado con la UdeA</th>
                <th scope="col">Fecha de admisión</th>
                <th scope="col">Fase actual</th>
                <th scope="col">Equipo</th>
                @if (lecturaGlobal()) {
                  <th scope="col">Gestión UAD</th>
                }
                <th scope="col"><span class="visually-hidden">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              @for (c of items(); track c.casoUadId) {
                <tr>
                  <th scope="row" class="bandeja__codigo">
                    {{ c.casoId }}
                    <span class="bandeja__sub">{{ c.consecutivosNoticia.join(', ') }}</span>
                  </th>
                  <td>{{ c.expedienteUad ?? 'Sin registrar' }}</td>
                  <td>{{ c.victimaNombre ?? 'Sin dato' }}</td>
                  <td>{{ etiquetaVinculacion[c.vinculacionInvestigado] }}</td>
                  <td>{{ c.fechaAdmision | date: 'd MMM y' }}</td>
                  <td>{{ etiquetaFase[c.faseActual] }}</td>
                  <td>{{ etiquetaEquipo[c.equipoResponsable] }}</td>
                  @if (lecturaGlobal()) {
                    <td>{{ c.estadoGestion === 'ACTIVA' ? 'Activa' : 'Finalizada' }}</td>
                  }
                  <td>
                    <a class="boton boton--primario boton--compacto" [routerLink]="['/uad/casos', c.casoUadId]">
                      {{ soloConsulta() || c.estadoGestion !== 'ACTIVA' ? 'Consultar caso' : 'Gestionar caso' }}
                      <span class="visually-hidden">{{ c.casoId }}</span>
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <mat-paginator [length]="total()" [pageSize]="tamano" [pageIndex]="pagina()" [hidePageSize]="true" (page)="cambiarPagina($event)" aria-label="Páginas de casos" />
      }

      <a class="boton boton--secundario" routerLink="/uad/noticias">Ir a noticias disciplinarias</a>
    </div>
  `,
  styleUrl: './bandeja-casos.page.scss'
})
export class BandejaCasosPage implements OnInit {
  private readonly facade = inject(UadFacade);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  protected readonly fase = signal<FaseUad | ''>('');
  protected readonly estadoGestion = signal<FiltroEstadoGestion>('ACTIVA');
  protected readonly estadosGestion: readonly FiltroEstadoGestion[] = ['ACTIVA', 'FINALIZADA', 'TODAS'];
  protected readonly etiquetaEstadoGestion = ETIQUETA_FILTRO_ESTADO_GESTION;
  protected readonly lecturaGlobal = computed(() => tieneLecturaGlobal(this.facade.contexto()));
  protected readonly soloConsulta = computed(() => esSoloConsulta(this.facade.contexto()));
  protected readonly pagina = signal(0);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<readonly CasoUadResumen[]>([]);
  protected readonly total = signal(0);
  protected readonly tamano = TAMANO_PAGINA;
  protected readonly etiquetaFase = ETIQUETA_FASE;
  protected readonly etiquetaEquipo = ETIQUETA_EQUIPO;
  protected readonly etiquetaVinculacion = ETIQUETA_VINCULACION;

  /** Aviso que deja «Gestionar caso» al volver (p. ej. tras el traslado a decisión). Solo texto. */
  protected readonly aviso = signal<string | null>(null);

  ngOnInit(): void {
    const aviso = (this.router.lastSuccessfulNavigation()?.extras.state as AvisoBandeja | undefined)?.aviso;
    if (aviso) this.aviso.set(aviso);
    this.iniciar();
  }

  /** Carga el contexto (decide si se ofrece el filtro de estado) y luego la bandeja. Si falla, la bandeja informa. */
  protected iniciar(): void {
    this.facade.cargarContexto().subscribe({ next: () => this.cargar(), error: () => this.cargar() });
  }

  protected filtrar(): void {
    this.pagina.set(0);
    this.cargar();
  }

  protected cambiarPagina(e: PageEvent): void {
    this.pagina.set(e.pageIndex);
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    // `estadoGestion` solo viaja con lectura global: a los equipos el servidor siempre les da su bandeja activa.
    const estadoGestion = this.lecturaGlobal() ? this.estadoGestion() : null;
    this.facade.listarCasos({ fase: this.fase() || null, estadoGestion, page: this.pagina(), size: TAMANO_PAGINA }).subscribe({
      next: (p) => {
        this.items.set(p.content);
        this.total.set(p.totalElements);
        this.cargando.set(false);
      },
      error: (e: ErrorUad) => {
        this.cargando.set(false);
        this.error.set(e.tipo === 'sin-permiso' ? 'Su perfil no tiene un equipo UAD asignado o no tiene permiso para esta bandeja.' : 'No pudimos cargar los casos.');
        if (e.tipo !== 'sin-permiso') this.notificacion.error(e.mensaje, e);
      }
    });
  }
}
