import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { MatIconTestingModule } from '@angular/material/icon/testing';

import { VolverInicioComponent, esRutaInicio } from './volver-inicio.component';

@Component({ template: '' })
class VacioComponent {}

describe('VolverInicioComponent', () => {
  it('reconoce el inicio con parámetros y barra final', () => {
    expect(esRutaInicio('/inicio')).toBeTrue();
    expect(esRutaInicio('/inicio/')).toBeTrue();
    expect(esRutaInicio('/inicio?x=1#a')).toBeTrue();
    expect(esRutaInicio('/inicio-otro')).toBeFalse();
    expect(esRutaInicio('/seguimiento')).toBeFalse();
  });

  it('aparece fuera del inicio y desaparece en él', async () => {
    TestBed.configureTestingModule({
      imports: [VolverInicioComponent, MatIconTestingModule],
      providers: [provideRouter([{ path: 'inicio', component: VacioComponent }, { path: 'seguimiento', component: VacioComponent }])]
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/seguimiento');
    const fixture = TestBed.createComponent(VolverInicioComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const enlace = el.querySelector('a');
    expect(enlace?.textContent).toContain('Volver al inicio');
    expect(enlace?.getAttribute('href')).toBe('/inicio');

    await router.navigateByUrl('/inicio');
    fixture.detectChanges();
    expect(el.querySelector('a')).toBeNull();
  });
});
