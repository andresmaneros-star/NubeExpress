import React from 'react';
import { PlanUsuario } from '../types/respaldo';

interface ModalPlanesProps {
  planActual: PlanUsuario;
  onCerrar: () => void;
  onSeleccionarPlan: (plan: PlanUsuario) => void;
}

export const ModalPlanes: React.FC<ModalPlanesProps> = ({
  planActual,
  onCerrar,
  onSeleccionarPlan,
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        zIndex: 50,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          maxHeight: '88vh',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          padding: '18px',
          color: '#0f172a',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '18px' }}>Planes de RespaldoSeguro</h2>
          <button
            type="button"
            onClick={onCerrar}
            style={{
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              borderRadius: '8px',
              padding: '4px 10px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cerrar
          </button>
        </div>

        <p style={{ margin: '8px 0 14px', fontSize: '13px', color: '#475569' }}>
          Tu almacenamiento vive en tu propia cuenta de Google Drive. Elige el nivel de organización y
          respaldo que necesitas:
        </p>

        <div
          style={{
            border: '1px solid #cbd5e1',
            borderRadius: '12px',
            padding: '12px',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Plan Gratis</strong>
            <span style={{ fontWeight: 700 }}>$0 MXN</span>
          </div>
          <p style={{ margin: '6px 0 10px', fontSize: '12px', color: '#475569' }}>
            1 carpeta principal de respaldo, 1 versión reciente por carpeta y checklist base de rescate.
          </p>
          <button
            type="button"
            onClick={() => onSeleccionarPlan('free')}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: planActual === 'free' ? '#0f172a' : '#ffffff',
              color: planActual === 'free' ? '#ffffff' : '#0f172a',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {planActual === 'free' ? 'Plan actual: Gratis' : 'Cambiar a Gratis'}
          </button>
        </div>

        <div
          style={{
            border: '2px solid #2563eb',
            borderRadius: '12px',
            padding: '12px',
            marginBottom: '12px',
            backgroundColor: '#eff6ff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Plan Pro Mensual</strong>
            <span style={{ fontWeight: 700, color: '#1d4ed8' }}>$49 MXN / mes</span>
          </div>
          <p style={{ margin: '6px 0 10px', fontSize: '12px', color: '#334155' }}>
            Múltiples carpetas y perfiles (Proyectos + Documentos), historial de respaldos y simulacros
            ilimitados.
          </p>
          <button
            type="button"
            onClick={() => onSeleccionarPlan('pro_monthly')}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {planActual === 'pro_monthly' ? 'Plan Pro Mensual activo' : 'Activar Pro Mensual'}
          </button>
        </div>

        <div
          style={{
            border: '2px solid #16a34a',
            borderRadius: '12px',
            padding: '12px',
            backgroundColor: '#f0fdf4',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Plan Pro Anual (Ahorra ~32%)</strong>
            <span style={{ fontWeight: 700, color: '#15803d' }}>$399 MXN / año</span>
          </div>
          <p style={{ margin: '6px 0 10px', fontSize: '12px', color: '#334155' }}>
            Todo lo de Pro durante 12 meses con mayor ahorro para proteger tu trabajo todo el año.
          </p>
          <button
            type="button"
            onClick={() => onSeleccionarPlan('pro_annual')}
            style={{
              padding: '7px 12px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {planActual === 'pro_annual' ? 'Plan Pro Anual activo' : 'Activar Pro Anual'}
          </button>
        </div>
      </div>
    </div>
  );
};
