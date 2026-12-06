import React, { useState } from 'react';

interface GestorAppsEsencialesProps {
  appsGuardadas: string[];
  ultimoActualizadoIso: string | null;
  ocupado: boolean;
  onGuardarApps: (nuevasApps: string[]) => Promise<void> | void;
}

const SUGERENCIAS_RAPIDAS = [
  'WhatsApp',
  'Banca Móvil',
  'Correo Electrónico',
  'Google Drive',
  'Google Fotos',
  'Autenticador (2FA)',
  'Notas / Documentos',
  'App del Trabajo',
];

export const GestorAppsEsenciales: React.FC<GestorAppsEsencialesProps> = ({
  appsGuardadas,
  ultimoActualizadoIso,
  ocupado,
  onGuardarApps,
}) => {
  const [borradorApps, setBorradorApps] = useState<string[]>(appsGuardadas);
  const [nuevaApp, setNuevaApp] = useState<string>('');

  const agregarApp = (nombre: string) => {
    const limpio = nombre.trim();
    if (!limpio) return;
    const yaExiste = borradorApps.some((item) => item.toLowerCase() === limpio.toLowerCase());
    if (yaExiste) {
      setNuevaApp('');
      return;
    }
    setBorradorApps((prev) => [...prev, limpio]);
    setNuevaApp('');
  };

  const eliminarApp = (nombre: string) => {
    setBorradorApps((prev) => prev.filter((item) => item !== nombre));
  };

  const manejarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGuardarApps(borradorApps);
  };

  return (
    <section
      style={{
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '14px',
        marginBottom: '12px',
        backgroundColor: '#ffffff',
      }}
    >
      <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>3. Lista de apps esenciales</h3>
      <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#475569' }}>
        Apps guardadas: <strong>{appsGuardadas.length}</strong>
        {ultimoActualizadoIso
          ? ` · Actualizado: ${new Date(ultimoActualizadoIso).toLocaleDateString('es-MX')}`
          : ''}
      </p>

      <form onSubmit={manejarSubmit} style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
        <input
          type="text"
          value={nuevaApp}
          onChange={(e) => setNuevaApp(e.target.value)}
          placeholder="Ej. BBVA, Gmail, Trabajo..."
          disabled={ocupado}
          style={{
            flex: 1,
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
          }}
        />
        <button
          type="button"
          disabled={ocupado}
          onClick={() => agregarApp(nuevaApp)}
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
          + Agregar
        </button>
      </form>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
        {SUGERENCIAS_RAPIDAS.map((sugerencia) => {
          const incluida = borradorApps.some(
            (item) => item.toLowerCase() === sugerencia.toLowerCase()
          );
          return (
            <button
              key={sugerencia}
              type="button"
              disabled={ocupado || incluida}
              onClick={() => agregarApp(sugerencia)}
              style={{
                padding: '4px 8px',
                borderRadius: '999px',
                border: '1px solid #cbd5e1',
                backgroundColor: incluida ? '#dcfce7' : '#ffffff',
                color: incluida ? '#15803d' : '#334155',
                fontSize: '11px',
                fontWeight: 600,
                cursor: incluida ? 'default' : 'pointer',
              }}
            >
              {incluida ? `✓ ${sugerencia}` : `+ ${sugerencia}`}
            </button>
          );
        })}
      </div>

      {borradorApps.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
          {borradorApps.map((appNombre) => (
            <span
              key={appNombre}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '4px 8px',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              {appNombre}
              <button
                type="button"
                disabled={ocupado}
                onClick={() => eliminarApp(appNombre)}
                aria-label={`Quitar ${appNombre}`}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#b91c1c',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={ocupado}
        onClick={() => onGuardarApps(borradorApps)}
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
        {ocupado ? 'Guardando...' : 'Guardar lista de apps en Drive'}
      </button>
    </section>
  );
};
