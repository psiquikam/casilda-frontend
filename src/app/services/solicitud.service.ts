import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { MaestroDto } from './listas.service';
import { conTipoDeclarado } from './reporte-caso.service';

export interface EvidenciaSolicitudDto {
  id: number;
  nombre: string;
  tipoContenido: string;
  tamanoBytes: number;
}

export interface CorreoSolicitanteDto {
  tipoId: number;
  correo: string;
}

export interface TelefonoSolicitanteDto {
  tipoId: number;
  telefono: string;
}

export interface DatosSolicitanteRequest {
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  tipoDocumentoId: number;
  numeroDocumento: string;
  fechaNacimiento?: string | null; // formato dd/MM/yyyy
  identidadGeneroId: number;
  vinculoUniversidadId?: number | null;
  campusId?: number | null;
  unidadAdministrativaId?: number | null;
  unidadAcademicaId?: number | null;
  correos?: CorreoSolicitanteDto[];
  telefonos?: TelefonoSolicitanteDto[];
}

export interface DatosRemitenteRequest {
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  tipoDocumentoId?: number | null;
  numeroDocumento?: string | null;
  cargoId: number;
  campusId?: number | null;
  unidadAdministrativaId?: number | null;
  unidadAcademicaId?: number | null;
}

export interface SolicitudAcompanamientoRequest {
  tipoSolicitudId: number;
  medioSolicitudId: number;
  observacionesTelefono?: string | null;
  observacionesCorreo?: string | null;
  datosSolicitante: DatosSolicitanteRequest;
  datosRemitente?: DatosRemitenteRequest | null;
  descripcionHechos?: string | null;
  lugarOcurrencia?: string | null;
  tipoLugar?: string | null;
  sedeCampus?: string | null;
  facultad?: string | null;
  bloque?: string | null;
  espacio?: string | null;
  lugarDetalleExterno?: string | null;
  formaOcurrencia?: string | null;
  relacionMisional?: string | null;
  detalleMisional?: string | null;
  fechaOcurrencia?: string | null;
  fechaHechos?: string | null;
  horaHechos?: string | null;
  tiposVbg?: string[];
  agresorIdentificacion?: string | null;
  agresorPrimerNombre?: string | null;
  agresorSegundoNombre?: string | null;
  agresorPrimerApellido?: string | null;
  agresorSegundoApellido?: string | null;
  agresorNombre?: string | null;
  agresorVinculoUdeaId?: number | null;
  agresorVinculoUdea?: string | null;
  agresorOtroVinculoUdea?: string | null;
  agresorVinculoVictimaId?: number | null;
  agresorVinculoVictima?: string | null;
  agresorOtroVinculoVictima?: string | null;
  agresorCorreo?: string | null;
  agresorRemitirUad?: string | null;
  evidenciasResumen?: string | null;
  datosCaso?: any;
}

