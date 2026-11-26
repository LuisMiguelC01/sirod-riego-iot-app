import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import StatusBadge from '../components/common/StatusBadge';

export default function ControlScreen({ sirod }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const {
    activeZone,
    registerFieldAction,
    simulateScenario,
    permissions,
    isFirebaseMode,
  } = sirod;

  const { actual, config } = activeZone;
  const [notaCampo, setNotaCampo] = useState('');
  const [feedback, setFeedback] = useState('');

  const isWorker = Boolean(permissions?.canOperateField && !permissions?.canEditConfig);
  const flujoActivo = (actual.caudal_lpm || 0) > 0.05 || Boolean(actual.valvula_abierta);

  // Instrucción operativa principal para el encargado de la válvula de bola
  const orderInfo = useMemo(() => {
    if (!actual.online) {
      return {
        color: colors.red,
        bg: colors.redSoft,
        icon: 'cloud-offline-outline',
        badge: 'SIN SEÑAL',
        title: isWorker ? 'Revisar equipo en la zona' : 'Verificar nodo ESP32 en campo',
        detail:
          'No se reciben datos recientes desde el sitio. Inspecciona la alimentación y la válvula manualmente antes de regar.',
      };
    }
    if (actual.codigo_estado === 3 || (flujoActivo && actual.humedad_suelo >= config.humedad_objetivo)) {
      return {
        color: colors.red,
        bg: colors.redSoft,
        icon: 'hand-left-outline',
        badge: 'ACCIÓN URGENTE',
        title: 'CERRAR VÁLVULA DE BOLA AHORA',
        detail: `La zona ya alcanzó ${actual.humedad_suelo}% (meta ${config.humedad_objetivo}%) y sigue pasando agua (${actual.caudal_lpm.toFixed(
          2
        )} L/min). Cierra la llave de paso para evitar desperdicio.`,
      };
    }
    if (actual.codigo_estado === 0 && flujoActivo && actual.humedad_suelo >= config.humedad_min) {
      return {
        color: colors.red,
        bg: colors.redSoft,
        icon: 'warning-outline',
        badge: 'POSIBLE FUGA',
        title: 'INSPECCIONAR VÁLVULA — PASO DE AGUA SIN ORDEN',
        detail: `Se detecta un flujo de ${actual.caudal_lpm.toFixed(
          2
        )} L/min sin orden de riego activa. Verifica que la válvula de bola esté completamente cerrada.`,
      };
    }
    if (actual.codigo_estado === 2 || (!flujoActivo && actual.humedad_suelo < config.humedad_min)) {
      return {
        color: colors.amber,
        bg: colors.amberSoft,
        icon: 'notifications-outline',
        badge: 'ORDEN PENDIENTE',
        title: 'ABRIR VÁLVULA DE BOLA MANUALMENTE',
        detail: `La humedad bajó a ${actual.humedad_suelo}% (mínimo ${config.humedad_min}%). Dirígete a ${activeZone.nombre} y abre la llave; el sistema confirmará el inicio al detectar paso de agua.`,
      };
    }
    if (actual.codigo_estado === 1 || flujoActivo) {
      const restante = Math.max(0, config.humedad_objetivo - actual.humedad_suelo);
      return {
        color: colors.cyan,
        bg: colors.cyanSoft,
        icon: 'water-outline',
        badge: 'RIEGO EN CURSO',
        title: 'VÁLVULA ABIERTA • MONITOREO ACTIVO',
        detail: `Flujo estable en ${actual.caudal_lpm.toFixed(
          2
        )} L/min (${actual.volumen_ml} mL aplicados). Faltan ${restante}% de humedad para recibir el aviso de cierre (${config.humedad_objetivo}%).`,
      };
    }
    return {
      color: colors.green,
      bg: colors.greenSoft,
      icon: 'checkmark-circle-outline',
      badge: 'ÓPTIMO',
      title: 'MANTENER VÁLVULA CERRADA',
      detail: `Humedad en ${actual.humedad_suelo}% dentro del rango saludable (${config.humedad_min}%–${config.humedad_objetivo}%). No se requiere intervención en campo.`,
    };
  }, [actual, config, flujoActivo, activeZone.nombre, colors, isWorker]);

  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((actual.humedad_suelo / Math.max(1, config.humedad_objetivo)) * 100))
  );

  const handleFieldLog = (titulo) => {
    const ok = registerFieldAction(titulo, notaCampo);
    if (!ok) return;
    setNotaCampo('');
    setFeedback(`Registro guardado en bitácora: "${titulo}".`);
    setTimeout(() => setFeedback(''), 3500);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View>
        <Text style={styles.pageTitle}>Operación de Válvula Manual</Text>
        <Text style={styles.pageSub}>
          {isWorker
            ? `Sigue el aviso en pantalla para abrir o cerrar la llave de paso en ${activeZone.nombre}.`
            : `Instrucciones en tiempo real para el encargado de riego en ${activeZone.nombre} (verificadas con sensor YF-S201).`}
        </Text>
      </View>

      {/* Tarjeta principal de orden para el operario */}
      <View style={[styles.orderCard, { borderColor: orderInfo.color }]}>
        <View style={styles.orderHeader}>
          <View style={[styles.orderIconBox, { backgroundColor: orderInfo.bg }]}>
            <Ionicons name={orderInfo.icon} size={26} color={orderInfo.color} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <StatusBadge
              label={orderInfo.badge}
              color={orderInfo.color}
              bg={orderInfo.bg}
            />
            <Text style={styles.orderTitle}>{orderInfo.title}</Text>
          </View>
        </View>

        <Text style={styles.orderDetail}>{orderInfo.detail}</Text>

        {/* Barra de progreso hacia humedad objetivo */}
        <View style={styles.progressBox}>
          <View style={styles.rowBetween}>
            <Text style={styles.progressLabel}>
              Humedad actual:{' '}
              <Text style={{ color: orderInfo.color, fontWeight: '800' }}>
                {actual.humedad_suelo}%
              </Text>
            </Text>
            <Text style={styles.progressLabel}>
              Meta de cierre: {config.humedad_objetivo}%
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${progressPct}%`, backgroundColor: orderInfo.color },
              ]}
            />
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.progressSub}>Abrir por debajo de: {config.humedad_min}%</Text>
            <Text style={styles.progressSub}>
              Llave de paso: {flujoActivo ? 'ABIERTA (con flujo)' : 'CERRADA (sin flujo)'}
            </Text>
          </View>
        </View>
      </View>

      {/* Panel de confirmación operativa visible para Trabajador y Administrador */}
      {permissions?.canOperateField && (
        <View style={styles.card}>
          <View>
            <Text style={styles.cardTitle}>Confirmación del Encargado en Campo</Text>
            <Text style={styles.cardSub}>
              Registra en la bitácora cuándo atendiste la válvula de bola o realizaste inspección física.
            </Text>
          </View>

          {feedback ? (
            <View style={styles.feedbackBox}>
              <Ionicons name="checkmark-circle-outline" size={17} color={colors.green} />
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          ) : null}

          <TextInput
            style={styles.input}
            placeholder="Observación opcional (ej. presión estable, revisión de aspersores...)"
            placeholderTextColor={colors.textMuted}
            value={notaCampo}
            onChangeText={setNotaCampo}
          />

          <View style={styles.actionsGrid}>
            <Pressable
              style={[styles.actionBtn, { backgroundColor: colors.cyan }]}
              onPress={() => handleFieldLog('Apertura de válvula de bola confirmada')}
            >
              <Ionicons name="water-outline" size={18} color={colors.textOnAccent} />
              <Text style={[styles.actionBtnText, { color: colors.textOnAccent }]}>
                Confirmar Apertura
              </Text>
            </Pressable>

            <Pressable
              style={[styles.actionBtn, { backgroundColor: colors.green }]}
              onPress={() => handleFieldLog('Cierre de válvula de bola confirmado')}
            >
              <Ionicons name="checkmark-done-outline" size={18} color={colors.textOnAccent} />
              <Text style={[styles.actionBtnText, { color: colors.textOnAccent }]}>
                Confirmar Cierre
              </Text>
            </Pressable>

            <Pressable
              style={[styles.actionBtn, styles.secondaryActionBtn]}
              onPress={() => handleFieldLog('Inspección preventiva de válvula y tubería')}
            >
              <Ionicons name="construct-outline" size={17} color={colors.textPrimary} />
              <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>
                Registrar Inspección
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Telemetría técnica de hardware: oculta para Trabajador, visible para Admin e Invitado */}
      {!isWorker && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Telemetría técnica del nodo ESP32</Text>
          <View style={styles.techGrid}>
            <TechItem label="Humedad suelo" value={`${actual.humedad_suelo}%`} styles={styles} />
            <TechItem label="ADC crudo (Pin 32)" value={`${actual.humedad_adc_crudo}`} styles={styles} />
            <TechItem label="Caudal (YF-S201)" value={`${actual.caudal_lpm.toFixed(2)} L/min`} styles={styles} />
            <TechItem label="Volumen sesión" value={`${actual.volumen_ml} mL`} styles={styles} />
            <TechItem label="Temperatura (DS18B20)" value={`${actual.temp_c.toFixed(1)} °C`} styles={styles} />
            <TechItem label="Calidad agua (TDS)" value={`${actual.tds_ppm} ppm`} styles={styles} />
            <TechItem label="Válvula de bola" value={flujoActivo ? 'ABIERTA' : 'CERRADA'} styles={styles} />
            <TechItem label="Código OLED" value={`Estado ${actual.codigo_estado}`} styles={styles} />
          </View>
        </View>
      )}

      {/* Simulador de pruebas para válvula manual (solo visible sin Firebase) */}
      {!isFirebaseMode && !isWorker && (
        <View style={[styles.card, styles.simCard]}>
          <Text style={styles.cardTitle}>Simulador de estados de válvula (Modo Demo)</Text>
          <Text style={styles.cardSub}>
            Prueba los avisos al encargado y el motor de alertas sin tener el ESP32 conectado.
          </Text>
          <View style={styles.simRow}>
            <Pressable style={styles.simBtn} onPress={() => simulateScenario('abrir')}>
              <Text style={styles.simBtnText}>Pedir Abrir (Est. 2)</Text>
            </Pressable>
            <Pressable style={styles.simBtn} onPress={() => simulateScenario('regando')}>
              <Text style={styles.simBtnText}>Regando (Est. 1)</Text>
            </Pressable>
            <Pressable style={styles.simBtn} onPress={() => simulateScenario('cerrar')}>
              <Text style={styles.simBtnText}>Pedir Cerrar (Est. 3)</Text>
            </Pressable>
            <Pressable style={styles.simBtn} onPress={() => simulateScenario('fuga')}>
              <Text style={styles.simBtnText}>Simular Fuga</Text>
            </Pressable>
            <Pressable style={styles.simBtn} onPress={() => simulateScenario('tds')}>
              <Text style={styles.simBtnText}>TDS Alto</Text>
            </Pressable>
            <Pressable
              style={[styles.simBtn, styles.simResetBtn]}
              onPress={() => simulateScenario('normal')}
            >
              <Text style={[styles.simBtnText, { color: colors.green }]}>Restablecer Normal</Text>
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function TechItem({ label, value, styles }) {
  return (
    <View style={styles.techBox}>
      <Text style={styles.techLabel}>{label}</Text>
      <Text style={styles.techValue}>{value}</Text>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    content: {
      padding: 16,
      gap: 16,
      paddingBottom: 28,
    },
    pageTitle: {
      color: colors.textPrimary,
      fontSize: 20,
      fontWeight: '700',
    },
    pageSub: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 4,
    },
    orderCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 18,
      borderWidth: 1.5,
      padding: 18,
      gap: 14,
    },
    orderHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    orderIconBox: {
      width: 52,
      height: 52,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    orderTitle: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '800',
    },
    orderDetail: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 20,
    },
    progressBox: {
      backgroundColor: colors.bgInput,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      gap: 8,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    progressLabel: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '600',
    },
    progressSub: {
      color: colors.textMuted,
      fontSize: 11,
    },
    track: {
      height: 8,
      borderRadius: 6,
      backgroundColor: colors.bgCard,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: 6,
    },
    card: {
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 12,
    },
    cardTitle: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
    cardSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 2,
    },
    feedbackBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.greenSoft,
      borderWidth: 1,
      borderColor: colors.green,
      borderRadius: 10,
      padding: 10,
    },
    feedbackText: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
      flex: 1,
    },
    input: {
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.textPrimary,
      fontSize: 13,
    },
    actionsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    actionBtn: {
      flex: 1,
      minWidth: 165,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: 12,
    },
    secondaryActionBtn: {
      backgroundColor: colors.bgCardAlt,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    actionBtnText: {
      fontSize: 13,
      fontWeight: '700',
    },
    techGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    techBox: {
      flex: 1,
      minWidth: 145,
      backgroundColor: colors.bgInput,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 10,
    },
    techLabel: {
      color: colors.textMuted,
      fontSize: 11,
    },
    techValue: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
      marginTop: 3,
    },
    simCard: {
      borderStyle: 'dashed',
      borderColor: colors.borderLight,
    },
    simRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    simBtn: {
      backgroundColor: colors.bgInput,
      borderWidth: 1,
      borderColor: colors.borderLight,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    simResetBtn: {
      borderColor: colors.green,
      backgroundColor: colors.greenSoft,
    },
    simBtnText: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '600',
    },
  });