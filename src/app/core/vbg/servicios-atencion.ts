export function servicioDisponibleEnEquipoAtencion(nombre: string): boolean {
  return normalizarServicio(nombre) !== 'trabajo social';
}

export function tiposApreciacionPorServicio(nombre: string | null | undefined): {
  juridica: boolean;
  psicologica: boolean;
} {
  const servicio = normalizarServicio(nombre ?? '');
  return {
    juridica: servicio === 'juridico' || servicio === 'juridica' || servicio === 'dupla psicojuridica',
    psicologica: servicio === 'psicologia' || servicio === 'dupla psicojuridica'
  };
}

function normalizarServicio(nombre: string): string {
  return nombre.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