export interface SolicitudAcompanamientoResponse {
  estadoCorreoReparto?: 'DESACTIVADO' | 'ENVIADO' | 'ERROR';
  id: number;
  codigo: string;
  tipoSolicitud: string;
  idEstadoSolicitud?: number | null;
  estado: string;
  fechaCreacion: string;
  fechaReparto?: string | null;
  fechaHoraReparto?: string | null;
  observacionesTelefono?: string | null;
  observacionesCorreo?: string | null;
  // Para la tabla
  unidadAdministrativa: string;
  profesional: string;
  tipoAsignacion: string;
  tipoServicio?: string | null;
  // Hechos y situación
  descripcionHechos?: string | null;
  descripcion?: string | null;
  lugarOcurrencia?: string | null;
  lugar?: string | null;
  tipoLugar?: string | null;
  relacionMisional?: string | null;
  actividadMisional?: boolean | null;
  fechaOcurrencia?: string | null;
  fechaOcurrenciaRapida?: string | null;
  fechaHechos?: string | null;
  horaHechos?: string | null;
  tiposVbg?: string[];
  tipoViolencia?: string | null;
  hechos?: { descripcion?: string; lugar?: string; fecha?: string }[];
  agresorNombre?: string | null;
  presuntoAgresor?: string | null;
  presuntoPrimerNombre?: string | null;
  presuntoPrimerApellido?: string | null;
  agresorIdentificacion?: string | null;
  agresorVinculoUdeaId?: number | null;
  agresorVinculoUdea?: string | null;
  agresorOtroVinculoUdea?: string | null;
  agresorVinculoVictimaId?: number | null;
  agresorVinculoVictima?: string | null;
  agresorOtroVinculoVictima?: string | null;
  vinculoVictima?: string | null;
  agresorCorreo?: string | null;
  agresorRemitirUad?: string | null;
  evidenciasResumen?: string | null;
  evidenciasArchivos?: any[];
  datosCaso?: any;
  // Solicitante resumen
  nombreSolicitante: string;
  documentoSolicitante: string;
  // Solicitante completo
  discapacidades?: DiscapacidadSearchDto[] | null;
  tipoDocumentoId?: number | null;
  tipoDocumento: string;
  numeroDocumento: string;
  fechaNacimiento: string | null;
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  identidadGeneroId?: number | null;
  identidadGenero: string;
  vinculoUniversidadId?: number | null;
  vinculoUniversidad?: string | null;
  idDepartamentoResidencia?: number | null;
  idCiudadResidencia?: number | null;
  direccionResidencia?: string | null;
  celular: string;
  telefonoAlterno: string;
  correoInstitucional: string;
  correoPersonal: string;
  correos?: CorreoBusquedaDto[];
  telefonos?: TelefonoBusquedaDto[];
  // Remitente
  nombreRemitente: string | null;
  remitenteTipoSolicitud: string;
  remitentePrimerNombre: string;
  remitenteSegundoNombre: string;
  remitentePrimerApellido: string;
  remitenteSegundoApellido: string;
  remitenteCargoId?: number | null;
  remitenteCargo: string;
  remitenteCampusId?: number | null;
  remitenteCampus: string;
  remitenteUnidadAdministrativaId?: number | null;
  remitenteUnidadAdministrativa: string;
  remitenteUnidadAcademicaId?: number | null;
  remitenteUnidadAcademica: string;
  remitenteOtraUnidadAcademica: string;
  remitenteFechaSolicitud: string;
  remitenteTipoDocumentoId?: number | null;
  remitenteTipoDocumento: string;
  remitenteNumeroDocumento: string;
}

export interface PersonaSearchDto {
  id?: number | null;
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  tipoDocumentoId?: number | null;
  numeroDocumento?: string | null;
  fechaNacimiento?: string | null;
  correos?: CorreoBusquedaDto[];
  telefonos?: TelefonoBusquedaDto[];
  sexoId?: number | null;
  ciudadNacimientoId?: number | null;
  departamentoNacimientoId?: number | null;
  discapacidades?: DiscapacidadSearchDto[];
}

export interface DiscapacidadSearchDto {
  idSubTipoDiscapacidad: number;
  subTipo?: string | null;
  tipo?: string | null;
  descripcion: string | null;
}

export interface CorreoBusquedaDto {
  tipoId: number;
  tipo?: string | null;
  correo: string;
  descripcion?: string | null;
}

export interface TelefonoBusquedaDto {
  tipoId: number;
  tipo?: string | null;
  telefono: string;
  descripcion?: string | null;
}

export interface PagedResponseDto<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface UpdateSolicitudDto {
  primerNombre?: string;
  segundoNombre?: string | null;
  primerApellido?: string;
  segundoApellido?: string | null;
  tipoDocumentoId?: number | null;
  numeroDocumento?: string | null;
  fechaNacimiento?: string | null;
  identidadGeneroId?: number | null;
  vinculoUniversidadId?: number | null;
  correos?: {
    tipoId?: number | null;
    tipo?: string | null;
    correo: string;
  }[];
  telefonos?: {
    tipoId?: number | null;
    tipo?: string | null;
    telefono: string;
  }[];
  remitentePrimerNombre?: string | null;
  remitenteSegundoNombre?: string | null;
  remitentePrimerApellido?: string | null;
  remitenteSegundoApellido?: string | null;
  remitenteCargoId?: number | null;
  remitenteCampusId?: number | null;
  remitenteUnidadAdministrativaId?: number | null;
  remitenteUnidadAcademicaId?: number | null;
  remitenteTipoDocumentoId?: number | null;
  remitenteNumeroDocumento?: string | null;
  observacionesTelefono?: string | null;
  observacionesCorreo?: string | null;
  medioSolicitudId?: number | null;
  // Campos de hechos, contexto y agresor
  descripcionHechos?: string | null;
  lugarOcurrencia?: string | null;
  relacionMisional?: string | null;
  fechaOcurrencia?: string | null;
  tiposVbg?: string[];
  agresorIdentificacion?: string | null;
  agresorNombre?: string | null;
  agresorVinculoUdeaId?: number | null;
  agresorVinculoUdea?: string | null;
  agresorOtroVinculoUdea?: string | null;
  agresorVinculoVictimaId?: number | null;
  agresorVinculoVictima?: string | null;
  agresorOtroVinculoVictima?: string | null;
  agresorCorreo?: string | null;
  agresorRemitirUad?: string | null;
  evidenciasResumen?: string | null;
  datosCaso?: any;
}

