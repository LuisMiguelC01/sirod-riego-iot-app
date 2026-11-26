export function evaluateSystemAlerts(actual, config) {
  const detected = [];
  const now = new Date();
  const timeLabel = `Hoy • ${now.toTimeString().slice(0, 5)}`;

  const flujoActivo = (actual.caudal_lpm || 0) > 0.05 || Boolean(actual.valvula_abierta);
  const humedad = Number(actual.humedad_suelo ?? 0);
  const humMin = Number(config.humedad_min ?? 40);
  const humObj = Number(config.humedad_objetivo ?? 65);

  // 1. Desconexión del ESP32 (> 2 minutos sin reporte o bandera offline)
  const msSinReporte = Date.now() - (actual.ultima_actualizacion || Date.now());
  if (!actual.online || msSinReporte > 120000) {
    detected.push({
      id: 'sys_offline',
      tipo: 'DESCONEXION',
      severidad: 'critica',
      titulo: 'ESP32 sin conexión Wi-Fi',
      mensaje:
        'El nodo embebido no ha reportado telemetría reciente. Revisa alimentación o cobertura Wi-Fi del campus.',
      fecha: timeLabel,
      activa: true,
    });
  }

  // 2. Desperdicio / Olvido de cierre (Crítica): humedad alcanzó la meta pero la válvula sigue abierta
  if (actual.codigo_estado === 3 || (humedad >= humObj && flujoActivo)) {
    detected.push({
      id: 'sys_cerrar_valvula',
      tipo: 'CERRAR_VALVULA',
      severidad: 'critica',
      titulo: 'URGENTE: Cerrar válvula de bola ahora',
      mensaje: `La zona alcanzó ${humedad}% (meta ${humObj}%) y sigue pasando flujo (${(
        actual.caudal_lpm || 0
      ).toFixed(2)} L/min). Cierra la válvula para evitar desperdicio.`,
      fecha: timeLabel,
      activa: true,
    });
  }

  // 3. Posible fuga o apertura no autorizada (Crítica): hay flujo cuando el estado es 0 (sin orden de riego)
  if (actual.codigo_estado === 0 && flujoActivo && humedad >= humMin) {
    detected.push({
      id: 'sys_fuga',
      tipo: 'POSIBLE_FUGA',
      severidad: 'critica',
      titulo: 'Posible fuga o válvula abierta sin orden',
      mensaje: `El sensor YF-S201 detecta ${(actual.caudal_lpm || 0).toFixed(
        2
      )} L/min sin orden activa de riego (humedad actual: ${humedad}%). Inspecciona la válvula de bola y la tubería.`,
      fecha: timeLabel,
      activa: true,
    });
  }

  // 4. Orden de apertura pendiente (Advertencia): suelo por debajo del mínimo y sin flujo
  if (actual.codigo_estado === 2 || (humedad < humMin && !flujoActivo)) {
    detected.push({
      id: 'sys_abrir_valvula',
      tipo: 'ABRIR_VALVULA',
      severidad: 'advertencia',
      titulo: 'Acción para encargado: Abrir válvula de bola',
      mensaje: `La humedad descendió a ${humedad}% (mínimo configurado: ${humMin}%). Dirígete a la zona y abre la válvula manualmente.`,
      fecha: timeLabel,
      activa: true,
    });
  }

  // 5. Suelo críticamente seco (Crítica)
  const limiteCritico = Math.max(15, humMin - 10);
  if (humedad <= limiteCritico) {
    detected.push({
      id: 'sys_suelo_critico',
      tipo: 'SUELO_CRITICO',
      severidad: 'critica',
      titulo: 'Suelo críticamente seco',
      mensaje: `Humedad crítica de ${humedad}% (muy por debajo del mínimo de ${humMin}%). Se requiere riego prioritario.`,
      fecha: timeLabel,
      activa: true,
    });
  }

  // 6. Calidad del agua del aljibe (TDS elevado)
  if ((actual.tds_ppm || 0) > 800) {
    detected.push({
      id: 'sys_tds_alto',
      tipo: 'TDS_ALTO',
      severidad: 'advertencia',
      titulo: 'Salinidad / TDS elevado en agua de aljibe',
      mensaje: `Lectura actual de ${actual.tds_ppm} ppm. Revisa sedimentos en la captación del aljibe antes de continuar el riego.`,
      fecha: timeLabel,
      activa: true,
    });
  }

  return detected;
}