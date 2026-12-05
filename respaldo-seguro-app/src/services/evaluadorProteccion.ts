import { DiagnosticoProteccion, EstadoRespaldo, NivelSemaforo } from '../types/respaldo';

const MS_POR_DIA = 1000 * 60 * 60 * 24;

export function calcularDiasTranscurridos(fechaIso: string | null, ahoraMs = Date.now()): number | null {
  if (!fechaIso) return null;
  const tiempo = Date.parse(fechaIso);
  if (Number.isNaN(tiempo)) return null;
  const diferencia = Math.floor((ahoraMs - tiempo) / MS_POR_DIA);
  return diferencia < 0 ? 0 : diferencia;
}

export function evaluarProteccion(estado: EstadoRespaldo, ahoraMs = Date.now()): DiagnosticoProteccion {
  const diasProyectos = calcularDiasTranscurridos(estado.perfiles.proyectos.ultimoRespaldoIso, ahoraMs);
  const diasDocumentos = calcularDiasTranscurridos(estado.perfiles.documentos.ultimoRespaldoIso, ahoraMs);
  const diasFotos = calcularDiasTranscurridos(estado.autoguardadoFotosConfirmadoEnIso, ahoraMs);

  let puntos = 0;
  const loQueRecuperariasHoy: string[] = [];
  const loQuePerderiasHoy: string[] = [];

  // 1. Cuenta y Drive conectado (20 pts)
  if (estado.driveConectado) {
    puntos += 20;
  } else {
    loQuePerderiasHoy.push('Acceso rápido a tu carpeta estructurada en Google Drive');
  }

  // 2. Autoguardado de fotos verificado en los últimos 14 días (30 pts)
  if (diasFotos !== null && diasFotos <= 14) {
    puntos += 30;
    loQueRecuperariasHoy.push(`Fotos y videos (verificado hace ${diasFotos} día${diasFotos === 1 ? '' : 's'})`);
  } else {
    if (diasFotos !== null) puntos += 10;
    loQuePerderiasHoy.push('Confirmación reciente de que tus fotos y videos están respaldados al día');
  }

  // 3. Carpeta de proyectos respaldada en los últimos 7 días (30 pts)
  if (diasProyectos !== null && diasProyectos <= 7 && estado.perfiles.proyectos.totalArchivos > 0) {
    puntos += 30;
    loQueRecuperariasHoy.push(
      `Proyectos y trabajo (${estado.perfiles.proyectos.totalArchivos} archivos respaldados)`
    );
  } else {
    if (diasProyectos !== null) puntos += 10;
    loQuePerderiasHoy.push('Avances recientes de tus carpetas de trabajo o proyectos');
  }

  // 4. Documentos críticos e inventario de apps (20 pts)
  if (diasDocumentos !== null && diasDocumentos <= 15 && estado.perfiles.documentos.totalArchivos > 0) {
    puntos += 10;
    loQueRecuperariasHoy.push(`Documentos críticos (${estado.perfiles.documentos.totalArchivos} archivos)`);
  } else {
    loQuePerderiasHoy.push('Documentos o trámites importantes sin respaldo reciente');
  }

  if (estado.inventarioApps.cantidadApps > 0) {
    puntos += 10;
    loQueRecuperariasHoy.push(`Lista de ${estado.inventarioApps.cantidadApps} apps esenciales para reinstalar`);
  } else {
    loQuePerderiasHoy.push('Tu lista ordenada de aplicaciones clave para reinstalar rápido');
  }

  const porcentaje = Math.min(100, Math.max(0, puntos));

  let semaforo: NivelSemaforo = 'rojo';
  let resumenEstado = 'En riesgo: faltan respaldos clave o revisión de tu nube.';

  if (porcentaje >= 75) {
    semaforo = 'verde';
    resumenEstado = 'Protegido: tus respaldos y revisiones están al día.';
  } else if (porcentaje >= 40) {
    semaforo = 'amarillo';
    resumenEstado = 'Protección media: hay puntos por actualizar antes de un imprevisto.';
  }

  return {
    porcentaje,
    semaforo,
    resumenEstado,
    loQueRecuperariasHoy,
    loQuePerderiasHoy,
    diasSinRespaldoProyectos: diasProyectos,
    diasSinRevisarFotos: diasFotos,
  };
}