export interface AsignarSolicitudDto {
  grupoProfesionalId: number;
  idTipoAsignacion: number;
  idTipoServicio: number;
  observaciones: string;
  fechaReparto: string;
}

export interface GrupoProfesionalDto {
  id: number;
  nombre: string;
  activo?: boolean;
  idTipoServicio?: number | null;
}

export interface ContactoTelefonicoDto {
  fecha: string;
  hora?: string;
  jornada: string;
  resultado: string;
  observacion: string;
  citaCreada?: boolean;
  citaId?: number;
  fechaCita?: string;
  horaCita?: string;
}

export interface UltimaCitaDto {
  fechaCita: string | null;
  estadoCita: string | null;
  tieneCitaProgramada: boolean;
}

export interface ContactoTelefonicoRequestDto {
  fecha: string;
  resultado: string;
  observacion: string;
  fechaCita?: string;
  horaCita?: string;
}

export enum EstadoCitaEnum {
  PROGRAMADA = 1,
  CANCELADA = 2,
  REPROGRAMADA = 3,
  ATENDIDA = 4,
  INASISTENCIA = 5
}

export type ResultadoCitaDto = 'ATENDIDA' | 'INASISTENCIA';

export enum VinculoUdeAEnum {
  ESTUDIANTE_PREGRADO = 1,
  ESTUDIANTE_POSGRADO = 2,
  EGRESADO_PREGRADO = 3,
  EGRESADO_POSGRADO = 4,
  PERSONAL_ADMINISTRATIVO = 5,
  DOCENTE_VINCULADO = 6,
  DOCENTE_OCASIONAL = 7,
  DOCENTE_DE_CATEDRA = 8,
  CONTRATISTA = 9,
  OTRO_TIPO_DE_VINCULO = 10,
  DOCENTE_CATEDRA_50 = 11,
  JUBILADO_PENSIONADO = 12,
  PRESTADOR_DE_SERVICIOS = 13,
  EXTERNO = 14
}

export interface CitaDto {
  id: number;
  solicitudId: number;
  codigoSolicitud: string;
  casoId?: number | null;
  codigoCaso?: string | null;
  solicitudTieneCaso?: boolean;
  tipoAtencion?: 'INICIAL' | 'SEGUIMIENTO';
  nombreSolicitante: string;
  tipoDocumento?: string | null;
  documento: string;
  fechaCita: string;
  idEstadoCita: number;
  estadoCita: string;
  motivoEstadoCita?: string;
  observaciones?: string;
  tipoSolicitud: string;
  unidadAdministrativa: string;
  profesional: string;
  unidadAcademica?: string;
  campus?: string;
  identidadGenero?: string;
  celular?: string;
  telefonoAlterno?: string;
  correoInstitucional?: string;
  correoPersonal?: string;
  /** VBG-09-01, solo lectura (VBG-09-02). Ver nota en `CasoDto.grupoAtencion`. */
  grupoAtencion?: string | null;
  /** Verdadero si una persona lo asignó a mano. */
  grupoAtencionManual?: boolean | null;
}

