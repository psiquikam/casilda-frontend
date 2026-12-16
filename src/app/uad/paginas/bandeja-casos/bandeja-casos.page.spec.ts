import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { AuthService } from '../../../services/auth.service';
import { UAD_MOCK_LATENCIA_MS } from '../../infraestructura/mock/uad-mock.adapter';
import { provideUadApi } from '../../uad.providers';
import { BandejaCasosPage } from './bandeja-casos.page';

function montar(equipo: string): HTMLElement {
  return fixtureCon(equipo).nativeElement;
}

function fixtureCon(rol: string): ComponentFixture<BandejaCasosPage> {
  const equipo = rol;
  TestBed.configureTestingModule({
    imports: [BandejaCasosPage],
    providers: [
      provideRouter([]),
      provideNoopAnimations(),
      provideUadApi('mock'),
      { provide: UAD_MOCK_LATENCIA_MS, useValue: 0 },
      { provide: AuthService, useValue: { currentUser: { nombre: 'Prueba' }, hasRole: (r: string) => r === equipo, isAdmin: () => equipo === 'ADMIN' } }
    ]
  });
  const fixture = TestBed.createComponent(BandejaCasosPage);
  fixture.detectChanges();
  return fixture;
}

describe('UAD · BandejaCasosPage', () => {
  it('muestra las columnas de UAD-CAS-02 y la acción «Gestionar caso»', () => {
    const el = montar('UAD_EQUIPO_3');
    const encabezados = Array.from(el.querySelectorAll('thead th')).map((th) => th.textContent?.trim() ?? '');
    for (const columna of ['ID de caso Casilda', 'Expediente UAD', 'Víctima', 'Vínculo del investigado con la UdeA', 'Fecha de admisión', 'Fase actual']) {
      expect(encabezados).withContext(columna).toContain(columna);
    }
    const enlaces = Array.from(el.querySelectorAll('a.boton')).filter((a) => a.textContent?.includes('Gestionar caso'));
    expect(enlaces.length).toBe(2);
    expect(enlaces[0].getAttribute('href')).toContain('/uad/casos/');
  });

  it('cada equipo ve sus casos según la fase', () => {
    expect(montar('UAD_EQUIPO_3').textContent).toContain('CAS-2026-000301');
    TestBed.resetTestingModule();
    const e4 = montar('UAD_EQUIPO_4').textContent ?? '';
    expect(e4).toContain('CAS-2026-000302');
    expect(e4).not.toContain('CAS-2026-000301');
  });

  it('un equipo no ve el filtro de estado de la gestión', () => {
    expect(montar('UAD_EQUIPO_3').textContent).not.toContain('Estado de la gestión');
  });

  it('coordinación: ve ambos equipos, filtra por estado y solo consulta (P2)', () => {
    const fixture = fixtureCon('UAD_COORDINACION');
    const el: HTMLElement = fixture.nativeElement;
    const texto = el.textContent ?? '';
    expect(texto).toContain('Solo consulta.');
    expect(texto).toContain('Estado de la gestión');
    expect(texto).toContain('CAS-2026-000301');
    expect(texto).toContain('CAS-2026-000302');
    expect(texto).not.toContain('Gestionar caso');
    expect(texto).toContain('Consultar caso');
    // Los finalizados solo aparecen al pedirlos.
    expect(texto).not.toContain('CAS-2026-000304');
    const pagina = fixture.componentInstance as unknown as { estadoGestion: { set(v: string): void }; filtrar(): void };
    pagina.estadoGestion.set('FINALIZADA');
    pagina.filtrar();
    fixture.detectChanges();
    expect(el.textContent).toContain('CAS-2026-000304');
    expect(el.textContent).not.toContain('CAS-2026-000301');
  });

  it('ADMIN: ve ambos equipos con acciones de gestión', () => {
    const texto = montar('ADMIN').textContent ?? '';
    expect(texto).toContain('CAS-2026-000301');
    expect(texto).toContain('CAS-2026-000302');
    expect(texto).toContain('Gestionar caso');
    expect(texto).not.toContain('Solo consulta.');
  });
});
