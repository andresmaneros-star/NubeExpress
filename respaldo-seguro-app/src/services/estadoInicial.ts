import { EstadoRespaldo } from '../types/respaldo';

const CLAVE_STORAGE = 'respaldo_seguro_estado_v1';

export function crearEstadoInicial(): EstadoRespaldo {
  const ahora = new Date().toISOString();

  return {
    versionEsquema: 1,
    actualizadoEnIso: ahora,
    plan: 'free',
    driveConectado: false,
    emailCuenta: null,
    autoguardadoFotosConfirmadoEnIso: null,
    perfiles: {
      proyectos: {
        id: 'proyectos',
        etiqueta: 'Proyectos y Trabajo',
        carpetaDriveId: null,
        ultimoRespaldoIso: null,
        totalArchivos: 0,
        tamanoBytes: 0,
        historial: [],
      },
      documentos: {
        id: 'documentos',
        etiqueta: 'Documentos Críticos',
        carpetaDriveId: null,
        ultimoRespaldoIso: null,
        totalArchivos: 0,
        tamanoBytes: 0,
        historial: [],
      },
    },
    inventarioApps: {
      ultimoActualizadoIso: null,
      cantidadApps: 0,
      appsGuardadas: [],
      archivoTxtId: null,
    },
  };
}

export function cargarEstadoLocal(): EstadoRespaldo {
  try {
    const crudo = localStorage.getItem(CLAVE_STORAGE);
    if (!crudo) return crearEstadoInicial();
    const parseado = JSON.parse(crudo) as EstadoRespaldo;
    return {
      ...crearEstadoInicial(),
      ...parseado,
      perfiles: {
        ...crearEstadoInicial().perfiles,
        ...(parseado.perfiles || {}),
      },
      inventarioApps: {
        ...crearEstadoInicial().inventarioApps,
        ...(parseado.inventarioApps || {}),
      },
    };
  } catch {
    return crearEstadoInicial();
  }
}

export function guardarEstadoLocal(estado: EstadoRespaldo): void {
  try {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(estado));
  } catch {
    // Si el almacenamiento local está lleno o restringido, evitamos romper la app
  }
}