export interface CasoDto {
  id: number;
  codigo: string;
  solicitudId?: number;
  citaId?: number;
  nombreSolicitante: string;
  tipoDocumento?: string | null;
  documento: string;
  fechaCaso?: string;
  fechaReparto?: string | null;
  fechaUltimaAtencion?: string | null;
  estadoCaso?: string;
  tipoSolicitud: string;
  unidadAdministrativa: string;
  profesional: string;
  tipoAsignacion: string;
  unidadAcademica?: string;
  campus?: string;
  identidadGenero?: string;
  celular?: string;
  telefonoAlterno?: string;
  correoInstitucional?: string;
  correoPersonal?: string;
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  fechaNacimiento?: string;
  sexo?: string;
  etnia?: string;
  orientacionSexual?: string;
  eps?: string;
  regimenSalud?: string;
  departamentoNacimiento?: string;
  ciudadNacimiento?: string;
  departamentoResidencia?: string;
  ciudadResidencia?: string;
  direccionResidencia?: string;
  /**
   * VBG-09-01, solo lectura (VBG-09-02). `null`/`undefined` = «Sin calcular».
   * El cálculo real está bloqueado por el pendiente 17 de la matriz (falta la
   * tabla de decisión completa); por ahora solo se muestra el valor que ya
   * trae el caso. En modo de demostración lo provee `CasosSimuladosService`.
   */
  grupoAtencion?: string | null;
  /** Verdadero si una persona lo asignó a mano. */
  grupoAtencionManual?: boolean | null;
  cantidadAtenciones?: number;
  formaOcurrencia?: string | null;
  ambitoOcurrencia?: string | null;
  ambitoOcurrenciaOtro?: string | null;
  idActividadMisional?: number | null;
  agresores?: import('../core/vbg/agresor-registrado').AgresorRegistrado[];
}

export interface CasoResponseDto {
  id: number;
  codigo?: string;
}

export interface AtencionResponseDto {
  id: number;
  casoId: number;
  codigoCaso?: string | null;
  tipoServicio: string | null;
  lugarEntrevistaId: number | null;
}


export interface ReprogramarCitaRequestDto {
  fechaCita: string;
  horaCita: string;
  idMotivoEstadoCita?: number;
  observaciones?: string;
}

export interface CancelarCitaRequestDto {
  idMotivoEstadoCita: number;
  observaciones?: string;
}

export interface CompromisoPersonaRequestDto {
  idatencion: number;
  fechacompromiso: string;
  idtipocompromiso: number;
}

export interface CompromisoProfesionalRequestDto {
  idatencion: number;
  fechacompromiso: string;
  idgrupoprofesional: number;
  idtipocompromiso: number;
}

export interface SeguimientoAtencionRequestDto {
  idAtencion: number;
  idTipoSeguimiento: number;
  fecha: string; // formato ISO 8601 yyyy-MM-ddTHH:mm:ss
  idAccion: number;
  idActividad: number;
  descripcion: string;
  // VBG-08-01..04 / VBG-08-10, M4: especialidad del módulo (Jurídico,
  // Psicojurídico, Psicológico, Psicoorientación), forma provisional
  // pendiente de confirmación del backend.
  especialidad?: string;
  // Decisión provisional del pendiente 16: motivo de cierre en texto libre,
  // no catálogo. Sustituye a `idEstadoSeguimiento`/`idMotivoEstadoSeguimiento`,
  // que quedan opcionales por si el backend aún los espera.
  estado?: string;
  motivoCierre?: string | null;
  idEstadoSeguimiento?: number;
  idMotivoEstadoSeguimiento?: number;
  archivoNombre?: string; // Nombre del archivo
  archivoTipo?: string; // MIME type (ej: application/pdf)
  archivoContenido?: string; // Base64 encoded file content
}

export interface HechoRequestDto {
  fecha?: string | null;
  lugar: string;
  descripcion: string;
}

export interface AgresorVictimaRequestDto {
  primerNombre: string;
  segundoNombre?: string | null;
  primerApellido: string;
  segundoApellido?: string | null;
  idVinculoUniversidad: number;
  idVinculoVictima: number;
}

export interface PersonaAtencionRequestDto {
  idSexo: number;
  idEtnia: number;
  idCiudadResidencia?: number | null;
  direccionResidencia?: string | null;
  correos?: CorreoSolicitanteDto[];
  telefonos?: TelefonoSolicitanteDto[];
}

export interface AtencionContextoRequestDto {
  idUnidadAdministrativa: number;
  idCampus: number;
  idUnidadAcademica: number;
  idVinculoUniversidad: number;
  otroVinculo?: string | null;
  idPrograma: number;
  idEtnia?: number | null;
  idCiudadResidencia?: number | null;
  direccionResidencia?: string | null;
}

