const GEMINI_API_KEY = (process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

const CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'];
const DIAGNOSTIC_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

export function isGeminiConfigured() {
  return GEMINI_API_KEY.length > 10;
}

function describeValveState(code) {
  switch (code) {
    case 1:
      return 'Estado 1 (Válvula de bola ABIERTA • Regando en curso)';
    case 2:
      return 'Estado 2 (ORDEN AL ENCARGADO: Abrir válvula de bola manualmente)';
    case 3:
      return 'Estado 3 (ALERTA URGENTE: Cerrar válvula de bola, humedad objetivo alcanzada)';
    default:
      return 'Estado 0 (Válvula cerrada • Zona en rango óptimo)';
  }
}

function buildSirodContext(zone, alerts) {
  const { actual, config, resumen_consumo } = zone;
  const activeAlerts = alerts
    .filter((a) => a.activa)
    .map((a) => `${a.titulo}: ${a.mensaje}`);

  return [
    'Eres el Agente Inteligente de Gestión Hídrica de SIROD para la Institución Universitaria Antonio José Camacho (UNIAJC — Sede Sur, Cali).',
    'CONTEXTO DEL CAMPUS:',
    '- El riego de zonas verdes y cancha deportiva usa agua de un aljibe conectado a la cuenca del río Pance (sin potabilizar).',
    '- Históricamente el riego sin medición supera los 13.000 L/día dentro de un consumo total estimado de 45.367 L/día en el campus.',
    '- El prototipo NO usa relé ni electroválvula: opera con una VÁLVULA DE BOLA MANUAL asistida por alertas en pantalla OLED y en esta app, verificando apertura/cierre en vivo mediante el sensor de flujo YF-S201.',
    'INSTRUCCIONES DE RESPUESTA:',
    '- Responde en español, de forma clara, técnica y accionable (máximo 2 párrafos cortos o una lista breve).',
    '- Nunca sugieras activar relés ni bombas automáticas; da siempre indicaciones claras para el operario de la válvula de bola.',
    '- Usa estrictamente las lecturas actuales del ESP32 proporcionadas abajo.',
    'TELEMETRÍA EN TIEMPO REAL DE LA ZONA ACTIVA:',
    `- Zona: ${zone.nombre} | Perfil: ${zone.cultivo}`,
    `- Conexión ESP32: ${actual.online ? 'En línea' : 'Desconectado'}`,
    `- Estado operativo: ${describeValveState(actual.codigo_estado)}`,
    `- Humedad del suelo: ${actual.humedad_suelo}% (Umbral mínimo: ${config.humedad_min}%, Meta de cierre: ${config.humedad_objetivo}%)`,
    `- Temperatura (DS18B20): ${actual.temp_c}°C`,
    `- Calidad del agua de aljibe (TDS): ${actual.tds_ppm} ppm`,
    `- Flujo actual (YF-S201): ${actual.caudal_lpm} L/min | Volumen de sesión: ${actual.volumen_ml} mL`,
    `- Consumo hoy: ${resumen_consumo.litros_hoy} L | Ahorro estimado vs. línea base de 13.000 L/día: ${resumen_consumo.ahorro_estimado_pct}%`,
    `- Alertas activas: ${activeAlerts.length > 0 ? activeAlerts.join(' ; ') : 'Ninguna'}`,
  ].join('\n');
}

function localFallbackReply(prompt, zone, alerts) {
  const q = prompt.toLowerCase();
  const { actual, config } = zone;
  const activas = alerts.filter((a) => a.activa);

  if (q.includes('cancha') || q.includes('grama') || q.includes('zona verde')) {
    return `Para ${zone.nombre} (${zone.cultivo}), el rango configurado es ${config.humedad_min}%–${config.humedad_objetivo}%. Actualmente marca ${actual.humedad_suelo}%, por lo que ${
      actual.humedad_suelo < config.humedad_min
        ? 'el encargado debe abrir la válvula de bola manualmente.'
        : actual.valvula_abierta && actual.humedad_suelo >= config.humedad_objetivo
        ? 'se debe cerrar la válvula de bola de inmediato para evitar sobre-riego.'
        : 'la válvula puede mantenerse cerrada sin riesgo para el césped.'
    }`;
  }
  if (q.includes('tds') || q.includes('calidad') || q.includes('aljibe')) {
    const estadoTds =
      actual.tds_ppm <= 500
        ? 'óptima para riego de zonas verdes y cancha deportiva'
        : actual.tds_ppm <= 800
        ? 'aceptable, vigilando acumulación de sedimentos del aljibe'
        : 'elevada; conviene revisar la captación del aljibe antes de regar';
    return `El agua del aljibe registra ${actual.tds_ppm} ppm (TDS), condición ${estadoTds}.`;
  }
  if (q.includes('ahorr') || q.includes('13.000') || q.includes('consumo')) {
    return `Frente a la línea base histórica de más de 13.000 L/día en riego sin control de la Sede Sur, hoy llevas ${zone.resumen_consumo.litros_hoy} L (${zone.resumen_consumo.ahorro_estimado_pct}% de ahorro estimado). Prioriza abrir la válvula antes de las 9:00 AM o después de las 4:00 PM para reducir evaporación.`;
  }

  return `Estado de ${zone.nombre}: humedad ${actual.humedad_suelo}% (rango ${config.humedad_min}%–${config.humedad_objetivo}%), temperatura ${actual.temp_c}°C, TDS ${actual.tds_ppm} ppm y flujo ${actual.caudal_lpm.toFixed(2)} L/min (${describeValveState(actual.codigo_estado)}). ${
    activas.length > 0
      ? `Alertas activas (${activas.length}): ${activas[0].titulo}.`
      : 'Sin anomalías activas en este momento.'
  }\n\n(Modo local: configura EXPO_PUBLIC_GEMINI_API_KEY en .env para activar Gemini API.)`;
}

async function requestGeminiModel(model, systemText, contents) {
  const url = `${BASE_URL}/${model}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemText }],
      },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 450,
      },
    }),
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      detail = errJson?.error?.message || detail;
    } catch (_) {}
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Respuesta vacía del modelo.');
  }
  return text.trim();
}

async function callGeminiWithFallback(models, systemText, contents) {
  let lastError = null;
  for (const model of models) {
    const start = Date.now();
    try {
      const reply = await requestGeminiModel(model, systemText, contents);
      console.log(`[SIROD IA] Respondió ${model} en ${Date.now() - start} ms`);
      return reply;
    } catch (error) {
      console.warn(`[SIROD IA] Falló ${model} (${error.status || 'red'}): ${error.message}`);
      lastError = error;
      if (error.status === 400 || error.status === 401 || error.status === 403) {
        break;
      }
    }
  }
  throw lastError || new Error('No fue posible conectar con Gemini API.');
}

export async function askSirodAssistant(userMessage, zone, alerts, chatHistory = []) {
  if (!isGeminiConfigured()) {
    return localFallbackReply(userMessage, zone, alerts);
  }

  const systemText = buildSirodContext(zone, alerts);
  const recentHistory = chatHistory.slice(-6).map((msg) => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text }],
  }));

  const contents = [
    ...recentHistory,
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  return callGeminiWithFallback(CHAT_MODELS, systemText, contents);
}

export async function generateDailyDiagnostic(zone, alerts) {
  if (!isGeminiConfigured()) {
    const { actual, config } = zone;
    return `Diagnóstico local (${zone.nombre}): Humedad actual en ${actual.humedad_suelo}% frente al rango ${config.humedad_min}%–${config.humedad_objetivo}%. Con ${actual.temp_c}°C y TDS en ${actual.tds_ppm} ppm, mantén la válvula de bola cerrada hasta bajar del umbral mínimo y prioriza riegos fuera de horas de sol pico.`;
  }

  const systemText = buildSirodContext(zone, alerts);
  const prompt =
    'Genera un diagnóstico operativo breve (máximo 3 líneas) para el encargado de riego de UNIAJC Sede Sur indicando si debe abrir, mantener o cerrar la válvula de bola manual según la humedad, flujo, temperatura y TDS actuales.';

  return callGeminiWithFallback(DIAGNOSTIC_MODELS, systemText, [
    { role: 'user', parts: [{ text: prompt }] },
  ]);
}