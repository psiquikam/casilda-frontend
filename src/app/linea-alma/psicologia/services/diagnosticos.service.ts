import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { AlmaApiClient } from '../../shared/http/alma-api.client';
import { DiagnosticoDto } from '../../shared/types/alma-psicologia-dto';

/** Mínimo de caracteres para consultar: el catálogo CIE-10 real tiene miles de códigos. */
export const MIN_BUSQUEDA_DIAGNOSTICO = 2;
export const LIMITE_DIAGNOSTICOS = 10;

/**
 * Búsqueda de diagnósticos CIE-10 por código o nombre — `GET /diagnosticos?q=&limite=` (propuesto,
 * plan 2026-12-04 F4 y necesidad B-13). Hoy responde el servidor simulado con un subconjunto de
 * demostración; cuando Backend publique el catálogo solo cambia quién responde.
 */
@Injectable({ providedIn: 'root' })
export class DiagnosticosService {
  private readonly api = inject(AlmaApiClient);

  buscar(texto: string, limite = LIMITE_DIAGNOSTICOS): Observable<DiagnosticoDto[]> {
    const q = texto.trim();
    if (q.length < MIN_BUSQUEDA_DIAGNOSTICO) return of([]);
    return this.api.get<DiagnosticoDto[]>('/diagnosticos', { q, limite: String(limite) });
  }

  /** Diagnóstico de un código exacto (p. ej. al retomar un borrador). `null` si ya no está en el catálogo. */
  porCodigo(codigo: string): Observable<DiagnosticoDto | null> {
    return this.buscar(codigo, LIMITE_DIAGNOSTICOS).pipe(map((items) => items.find((item) => item.codigo === codigo) ?? null));
  }
}