export interface AtencionRegistroRequestDto {
  citaId: number;
  idAtencion?: number | null;
  idTipoServicio: number;
  idMunicipioEntrevista?: number | null;
  idLugarEntrevista: number;
  idRegimen: number;
  idEps: number;
  logroAcuerdo?: boolean;
  archivoConsentimientoNombre?: string;
  archivoConsentimientoTipo?: string;
  archivoConsentimientoContenido?: string;
  observacionesTelefono?: string | null;
  observacionesCorreo?: string | null;
  idEstadoAtencion?: number;
}

export interface CompromisosAtencionRequestDto {
  persona?: CompromisoPersonaRequestDto[];
  profesional?: CompromisoProfesionalRequestDto[];
}

export interface CasoAtencionRequestDto {
  idOrientacionSexual: number;
  idIdentidadGenero: number;
  tiempoOcurridoValor: number;
  idTiempoOcurridoUnidad: number;
  idFormaOcurrencia: number;
  idLugarOcurrencia: number;
  violenciaGenero: boolean;
  violenciaMisional: boolean;
  idActividadMisional?: number | null;
  idPrograma?: number | null;
  tipoViolenciaPsicologica?: boolean;
  tipoViolenciaFisica?: boolean;
  tipoViolenciaSexual?: boolean;
  tipoViolenciaInstitucional?: boolean;
  tipoViolenciaEconomicaPatrimonial?: boolean;
  tipoViolenciaSexualInformatica?: boolean;
  tipoViolenciaPorPrejuicio?: boolean;
  modalidadesViolenciaPsicologica?: number[];
  modalidadesViolenciaFisica?: number[];
  modalidadesViolenciaSexual?: number[];
  modalidadesViolenciaInstitucional?: number[];
  modalidadesViolenciaEconomica?: number[];
  modalidadesViolenciaInformatica?: number[];
  modalidadesViolenciaPrejuicio?: number[];
  agresorVictima: AgresorVictimaRequestDto;
}

export interface PestanaDocumentacionRequestDto {
  idCaso: number | null;
  hechos?: HechoRequestDto[];
  hacecuantooccurrio: number;
  idtiempoocurridounidad?: number | null;
  idformaocurrencia?: number | null;
  idciudadhechos?: number | null;
  idlugarocurrencia?: number | null;
  violenciabasadagenero: boolean;
  hechoviolenciaocurrioactividadesmisionales: boolean;
  idactivadmisional?: number | null;
}

export interface PestanaVBGRequestDto {
  idCaso: number | null;
  modalidadesViolenciaPsicologica: number[];
  modalidadesViolenciaFisica: number[];
  modalidadesViolenciaSexual: number[];
  modalidadesViolenciaInstitucional: number[];
  modalidadesViolenciaEconomica: number[];
  modalidadesViolenciaInformatica: number[];
  modalidadesViolenciaPrejuicio: number[];
}

export interface PestanaPresuntoAgresorRequestDto {
  agresores: AgresorVictimaRequestDto[];
  idCaso: number | null;
}

export interface PestanaRegistroAtencionRequestDto {
  casoId: number;
  idAtencion?: number | null;
  idTipoServicio: number;
  idLugarEntrevista: number;
  archivoConsentimientoNombre?: string;
  archivoConsentimientoTipo?: string;
  archivoConsentimientoContenido?: string;
}

export interface RutaAtencionRequestDto {
  idTipoRutaActivacion: number;
  idRutaActivacion: number;
  cual?: string | null;
}

export interface RemisionAtencionRequestDto {
  idTipoRemision: number;
  cual?: string | null;
  fecha?: string | null;
}

export interface PestanaAcuerdosRequestDto {
  idAtencion: number;
  logroAcuerdo: boolean;
  rutas: RutaAtencionRequestDto[];
  remisiones: RemisionAtencionRequestDto[];
}

export interface ApreciacionRequestDto {
  idTipoApreciacion: number;
  descripcion: string;
}

export interface PestanaApreciacionesRequestDto {
  idAtencion: number;
  apreciaciones: ApreciacionRequestDto[];
}

export interface MedidaProteccionRequestDto {
  tipoMedidaId: number;
  subtipoMedidaId: number;
  responsableId: number;
  fechaRegistro: string;
  descripcion: string;
}

