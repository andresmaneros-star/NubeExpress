import React, { useEffect, useMemo, useState } from 'react';
import { SemaforoCard } from './components/SemaforoCard';
import { evaluarProteccion } from './services/evaluadorProteccion';
import { cargarEstadoLocal, guardarEstadoLocal } from './services/estadoInicial';
import { EstadoRespaldo } from './types/respaldo';

type VistaActiva = 'tablero' | 'simulacro' | 'rescate';

export function App() {
  const [estado, setEstado] = useState<EstadoRespaldo>(() => cargarEstadoLocal());
  const [vista, setVista] = useState<VistaActiva>('tablero');
  const [checklistRescate, setChecklistRescate] = useState<Record<string, boolean>>({
    chip: false,
    dispositivo: false,
    cuentas: false,
    archivos: false,
  });

  useEffect(() => {
    guardarEstadoLocal(estado);
  }, [estado]);

  const diagnostico = useMemo(() => evaluarProteccion(estado), [estado]);

  const conectarDrive = () => {
    setEstado((prev) => ({
      ...prev,
      driveConectado: true,
      emailCuenta: prev.emailCuenta ?? 'usuario.cuenta@gmail.com',
      actualizadoEnIso: new Date().toISOString(),
    }));
  };

  const confirmarFotos = () => {
    setEstado((prev) => ({
      ...prev,
      autoguardadoFotosConfirmadoEnIso: new Date().toISOString(),
      actualizadoEnIso: new Date().toISOString(),
    }));
  };

  const registrarRespaldoProyectos = () => {
    const ahora = new Date();
    const etiquetaCarpeta = `${ahora.toISOString().slice(0, 10)}_${ahora.toTimeString().slice(0, 5).replace(':', '-')}`;

    setEstado((prev) => {
      const nuevoTotal = prev.perfiles.proyectos.totalArchivos > 0 ? prev.perfiles.proyectos.totalArchivos : 12;
      const historialActualizado = [etiquetaCarpeta, ...prev.perfiles.proyectos.historial].slice(0, 5);
      return {
        ...prev,
        driveConectado: true,
        actualizadoEnIso: ahora.toISOString(),
        perfiles: {
          ...prev.perfiles,
          proyectos: {
            ...prev.perfiles.proyectos,
            ultimoRespaldoIso: ahora.toISOString(),
            totalArchivos: nuevoTotal,
            historial: historialActualizado,
          },
        },
      };
    });
  };

  const registrarAppsEsenciales = () => {
    const appsEjemplo = ['WhatsApp', 'Banca Móvil', 'Correo', 'Google Drive', 'Notas / Proyectos', 'Autenticador'];
    setEstado((prev) => ({
      ...prev,
      actualizadoEnIso: new Date().toISOString(),
      inventarioApps: {
        ...prev.inventarioApps,
        ultimoActualizadoIso: new Date().toISOString(),
        cantidadApps: appsEjemplo.length,
        appsGuardadas: appsEjemplo,
      },
    }));
  };

  const alternarPasoRescate = (clave: string) => {
    setChecklistRescate((prev) => ({ ...prev, [clave]: !prev[clave] }));
  };

  return (
    <main
      style={{
        maxWidth: '520px',
        margin: '0 auto',
        padding: '18px 16px 36px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        color: '#0f172a',
      }}
    >
      <header style={{ marginBottom: '16px' }}>
        <h1 style={{ margin: 0, fontSize: '22px' }}>RespaldoSeguro</h1>
        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569' }}>
          Tu celular se puede perder; tu información y tus proyectos, no.
        </p>
      </header>

      <nav style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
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
            onConectarDriveSimulado={conectarDrive}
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
              Archivos registrados: <strong>{estado.perfiles.proyectos.totalArchivos}</strong> · Último respaldo:{' '}
              <strong>
                {estado.perfiles.proyectos.ultimoRespaldoIso
                  ? new Date(estado.perfiles.proyectos.ultimoRespaldoIso).toLocaleDateString('es-MX')
                  : 'Pendiente'}
              </strong>
            </p>
            <button
              type="button"
              onClick={registrarRespaldoProyectos}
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
              Registrar respaldo de proyectos
            </button>
          </section>

          <section
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '14px',
              backgroundColor: '#ffffff',
            }}
          >
            <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>3. Lista de apps esenciales</h3>
            <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#475569' }}>
              Apps guardadas: <strong>{estado.inventarioApps.cantidadApps}</strong>
            </p>
            <button
              type="button"
              onClick={registrarAppsEsenciales}
              style={{
                backgroundColor: '#334155',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Guardar lista de apps clave
            </button>
          </section>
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
    </main>
  );
}

export default App;