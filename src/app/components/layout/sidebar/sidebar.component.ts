import { Component, inject, OnInit } from '@angular/core';
import { Router, NavigationEnd, RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { AlmaPermisosService } from '../../../linea-alma/shared/permisos/alma-permisos.service';
import { environment } from '../../../../environments/environment';

export type MenuSectionKey = 'admin' | 'contenidos' | 'atencion' | 'alma' | 'seguridad' | 'uad' | 'reportes' | 'violeta' | 'usuario';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [MatIconModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit {
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly alma = inject(AlmaPermisosService);
  readonly features = environment.features;

  /** Bandejas UAD (noticias y casos): flag `uadBandejas` y algún rol UAD o ADMIN. Ocultar no es control de acceso. */
  muestraBandejasUad(): boolean {
    return this.features.uadBandejas && this.auth.puedeVerUad();
  }

  expandedSections: Record<MenuSectionKey, boolean> = {
    admin: true,
    contenidos: true,
    atencion: true,
    alma: false,
    seguridad: false,
    uad: false,
    reportes: false,
    violeta: false,
    usuario: true
  };

  ngOnInit(): void {
    this.autoExpandActiveSection(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        this.autoExpandActiveSection(event.urlAfterRedirects);
      });
  }

  toggleSection(section: MenuSectionKey): void {
    this.expandedSections[section] = !this.expandedSections[section];
  }

  isExpanded(section: MenuSectionKey): boolean {
    return !!this.expandedSections[section];
  }

  private autoExpandActiveSection(url: string): void {
    if (url.includes('/gestion-usuarios') || url.includes('/gestion-sistema')) {
      this.expandedSections.admin = true;
    } else if (url.includes('/gestion-contenidos')) {
      this.expandedSections.contenidos = true;
    } else if (
      url.includes('/solicitud-acompanamiento') ||
      url.includes('/consulta') ||
      url.includes('/derivaciones-linea-alma') ||
      url.includes('/reportes-recibidos') ||
      url.includes('/remisiones-seguridad') ||
      url.includes('/detalle-acompanamiento') ||
      url.includes('/cita') ||
      url.includes('/registro-caso') ||
      url.includes('/registro-atencion') ||
      url.includes('/mis-asignaciones')
    ) {
      if (this.auth.isUsuario()) {
        this.expandedSections.usuario = true;
      } else {
        this.expandedSections.atencion = true;
      }
    } else if (url.includes('/reportar-caso')) {
      this.expandedSections.usuario = true;
    } else if (url.includes('/linea-alma')) {
      this.expandedSections.alma = true;
    } else if (url.includes('/seguridad')) {
      this.expandedSections.seguridad = true;
    } else if (url.includes('/nueva-queja')) {
      if (this.auth.isUsuario()) {
        this.expandedSections.usuario = true;
      } else {
        this.expandedSections.uad = true;
      }
    } else if (url.includes('/dashboard-revisor') || url.includes('/detalle-revisor')) {
      this.expandedSections.reportes = true;
    } else if (url.includes('/seguimiento')) {
      if (this.auth.isUsuario()) {
        this.expandedSections.usuario = true;
      } else {
        this.expandedSections.violeta = true;
      }
    }
  }
}