export interface PestanaMedidasProteccionRequestDto {
  idAtencion: number;
  medidas: MedidaProteccionRequestDto[];
}

export interface PestanaOtrosCompromisosRequestDto {
  idAtencion: number;
  persona: CompromisoPersonaRequestDto[];
  profesional: CompromisoProfesionalRequestDto[];
}

export interface PestanaSeguimientosRequestDto {
  idAtencion: number;
  seguimientos: SeguimientoAtencionRequestDto[];
}

export interface PestanaEstadoCasoRequestDto {
  idCaso: number;
  idEstadoCaso: number;
}

export interface RegistroOtroCasoRequestDto {
  caso: CasoAtencionRequestDto;
  hechos?: HechoRequestDto[];
}

export interface ActualizarOtroCasoRequestDto {
  idCaso: number;
  caso: CasoAtencionRequestDto;
  hechos?: HechoRequestDto[];
}

export interface OtroCasoDto {
  idCaso: number;
  id: string;
  tiempoHechos: string;
  tiempoOcurridoValor?: number;
  idTiempoOcurridoUnidad?: number;
  tipoViolencia: string;
  subcategoriaViolencia: string;
  descripcion: string;

  idOrientacionSexual?: number | null;
  idIdentidadGenero?: number | null;
  idFormaOcurrencia?: number | null;
  idLugarOcurrencia?: number | null;
  violenciaGenero?: boolean | null;
  violenciaMisional?: boolean | null;
  idActividadMisional?: number | null;

  modalidadesViolenciaPsicologica?: number[];
  modalidadesViolenciaFisica?: number[];
  modalidadesViolenciaSexual?: number[];
  modalidadesViolenciaInstitucional?: number[];
  modalidadesViolenciaEconomica?: number[];
  modalidadesViolenciaInformatica?: number[];
  modalidadesViolenciaPrejuicio?: number[];

  presuntoPrimerNombre?: string | null;
  presuntoSegundoNombre?: string | null;
  presuntoPrimerApellido?: string | null;
  presuntoSegundoApellido?: string | null;
  idVinculoUniversidad?: number | null;
  idVinculoVictima?: number | null;
  hechos?: HechoRequestDto[];
}

