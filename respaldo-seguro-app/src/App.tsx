import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GestorAppsEsenciales } from './components/GestorAppsEsenciales';
import { ModalPlanes } from './components/ModalPlanes';
import { SemaforoCard } from './components/SemaforoCard';
import { evaluarProteccion } from './services/evaluadorProteccion';
import { cargarEstadoLocal, guardarEstadoLocal } from './services/estadoInicial';
import { googleDriveService } from './services/googleDriveService';
import { EstadoRespaldo, PlanUsuario } from './types/respaldo';

type VistaActiva = 'tablero' | 'simulacro' | 'rescate';
type PerfilDestino = 'proyectos' | 'documentos';

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '';

function formatearEtiquetaFecha(fecha: Date): string {
  const yyyy = fecha.getFullYear();
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  const hh = String(fecha.getHours()).padStart(2, '0');
  const min = String(fecha.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}_${hh}-${min}`;
}

export function App() {
  const [estado, setEstado] = useState<EstadoRespaldo>(() => cargarEstadoLocal());
  const [vista, setVista] = useState<VistaActiva>('tablero');
  const [mostrarPlanes, setMostrarPlanes] = useState<boolean>(false);
  const [ocupado, setOcupado] = useState<boolean>(false);
  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);
  const [errorEstado, setErrorEstado] = useState<string | null>(null);
  const [carpetaRaizUrl, setCarpetaRaizUrl] = useState<string | null>(null);
  const [perfilSubidaActual, setPerfilSubidaActual] = useState<PerfilDestino>('proyectos');
  const [checklistRescate, setChecklistRescate] = useState<Record<string, boolean>>({
    chip: false,
    dispositivo: false,
    cuentas: false,
    archivos: false,
  });

  const inputArchivosRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    guardarEstadoLocal(estado);
  }, [estado]);

  const diagnostico = useMemo(() => evaluarProteccion(estado), [estado]);

  const limpiarMensajes = () => {
    setMensajeEstado(null);
    setErrorEstado(null);
  };

  const asegurarSesionDrive = async (): Promise<boolean> => {
    if (googleDriveService.getAccessToken()) {
      return true;
    }

    await googleDriveService.solicitarAutorizacionDriveFile(CLIENT_ID);
    const email = await googleDriveService.obtenerEmailUsuario();
    const raizId = await googleDriveService.asegurarCarpetaRaiz();
    setCarpetaRaizUrl(`https://drive.google.com/drive/folders/${raizId}`);

    const estadoRemoto = await googleDriveService.leerEstadoDesdeDrive();
    if (estadoRemoto) {
      const estadoFusionado: EstadoRespaldo = {
        ...estadoRemoto,
        driveConectado: true,
        emailCuenta: email ?? estadoRemoto.emailCuenta,
        actualizadoEnIso: new Date().toISOString(),
      };
      setEstado(estadoFusionado);
      await googleDriveService.guardarEstadoEnDrive(estadoFusionado);
    } else {
      setEstado((prev) => ({
        ...prev,
        driveConectado: true,
        emailCuenta: email ?? prev.emailCuenta,
        actualizadoEnIso: new Date().toISOString(),
      }));
    }

    return true;
  };

  const manejarConectarDrive = async () => {
    limpiarMensajes();
    setOcupado(true);
    try {
      await asegurarSesionDrive();
      setMensajeEstado('Google Drive conectado y carpeta RespaldoSeguro_App lista.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo conectar con Google Drive.';
      setErrorEstado(msg);
    } finally {
      setOcupado(false);
    }
  };

  const confirmarFotos = async () => {
    limpiarMensajes();
    setOcupado(true);
    try {
      const ahoraIso = new Date().toISOString();
      const nuevoEstado: EstadoRespaldo = {
        ...estado,
        autoguardadoFotosConfirmadoEnIso: ahoraIso,
        actualizadoEnIso: ahoraIso,
      };
      setEstado(nuevoEstado);

      if (googleDriveService.getAccessToken()) {
        await googleDriveService.guardarEstadoEnDrive(nuevoEstado);
      }

      setMensajeEstado('Confirmación de autoguardado de fotos registrada.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar la confirmación.';
      setErrorEstado(msg);
    } finally {
      setOcupado(false);
    }
  };

  const abrirSelectorArchivos = (perfil: PerfilDestino) => {
    limpiarMensajes();

    if (estado.plan === 'free' && perfil === 'documentos' && estado.perfiles.proyectos.totalArchivos > 0) {
      setMensajeEstado(
        'En el Plan Gratis tienes 1 carpeta activa de respaldo (Proyectos). Activa Pro para respaldar múltiples carpetas y documentos.'
      );
      setMostrarPlanes(true);
      return;
    }

    setPerfilSubidaActual(perfil);
    inputArchivosRef.current?.click();
  };

  const manejarArchivosSeleccionados = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivosLista = event.target.files;
    if (!archivosLista || archivosLista.length === 0) return;

    const archivos = Array.from(archivosLista);
    event.target.value = '';

    limpiarMensajes();
    setOcupado(true);

    try {
      await asegurarSesionDrive();
      const raizId = await googleDriveService.asegurarCarpetaRaiz();
      setCarpetaRaizUrl(`https://drive.google.com/drive/folders/${raizId}`);

      const nombreCategoria = perfilSubidaActual === 'proyectos' ? 'Proyectos' : 'Documentos_Criticos';
      const etiquetaCarpeta = formatearEtiquetaFecha(new Date());

      const carpetaCategoriaId = await googleDriveService.crearCarpeta(nombreCategoria, raizId);
      const carpetaRespaldoId = await googleDriveService.crearCarpeta(etiquetaCarpeta, carpetaCategoriaId);

      let bytesSubidos = 0;
      for (let i = 0; i < archivos.length; i++) {
        const archivo = archivos[i];
        setMensajeEstado(`Subiendo (${i + 1}/${archivos.length}): ${archivo.name}...`);
        await googleDriveService.subirArchivoEnCarpeta(archivo, carpetaRespaldoId);
        bytesSubidos += archivo.size;
      }

      const ahoraIso = new Date().toISOString();
      const perfilAnterior = estado.perfiles[perfilSubidaActual];
      const maxHistorial = estado.plan === 'free' ? 1 : 5;
      const historialActualizado = [etiquetaCarpeta, ...perfilAnterior.historial].slice(0, maxHistorial);

      const nuevoEstado: EstadoRespaldo = {
        ...estado,
        driveConectado: true,
        actualizadoEnIso: ahoraIso,
        perfiles: {
          ...estado.perfiles,
          [perfilSubidaActual]: {
            ...perfilAnterior,
            carpetaDriveId: carpetaCategoriaId,
            ultimoRespaldoIso: ahoraIso,
            totalArchivos: perfilAnterior.totalArchivos + archivos.length,
            tamanoBytes: perfilAnterior.tamanoBytes + bytesSubidos,
            historial: historialActualizado,
          },
        },
      };

      setEstado(nuevoEstado);
      await googleDriveService.guardarEstadoEnDrive(nuevoEstado);
      setMensajeEstado(
        `Listo: se respaldaron ${archivos.length} archivo(s) en ${nombreCategoria}/${etiquetaCarpeta}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ocurrió un error al subir los archivos.';
      setErrorEstado(msg);
    } finally {
      setOcupado(false);
    }
  };

  const guardarAppsEsenciales = async (appsSeleccionadas: string[]) => {
    limpiarMensajes();
    setOcupado(true);
    try {
      const ahora = new Date();
      const ahoraIso = ahora.toISOString();
      const etiqueta = formatearEtiquetaFecha(ahora);

      let archivoTxtId = estado.inventarioApps.archivoTxtId;

      if (googleDriveService.getAccessToken() || CLIENT_ID) {
        await asegurarSesionDrive();
        const raizId = await googleDriveService.asegurarCarpetaRaiz();
        setCarpetaRaizUrl(`https://drive.google.com/drive/folders/${raizId}`);
        const carpetaInventarioId = await googleDriveService.crearCarpeta('Inventario_Apps', raizId);

        const contenidoTxt = [
          `Inventario de Apps Esenciales (${ahora.toLocaleString('es-MX')})`,
          '----------------------------------------',
          ...(appsSeleccionadas.length > 0
            ? appsSeleccionadas.map((appNombre, idx) => `${idx + 1}. ${appNombre}`)
            : ['Sin apps registradas aún.']),
        ].join('\n');

        const blobTxt = new Blob([contenidoTxt], { type: 'text/plain;charset=utf-8' });
        const archivoTxt = new File([blobTxt], `apps_esenciales_${etiqueta}.txt`, {
          type: 'text/plain',
        });

        const subidoTxt = await googleDriveService.subirArchivoEnCarpeta(
          archivoTxt,
          carpetaInventarioId
        );
        archivoTxtId = subidoTxt.id;
      }

      const nuevoEstado: EstadoRespaldo = {
        ...estado,
        actualizadoEnIso: ahoraIso,
        inventarioApps: {
          ultimoActualizadoIso: ahoraIso,
          cantidadApps: appsSeleccionadas.length,
          appsGuardadas: appsSeleccionadas,
          archivoTxtId,
        },
      };

      setEstado(nuevoEstado);
      if (googleDriveService.getAccessToken()) {
        await googleDriveService.guardarEstadoEnDrive(nuevoEstado);
      }

      setMensajeEstado('Lista personalizada de apps esenciales guardada.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar el inventario de apps.';
      setErrorEstado(msg);
    } finally {
      setOcupado(false);
    }
  };

  const manejarSeleccionPlan = async (nuevoPlan: PlanUsuario) => {
    limpiarMensajes();
    const ahoraIso = new Date().toISOString();
    const estadoActualizado: EstadoRespaldo = {
      ...estado,
      plan: nuevoPlan,
      actualizadoEnIso: ahoraIso,
    };

    setEstado(estadoActualizado);
    setMostrarPlanes(false);

    if (googleDriveService.getAccessToken()) {
      try {
        await googleDriveService.guardarEstadoEnDrive(estadoActualizado);
      } catch {
        // Si falla la sincronización remota, el cambio queda guardado localmente
      }
    }

    const etiquetaPlan =
      nuevoPlan === 'free'
        ? 'Plan Gratis ($0 MXN)'
        : nuevoPlan === 'pro_monthly'
          ? 'Plan Pro Mensual ($49 MXN/mes)'
          : 'Plan Pro Anual ($399 MXN/año)';

    setMensajeEstado(`Plan actualizado a: ${etiquetaPlan}.`);
  };

  const sincronizarRescateDesdeDrive = async () => {
    limpiarMensajes();
    setOcupado(true);
    try {
      await asegurarSesionDrive();
      const raizId = await googleDriveService.asegurarCarpetaRaiz();
      setCarpetaRaizUrl(`https://drive.google.com/drive/folders/${raizId}`);
      const estadoRemoto = await googleDriveService.leerEstadoDesdeDrive();

      if (estadoRemoto) {
        const restaurado: EstadoRespaldo = {
          ...estadoRemoto,
          driveConectado: true,
        };
        setEstado(restaurado);
        guardarEstadoLocal(restaurado);
        setMensajeEstado('Respaldo sincronizado desde tu Google Drive.');
      } else {
        setMensajeEstado('Carpeta RespaldoSeguro_App lista, aún no hay estado previo guardado.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo leer el respaldo desde Drive.';
      setErrorEstado(msg);
    } finally {
      setOcupado(false);
    }
  };

  const alternarPasoRescate = (clave: string) => {
    setChecklistRescate((prev) => ({ ...prev, [clave]: !prev[clave] }));
  };

  return (
    <main
      style={{
        maxWidth: '520px',
        margin: '0 auto',
        padding: '18px 16px 40px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#0f172a',
      }}
    >
      <input
        ref={inputArchivosRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={manejarArchivosSeleccionados}
      />

      <header
        style={{
          marginBottom: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '10px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '22px' }}>RespaldoSeguro</h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>
            Tu celular se puede perder; tu información y tus proyectos, no.
          </p>
          {estado.emailCuenta && (
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#15803d', fontWeight: 600 }}>
              Cuenta vinculada: {estado.emailCuenta}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMostrarPlanes(true)}
          style={{
            backgroundColor: '#eff6ff',
            color: '#1d4ed8',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            padding: '7px 10px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          Ver planes
        </button>
      </header>

      {mensajeEstado && (
        <div
          style={{
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e40af',
            padding: '10px 12px',
            borderRadius: '10px',
            fontSize: '13px',
            marginBottom: '12px',
          }}
        >
          {mensajeEstado}
        </div>
      )}

      {errorEstado && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '10px 12px',
            borderRadius: '10px',
            fontSize: '13px',
            marginBottom: '12px',
          }}
        >
          {errorEstado}
        </div>
      )}

      <nav style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => setVista('tablero')}
          style={{
            flex: 1,
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            backgroundColor: vista === 'tablero' ? '#0f172a' : '#ffffff',
            color: vista === 'tablero' ? '#ffffff' : '#0f172a',
            fontWeight: 600,
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Protección
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => setVista('simulacro')}
          style={{
            flex: 1,
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            backgroundColor: vista === 'simulacro' ? '#0f172a' : '#ffffff',
            color: vista === 'simulacro' ? '#ffffff' : '#0f172a',
            fontWeight: 600,
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Simulacro
        </button>
        <button
          type="button"
          disabled={ocupado}
          onClick={() => setVista('rescate')}
          style={{
            flex: 1,
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #dc2626',
            backgroundColor: vista === 'rescate' ? '#dc2626' : '#fef2f2',
            color: vista === 'rescate' ? '#ffffff' : '#b91c1c',
            fontWeight: 700,
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          Modo Rescate
        </button>
      </nav>

      {vista === 'tablero' && (
        <>
          <SemaforoCard
            diagnostico={diagnostico}
            plan={estado.plan}
            driveConectado={estado.driveConectado}
            onConectarDriveSimulado={manejarConectarDrive}
            onAbrirSimulacro={() => setVista('simulacro')}
          />

          <section
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '14px',
              marginBottom: '12px',
              backgroundColor: '#ffffff',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>1. Autoguardado de fotos y videos</h3>
            <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#475569' }}>
              {estado.autoguardadoFotosConfirmadoEnIso
                ? `Última confirmación: ${new Date(estado.autoguardadoFotosConfirmadoEnIso).toLocaleDateString('es-MX')}`
                : 'Aún no has confirmado si tu respaldo de fotos está activo.'}
            </p>
            <button
              type="button"
              disabled={ocupado}
              onClick={confirmarFotos}
              style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Confirmar que mis fotos se respaldan
            </button>
          </section>

          <section
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '14px',
              marginBottom: '12px',
              backgroundColor: '#ffffff',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>2. Proyectos y carpetas de trabajo</h3>
            <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#475569' }}>
              Archivos respaldados: <strong>{estado.perfiles.proyectos.totalArchivos}</strong> · Último respaldo:{' '}
              <strong>
                {estado.perfiles.proyectos.ultimoRespaldoIso
                  ? new Date(estado.perfiles.proyectos.ultimoRespaldoIso).toLocaleDateString('es-MX')
                  : 'Pendiente'}
              </strong>
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => abrirSelectorArchivos('proyectos')}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {ocupado ? 'Procesando...' : 'Subir archivos de proyectos'}
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => abrirSelectorArchivos('documentos')}
                style={{
                  backgroundColor: '#f1f5f9',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Respaldar documentos ({estado.perfiles.documentos.totalArchivos})
              </button>
            </div>
          </section>

          <GestorAppsEsenciales
            appsGuardadas={estado.inventarioApps.appsGuardadas}
            ultimoActualizadoIso={estado.inventarioApps.ultimoActualizadoIso}
            ocupado={ocupado}
            onGuardarApps={guardarAppsEsenciales}
          />
        </>
      )}

      {vista === 'simulacro' && (
        <section style={{ border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', backgroundColor: '#fff' }}>
          <h2 style={{ marginTop: 0, fontSize: '18px' }}>Simulacro de pérdida hoy</h2>
          <p style={{ fontSize: '13px', color: '#475569' }}>
            Revisa qué podrías rescatar de inmediato y qué tendrías en riesgo si hoy perdieras tu equipo:
          </p>

          <h3 style={{ fontSize: '14px', color: '#15803d', marginBottom: '6px' }}>Lo que SÍ recuperarías hoy:</h3>
          {diagnostico.loQueRecuperariasHoy.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#64748b' }}>Aún no has registrado respaldos o verificaciones.</p>
          ) : (
            <ul style={{ marginTop: 0, paddingLeft: '18px', fontSize: '13px' }}>
              {diagnostico.loQueRecuperariasHoy.map((item) => (
                <li key={item} style={{ marginBottom: '4px' }}>
                  {item}
                </li>
              ))}
            </ul>
          )}

          <h3 style={{ fontSize: '14px', color: '#b91c1c', marginBottom: '6px' }}>Lo que podría fallar o faltar hoy:</h3>
          <ul style={{ marginTop: 0, paddingLeft: '18px', fontSize: '13px' }}>
            {diagnostico.loQuePerderiasHoy.map((item) => (
              <li key={item} style={{ marginBottom: '4px' }}>
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      {vista === 'rescate' && (
        <section style={{ border: '1px solid #fecaca', borderRadius: '12px', padding: '16px', backgroundColor: '#fff' }}>
          <h2 style={{ marginTop: 0, fontSize: '18px', color: '#b91c1c' }}>Modo Rescate paso a paso</h2>
          <p style={{ fontSize: '13px', color: '#475569' }}>
            Sigue este orden para proteger tu cuenta y recuperar tus archivos y proyectos en otro dispositivo:
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <button
              type="button"
              disabled={ocupado}
              onClick={sincronizarRescateDesdeDrive}
              style={{
                backgroundColor: '#0f172a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 12px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {ocupado ? 'Sincronizando...' : 'Sincronizar respaldo desde Drive'}
            </button>

            {carpetaRaizUrl && (
              <a
                href={carpetaRaizUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#1d4ed8',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  padding: '9px 12px',
                  fontSize: '13px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                Abrir RespaldoSeguro_App en Drive
              </a>
            )}
          </div>

          {[
            {
              id: 'chip',
              texto: '1. Contacta a tu operador móvil para reportar el robo o extravío y bloquear tu línea.',
            },
            {
              id: 'dispositivo',
              texto: '2. Entra a Encontrar mi dispositivo de Google para ubicar, bloquear o borrar el equipo.',
            },
            {
              id: 'cuentas',
              texto: '3. Cambia contraseñas de correo principal, WhatsApp y aplicaciones financieras.',
            },
            {
              id: 'archivos',
              texto: '4. Abre tu carpeta RespaldoSeguro_App en Google Drive para descargar proyectos y ver tus apps.',
            },
          ].map((paso) => (
            <label
              key={paso.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '10px',
                borderRadius: '8px',
                backgroundColor: '#f8fafc',
                marginBottom: '8px',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={!!checklistRescate[paso.id]}
                onChange={() => alternarPasoRescate(paso.id)}
                style={{ marginTop: '2px' }}
              />
              <span>{paso.texto}</span>
            </label>
          ))}

          <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0', fontSize: '13px' }}>
            <div>
              <strong>Último respaldo de proyectos:</strong>{' '}
              {estado.perfiles.proyectos.ultimoRespaldoIso
                ? `${new Date(estado.perfiles.proyectos.ultimoRespaldoIso).toLocaleString('es-MX')} (${estado.perfiles.proyectos.totalArchivos} archivos)`
                : 'Sin registro'}
            </div>
            <div style={{ marginTop: '4px' }}>
              <strong>Historial reciente:</strong>{' '}
              {estado.perfiles.proyectos.historial.length > 0
                ? estado.perfiles.proyectos.historial.join(', ')
                : 'Ninguno'}
            </div>
          </div>

          {estado.inventarioApps.appsGuardadas.length > 0 && (
            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
              <strong style={{ fontSize: '13px' }}>Apps esenciales guardadas:</strong>
              <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#334155' }}>
                {estado.inventarioApps.appsGuardadas.join(' · ')}
              </p>
            </div>
          )}
        </section>
      )}

      {mostrarPlanes && (
        <ModalPlanes
          planActual={estado.plan}
          onCerrar={() => setMostrarPlanes(false)}
          onSeleccionarPlan={manejarSeleccionPlan}
        />
      )}
    </main>
  );
}

export default App;