export type PlanUsuario = 'free' | 'pro_monthly' | 'pro_annual';

export type NivelSemaforo = 'verde' | 'amarillo' | 'rojo';

export interface PerfilRespaldo {
  id: 'proyectos' | 'documentos';
  etiqueta: string;
  carpetaDriveId: string | null;
  ultimoRespaldoIso: string | null;
  totalArchivos: number;
  tamanoBytes: number;
  historial: string[];
}

export interface InventarioAppsInfo {
  ultimoActualizadoIso: string | null;
  cantidadApps: number;
  appsGuardadas: string[];
  archivoTxtId: string | null;
}

export interface EstadoRespaldo {
  versionEsquema: number;
  actualizadoEnIso: string;
  plan: PlanUsuario;
  driveConectado: boolean;
  emailCuenta: string | null;
  autoguardadoFotosConfirmadoEnIso: string | null;
  perfiles: {
    proyectos: PerfilRespaldo;
    documentos: PerfilRespaldo;
  };
  inventarioApps: InventarioAppsInfo;
}

export interface DiagnosticoProteccion {
  porcentaje: number;
  semaforo: NivelSemaforo;
  resumenEstado: string;
  loQueRecuperariasHoy: string[];
  loQuePerderiasHoy: string[];
  diasSinRespaldoProyectos: number | null;
  diasSinRevisarFotos: number | null;
}
