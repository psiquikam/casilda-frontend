export interface AgresorRegistrado {
  id?: number | null;
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  idVinculoUniversidad?: number | null;
  vinculoUniversidad?: string | null;
  cualVinculoUniversidad?: string | null;
  idVinculoVictima?: number | null;
  vinculoVictima?: string | null;
  cualVinculoVictima?: string | null;
}
