import { EstadoRespaldo } from '../types/respaldo';

const SCOPE_DRIVE_FILE = 'https://www.googleapis.com/auth/drive.file';
const CARPETA_RAIZ_NOMBRE = 'RespaldoSeguro_App';
const ARCHIVO_ESTADO_NOMBRE = 'estado_respaldo.json';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface TokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

interface DriveFileItem {
  id: string;
  name: string;
  mimeType?: string;
}

export class GoogleDriveService {
  private accessToken: string | null = null;
  private carpetaRaizId: string | null = null;

  public setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  public solicitarAutorizacionDriveFile(clientId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!clientId) {
        reject(new Error('Falta configurar VITE_GOOGLE_CLIENT_ID en las variables de entorno.'));
        return;
      }

      const initTokenClient = window.google?.accounts?.oauth2?.initTokenClient;
      if (!initTokenClient) {
        reject(new Error('El SDK de Google Identity Services no ha terminado de cargar.'));
        return;
      }

      const tokenClient = initTokenClient({
        client_id: clientId,
        scope: SCOPE_DRIVE_FILE,
        callback: (response: GoogleTokenResponse) => {
          if (response.error || !response.access_token) {
            reject(new Error(response.error ?? 'No se obtuvo autorización de Google Drive.'));
            return;
          }
          this.accessToken = response.access_token;
          resolve(response.access_token);
        },
      });

      tokenClient.requestAccessToken({ prompt: 'consent' });
    });
  }

  public async obtenerEmailUsuario(): Promise<string | null> {
    if (!this.accessToken) return null;
    try {
      const resp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${this.accessToken}` },
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as { email?: string };
      return data.email ?? null;
    } catch {
      return null;
    }
  }

  private async peticionDrive<T>(url: string, init?: RequestInit): Promise<T> {
    if (!this.accessToken) {
      throw new Error('Sesión de Google Drive no activa.');
    }

    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${this.accessToken}`);

    const respuesta = await fetch(url, { ...init, headers });
    if (!respuesta.ok) {
      const detalle = await respuesta.text();
      throw new Error(`Error en Google Drive (${respuesta.status}): ${detalle}`);
    }

    return (await respuesta.json()) as T;
  }

  public async buscarCarpeta(nombre: string, parentId?: string): Promise<string | null> {
    const filtros = [
      `name = '${nombre.replace(/'/g, "\\'")}'`,
      `mimeType = 'application/vnd.google-apps.folder'`,
      `trashed = false`,
    ];
    if (parentId) {
      filtros.push(`'${parentId}' in parents`);
    }

    const query = encodeURIComponent(filtros.join(' and '));
    const data = await this.peticionDrive<{ files?: DriveFileItem[] }>(
      `${DRIVE_API_BASE}/files?q=${query}&fields=files(id,name)&pageSize=1`
    );

    return data.files && data.files.length > 0 ? data.files[0].id : null;
  }

  public async crearCarpeta(nombre: string, parentId?: string): Promise<string> {
    const existente = await this.buscarCarpeta(nombre, parentId);
    if (existente) return existente;

    const cuerpo: { name: string; mimeType: string; parents?: string[] } = {
      name: nombre,
      mimeType: 'application/vnd.google-apps.folder',
    };
    if (parentId) {
      cuerpo.parents = [parentId];
    }

    const creada = await this.peticionDrive<DriveFileItem>(`${DRIVE_API_BASE}/files?fields=id,name`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });

    return creada.id;
  }

  public async asegurarCarpetaRaiz(): Promise<string> {
    if (this.carpetaRaizId) {
      return this.carpetaRaizId;
    }
    const id = await this.crearCarpeta(CARPETA_RAIZ_NOMBRE);
    this.carpetaRaizId = id;
    return id;
  }

  public async subirArchivoEnCarpeta(
    archivo: File,
    carpetaPadreId: string,
    nombrePersonalizado?: string
  ): Promise<DriveFileItem> {
    if (!this.accessToken) {
      throw new Error('Sesión de Google Drive no activa.');
    }

    const nombreFinal = nombrePersonalizado ?? archivo.name;
    const metadata = {
      name: nombreFinal,
      parents: [carpetaPadreId],
    };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    formData.append('file', archivo);

    const respuesta = await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
      body: formData,
    });

    if (!respuesta.ok) {
      const detalle = await respuesta.text();
      throw new Error(`No se pudo subir "${nombreFinal}" a Google Drive (${respuesta.status}): ${detalle}`);
    }

    return (await respuesta.json()) as DriveFileItem;
  }

  public async guardarEstadoEnDrive(estado: EstadoRespaldo): Promise<string> {
    const raizId = await this.asegurarCarpetaRaiz();
    const contenidoJson = JSON.stringify(estado, null, 2);
    const blob = new Blob([contenidoJson], { type: 'application/json' });
    const archivoEstado = new File([blob], ARCHIVO_ESTADO_NOMBRE, { type: 'application/json' });

    const query = encodeURIComponent(
      `name = '${ARCHIVO_ESTADO_NOMBRE}' and '${raizId}' in parents and trashed = false`
    );
    const existentes = await this.peticionDrive<{ files?: DriveFileItem[] }>(
      `${DRIVE_API_BASE}/files?q=${query}&fields=files(id,name)&pageSize=1`
    );

    if (existentes.files && existentes.files.length > 0 && this.accessToken) {
      const fileId = existentes.files[0].id;
      const actualizarResp = await fetch(
        `${DRIVE_UPLOAD_BASE}/files/${fileId}?uploadType=media`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: contenidoJson,
        }
      );

      if (!actualizarResp.ok) {
        throw new Error(`Error al actualizar ${ARCHIVO_ESTADO_NOMBRE} en Drive.`);
      }
      return fileId;
    }

    const creado = await this.subirArchivoEnCarpeta(archivoEstado, raizId, ARCHIVO_ESTADO_NOMBRE);
    return creado.id;
  }

  public async leerEstadoDesdeDrive(): Promise<EstadoRespaldo | null> {
    if (!this.accessToken) return null;
    const raizId = await this.asegurarCarpetaRaiz();

    const query = encodeURIComponent(
      `name = '${ARCHIVO_ESTADO_NOMBRE}' and '${raizId}' in parents and trashed = false`
    );
    const existentes = await this.peticionDrive<{ files?: DriveFileItem[] }>(
      `${DRIVE_API_BASE}/files?q=${query}&fields=files(id,name)&pageSize=1`
    );

    if (!existentes.files || existentes.files.length === 0) {
      return null;
    }

    const fileId = existentes.files[0].id;
    const contenidoResp = await fetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!contenidoResp.ok) {
      throw new Error('No se pudo leer el archivo de estado desde Google Drive.');
    }

    return (await contenidoResp.json()) as EstadoRespaldo;
  }
}

export const googleDriveService = new GoogleDriveService();
