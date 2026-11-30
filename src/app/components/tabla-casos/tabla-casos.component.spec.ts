import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatTableDataSource } from '@angular/material/table';

import { TablaCasosComponent } from './tabla-casos.component';

describe('TablaCasosComponent', () => {
  let component: TablaCasosComponent;
  let fixture: ComponentFixture<TablaCasosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TablaCasosComponent],
      providers: [
        provideNoopAnimations()
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(TablaCasosComponent);
    component = fixture.componentInstance;
    component.dataSource = new MatTableDataSource<any>([]);
    component.displayedColumns = [];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('solo muestra las acciones de gestión cuando están habilitadas y nunca muestra eliminar', () => {
    component.displayedColumns = ['acciones'];
    component.dataSource.data = [{ id: 1, casoId: 1, profesional: 'Sin asignar' }];
    component.showManagementActions = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-label^="Repartir"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label^="Editar"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label^="Eliminar"]')).toBeNull();

    component.showManagementActions = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-label^="Repartir"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label^="Editar"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label^="Eliminar"]')).toBeNull();
  });
});