@Injectable({ providedIn: 'root' })
export class SolicitudService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/solicitudes`;
  private readonly maestrosUrl = `${environment.apiBaseUrl}/maestros`;
  private readonly citasUrl = `${environment.apiBaseUrl}/citas`;
  private readonly casosUrl = `${environment.apiBaseUrl}/casos`;
  private readonly atencionesUrl = `${environment.apiBaseUrl}/atenciones`;
  private readonly compromisosUrl = `${environment.apiBaseUrl}/compromisos`;

  buscarPersonaPorDocumento(tipoDocumentoId: number, documento: string): Observable<PersonaSearchDto> {
    const params = new HttpParams()
      .set('tipoDocumentoId', String(tipoDocumentoId))
      .set('numeroDocumento', documento);

    return this.http.get<PersonaSearchDto>(`${environment.apiBaseUrl}/personas/documento/${documento}`, { params });
  }

  crearAcompanamiento(request: SolicitudAcompanamientoRequest): Observable<SolicitudAcompanamientoResponse> {
    return this.http.post<SolicitudAcompanamientoResponse>(`${this.apiUrl}/acompanamiento`, request);
  }

  subirEvidencias(id: number, archivos: File[]): Observable<EvidenciaSolicitudDto[]> {
    const formData = new FormData();
    archivos.forEach((archivo) => formData.append('archivos', conTipoDeclarado(archivo), archivo.name));
    return this.http.post<EvidenciaSolicitudDto[]>(`${this.apiUrl}/acompanamiento/${id}/evidencias`, formData);
  }

  listarEvidencias(id: number): Observable<EvidenciaSolicitudDto[]> {
    return this.http.get<EvidenciaSolicitudDto[]>(`${this.apiUrl}/acompanamiento/${id}/evidencias`);
  }

  descargarEvidencia(id: number, evidenciaId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/acompanamiento/${id}/evidencias/${evidenciaId}/descarga`, { responseType: 'blob' });
  }

  obtenerPorId(id: number): Observable<SolicitudAcompanamientoResponse> {
    return this.http.get<SolicitudAcompanamientoResponse>(`${this.apiUrl}/acompanamiento/${id}`);
  }

  listarTodas(idEstadoSolicitud?: number): Observable<SolicitudAcompanamientoResponse[]> {
    let params = new HttpParams();
    if (idEstadoSolicitud != null) {
      params = params.set('idEstadoSolicitud', String(idEstadoSolicitud));
    }
    return this.http.get<SolicitudAcompanamientoResponse[]>(`${this.apiUrl}/acompanamiento`, { params });
  }

  listarPaginadas(page: number, size: number, idEstadoSolicitud?: number, ordenReparto = false): Observable<PagedResponseDto<SolicitudAcompanamientoResponse>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (idEstadoSolicitud != null) {
      params = params.set('idEstadoSolicitud', String(idEstadoSolicitud));
    }
    if (ordenReparto) {
      params = params.set('ordenReparto', 'true');
    }
    return this.http.get<PagedResponseDto<SolicitudAcompanamientoResponse>>(`${this.apiUrl}/acompanamiento/paginado`, { params });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/acompanamiento/${id}`);
  }

  actualizar(id: number, datos: UpdateSolicitudDto): Observable<SolicitudAcompanamientoResponse> {
    return this.http.put<SolicitudAcompanamientoResponse>(`${this.apiUrl}/acompanamiento/${id}`, datos);
  }

  asignar(id: number, datos: AsignarSolicitudDto): Observable<SolicitudAcompanamientoResponse> {
    return this.http.post<SolicitudAcompanamientoResponse>(`${this.apiUrl}/acompanamiento/${id}/asignar`, datos);
  }

  listarTiposAsignacion(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${this.maestrosUrl}/tipos-asignacion`);
  }

  listarTiposServicio(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${this.maestrosUrl}/tipos-servicio`);
  }

  listarGruposProfesionales(): Observable<GrupoProfesionalDto[]> {
    return this.http.get<GrupoProfesionalDto[]>(`${this.apiUrl}/grupos-profesionales`);
  }

  listarContactos(id: number): Observable<ContactoTelefonicoDto[]> {
    return this.http.get<ContactoTelefonicoDto[]>(`${this.apiUrl}/acompanamiento/${id}/contactos`);
  }

  registrarContacto(id: number, datos: ContactoTelefonicoRequestDto): Observable<ContactoTelefonicoDto> {
    return this.http.post<ContactoTelefonicoDto>(`${this.apiUrl}/acompanamiento/${id}/contacto`, datos);
  }

  obtenerUltimaCita(id: number): Observable<UltimaCitaDto> {
    return this.http.get<UltimaCitaDto>(`${this.apiUrl}/acompanamiento/${id}/ultima-cita`);
  }

  listarCitasPaginadas(page: number, size: number, idEstadoCita?: number, excluirEstadoCitaId?: number): Observable<PagedResponseDto<CitaDto>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));

    if (idEstadoCita != null) {
      params = params.set('idEstadoCita', String(idEstadoCita));
    }
    if (excluirEstadoCitaId != null) {
      params = params.set('excluirEstadoCitaId', String(excluirEstadoCitaId));
    }

    return this.http.get<PagedResponseDto<CitaDto>>(`${this.citasUrl}/paginado`, { params });
  }

  listarCitasPendientesDeCaso(page: number, size: number): Observable<PagedResponseDto<CitaDto>> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));

    return this.http.get<PagedResponseDto<CitaDto>>(`${this.citasUrl}/pendientes-caso/paginado`, { params });
  }

  listarHistorialAtenciones(casoId: number): Observable<CitaDto[]> {
    return this.http.get<CitaDto[]>(`${this.citasUrl}/caso/${casoId}/historial`);
  }

  listarCasosPaginados(page: number, size: number): Observable<PagedResponseDto<CasoDto>> {
    const params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));

    return this.http.get<PagedResponseDto<CasoDto>>(`${this.casosUrl}/paginado`, { params });
  }

  obtenerCasoPorId(casoId: number): Observable<CasoDto> {
    return this.http.get<CasoDto>(`${this.casosUrl}/${casoId}`);
  }

  reprogramarCita(id: number, datos: ReprogramarCitaRequestDto): Observable<CitaDto> {
    return this.http.put<CitaDto>(`${this.citasUrl}/${id}/reprogramar`, datos);
  }

  cancelarCita(id: number, datos: CancelarCitaRequestDto): Observable<CitaDto> {
    return this.http.put<CitaDto>(`${this.citasUrl}/${id}/cancelar`, datos);
  }

  registrarResultadoCita(
    id: number,
    datos: { resultado: ResultadoCitaDto; observaciones?: string }
  ): Observable<CitaDto> {
    return this.http.put<CitaDto>(`${this.citasUrl}/${id}/resultado`, datos);
  }

  programarCitaSeguimiento(
    casoId: number,
    datos: { fechaCita: string; horaCita: string }
  ): Observable<CitaDto> {
    return this.http.post<CitaDto>(`${this.citasUrl}/caso/${casoId}/seguimientos`, datos);
  }

  listarMotivosEstadoCita(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${environment.apiBaseUrl}/maestros/motivos-estado-cita`);
  }

  listarTiposMedida(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${environment.apiBaseUrl}/maestros/tipos-medida`);
  }

  listarSubTiposMedida(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${environment.apiBaseUrl}/maestros/subtipos-medida`);
  }

  listarSubTiposMedidaPorTipo(tipoId: number): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${environment.apiBaseUrl}/maestros/subtipos-medida/${tipoId}`);
  }

  listarResponsablesMedida(): Observable<MaestroDto[]> {
    return this.http.get<MaestroDto[]>(`${environment.apiBaseUrl}/maestros/responsables-medida`);
  }

  crearCompromisoPersona(datos: CompromisoPersonaRequestDto): Observable<unknown> {
    return this.http.post(`${this.compromisosUrl}/persona`, datos);
  }

  crearCompromisoProfesional(datos: CompromisoProfesionalRequestDto): Observable<unknown> {
    return this.http.post(`${this.compromisosUrl}/profesional`, datos);
  }

  registrarPestana(tabIndex: number, datos: any): Observable<any> {
    if (tabIndex <= 4) {
      return this.http.post<any>(`${this.casosUrl}/pestana/${tabIndex}`, datos);
    } else {
      const indiceEndpoint = tabIndex >= 8 ? tabIndex + 1 : tabIndex;
      return this.http.post<any>(`${this.atencionesUrl}/pestana/${indiceEndpoint}`, datos);
    }
  }

  registrarPestanaAtencion(
    tabIndex: number,
    datos: unknown
  ): Observable<{ id?: number; codigo?: string } | null> {
    const pestanas: Record<number, { recurso: 'casos' | 'atenciones'; indice: number }> = {
      0: { recurso: 'casos', indice: 0 },
      1: { recurso: 'atenciones', indice: 5 },
      2: { recurso: 'casos', indice: 4 },
      3: { recurso: 'atenciones', indice: 6 },
      4: { recurso: 'atenciones', indice: 7 },
      5: { recurso: 'atenciones', indice: 9 },
      6: { recurso: 'atenciones', indice: 10 },
      7: { recurso: 'atenciones', indice: 11 }
    };
    const pestana = pestanas[tabIndex];

    if (!pestana) {
      throw new Error(`Pestaña de Equipo de Atención no soportada: ${tabIndex}`);
    }

    const url = pestana.recurso === 'casos' ? this.casosUrl : this.atencionesUrl;
    return this.http.post<{ id?: number; codigo?: string } | null>(
      `${url}/pestana/${pestana.indice}`,
      datos
    );
  }

  obtenerAtencionPorCita(citaId: number): Observable<AtencionResponseDto> {
    return this.http.get<AtencionResponseDto>(`${this.atencionesUrl}/cita/${citaId}`);
  }

  crearSeguimiento(datos: SeguimientoAtencionRequestDto): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/seguimientos`, datos);
  }

  /**
   * Convierte un archivo (File) a base64 string
   * @param file El archivo a convertir
   * @returns Promise que resuelve con el contenido en base64
   */
  convertirArchivoABase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsArrayBuffer(file);
      reader.onload = () => {
        const arrayBuffer = reader.result as ArrayBuffer;
        const bytes = new Uint8Array(arrayBuffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        resolve(base64);
      };
      reader.onerror = (error) => {
        reject(error);
      };
    });
  }
}
