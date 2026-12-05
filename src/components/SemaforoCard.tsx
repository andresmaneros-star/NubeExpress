import React from 'react';
import { DiagnosticoProteccion, PlanUsuario } from '../types/respaldo';

interface SemaforoCardProps {
  diagnostico: DiagnosticoProteccion;
  plan: PlanUsuario;
  driveConectado: boolean;
  onConectarDriveSimulado: () => void;
  onAbrirSimulacro: () => void;
}

const ESTILOS_SEMAFORO = {
  verde: {
    borde: '#16a34a',
    fondo: '#f0fdf4',
    badgeFondo: '#dcfce7',
    badgeTexto: '#15803d',
    etiqueta: 'NIVEL ALTO',
  },
  amarillo: {
    borde: '#d97706',
    fondo: '#fffbeb',
    badgeFondo: '#fef3c7',
    badgeTexto: '#b45309',
    etiqueta: 'REVISIÓN PENDIENTE',
  },
  rojo: {
    borde: '#dc2626',
    fondo: '#fef2f2',
    badgeFondo: '#fee2e2',
    badgeTexto: '#b91c1c',
    etiqueta: 'EN RIESGO',
  },
};

export const SemaforoCard: React.FC<SemaforoCardProps> = ({
  diagnostico,
  plan,
  driveConectado,
  onConectarDriveSimulado,
  onAbrirSimulacro,
}) => {
  const estilo = ESTILOS_SEMAFORO[diagnostico.semaforo];
  const nombrePlan = plan === 'free' ? 'Plan Gratis ($0 MXN)' : 'Plan Pro';

  return (
    <section
      style={{
        border: `2px solid ${estilo.borde}`,
        backgroundColor: estilo.fondo,
        borderRadius: '14px',
        padding: '16px',
        marginBottom: '16px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            backgroundColor: estilo.badgeFondo,
            color: estilo.badgeTexto,
            fontWeight: 700,
            fontSize: '12px',
            padding: '4px 10px',
            borderRadius: '999px',
          }}
        >
          {estilo.etiqueta} · {diagnostico.porcentaje}%
        </span>
        <span style={{ fontSize: '12px', color: '#475569', fontWeight: 600 }}>{nombrePlan}</span>
      </div>

      <h2 style={{ margin: '10px 0 6px', fontSize: '18px', color: '#0f172a' }}>
        {diagnostico.resumenEstado}
      </h2>

      <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#334155', lineHeight: 1.45 }}>
        Tu información se organiza en tu propia nube para que, si pierdes o te roban el celular, sepas exactamente
        qué rescatar y qué revisar primero.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        {!driveConectado && (
          <button
            type="button"
            onClick={onConectarDriveSimulado}
            style={{
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 14px',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            Vincular Google Drive
          </button>
        )}

        <button
          type="button"
          onClick={onAbrirSimulacro}
          style={{
            backgroundColor: '#ffffff',
            color: '#0f172a',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '10px 14px',
            fontWeight: 600,
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Simulacro de pérdida (1 min)
        </button>
      </div>
    </section>
  );
};
