import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../hooks/useResponsive';
import KpiCard from '../components/common/KpiCard';
import StatusBadge from '../components/common/StatusBadge';
import TelemetryChart from '../components/charts/TelemetryChart';

export default function DashboardScreen({ sirod, onNavigate }) {
  const { colors, statusConfig } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { width, isDesktop, isMobile } = useResponsive();
  const isFourColKpi = width >= 1180;
  const [range, setRange] = useState('dia');

  const { activeZone, allAlerts, activeAlertsCount, permissions } = sirod;
  const { actual, config, historial, resumen_consumo } = activeZone;

  const isWorker = Boolean(permissions?.canOperateField && !permissions?.canEditConfig);
  const flujoActivo = (actual.caudal_lpm || 0) > 0.05 || Boolean(actual.valvula_abierta);
  const statusInfo = statusConfig[actual.codigo_estado] || statusConfig[0];
  const recentAlerts = allAlerts.slice(0, 3);

  const humedadColor =
    actual.humedad_suelo < config.humedad_min
      ? colors.amber
      : actual.humedad_suelo >= config.humedad_objetivo
      ? colors.green
      : colors.cyan;

  const humedadStatus =
    actual.humedad_suelo < config.humedad_min
      ? 'Requiere abrir válvula'
      : actual.humedad_suelo >= config.humedad_objetivo
      ? 'Húmedo óptimo'
      : 'En rango';

  const tdsColor =
    actual.tds_ppm > 800
      ? colors.red
      : actual.tds_ppm > 500
      ? colors.amber
      : colors.green;

  const tdsStatus =
    actual.tds_ppm > 800 ? 'Salinidad alta' : actual.tds_ppm > 500 ? 'Moderado' : 'Agua óptima';

  const kpiCardStyle = {
    flexBasis: isFourColKpi ? '23%' : '46%',
  };

  const quickAiText = (() => {
    if (!actual.online) {
      return isWorker
        ? 'El equipo en campo no tiene señal en este momento. Verifica la zona antes de abrir la válvula.'
        : 'El nodo ESP32 no reporta conexión. Revisa alimentación y señal Wi-Fi antes de abrir la válvula de bola.';
    }
    if (actual.codigo_estado === 3) {
      return `ALERTA DE CIERRE: La zona alcanzó ${actual.humedad_suelo}% (meta ${config.humedad_objetivo}%) y sigue pasando agua. Cierra la válvula de bola de inmediato.`;
    }
    if (actual.codigo_estado === 2) {
      return `ORDEN DE APERTURA: Humedad en ${actual.humedad_suelo}% por debajo del mínimo (${config.humedad_min}%). Dirígete a la zona y abre la válvula manualmente.`;
    }
    if (flujoActivo) {
      return `Válvula abierta con paso de ${actual.caudal_lpm.toFixed(2)} L/min (${actual.volumen_ml} mL aplicados). El aviso de cierre saldrá al llegar a ${config.humedad_objetivo}%.`;
    }
    return `Zona estable (${actual.humedad_suelo}% humedad, ${actual.temp_c.toFixed(1)}°C). Ahorro estimado del ${resumen_consumo.ahorro_estimado_pct}% frente a la línea base de >13.000 L/día en riego sin control.`;
  })();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {permissions?.isReadOnly && (
        <View style={styles.guestNotice}>
          <Ionicons name="eye-outline" size={17} color={colors.amber} />
          <Text style={styles.guestNoticeText}>
            Modo Invitado (Solo lectura): puedes explorar telemetría, gráficas, alertas y el Asistente IA sin modificar la operación real.
          </Text>
        </View>
      )}

      {/* Banner de estado en vivo + espejo de pantalla en campo */}
      <View style={[styles.bannerCard, { borderColor: statusInfo.color }]}>
        <View style={styles.bannerTop}>
          <View style={styles.bannerTitleRow}>
            <View style={[styles.statusIconWrap, { backgroundColor: statusInfo.bg }]}>
              <Ionicons name={statusInfo.icon} size={22} color={statusInfo.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerEyebrow}>
                {isWorker
                  ? 'UNIAJC SEDE SUR • GUÍA DE RIEGO MANUAL'
                  : 'UNIAJC SEDE SUR • VÁLVULA DE BOLA MANUAL ASISTIDA'}
              </Text>
              <Text style={styles.bannerTitle}>{statusInfo.label}</Text>
            </View>
          </View>
          <StatusBadge
            label={flujoActivo ? 'VÁLVULA ABIERTA' : 'VÁLVULA CERRADA'}
            color={flujoActivo ? colors.cyan : colors.textSecondary}
            bg={flujoActivo ? colors.cyanSoft : colors.bgInput}
          />
        </View>

        <View style={styles.oledBox}>
          <Text style={styles.oledHeader}>
            {isWorker
              ? `PANTALLA EN CAMPO • ${activeZone.nombre}`
              : `PANTALLA EN CAMPO (OLED ESP32) • ${activeZone.nombre}`}
          </Text>
          <Text style={styles.oledText}>
            {statusInfo.oledText} | HUM: {actual.humedad_suelo}% | TEMP: {actual.temp_c.toFixed(1)}°C | VOL: {actual.volumen_ml} mL
          </Text>
        </View>
      </View>

      {/* 4 Tarjetas KPI */}
      <View style={styles.kpiGrid}>
        <KpiCard
          style={kpiCardStyle}
          title="Humedad Suelo"
          value={actual.humedad_suelo}
          unit="%"
          statusText={humedadStatus}
          subtitle={`Meta: ${config.humedad_min}–${config.humedad_objetivo}%`}
          accentColor={humedadColor}
          icon="leaf-outline"
          progress={actual.humedad_suelo}
        />
        <KpiCard
          style={kpiCardStyle}
          title="Flujo de Agua"
          value={actual.caudal_lpm.toFixed(2)}
          unit="L/min"
          statusText={flujoActivo ? 'Paso detectado' : 'Sin flujo'}
          subtitle={`Sesión: ${actual.volumen_ml} mL`}
          accentColor={colors.cyan}
          icon="water-outline"
          progress={Math.min(100, (actual.caudal_lpm / 15) * 100)}
        />
        <KpiCard
          style={kpiCardStyle}
          title="Temperatura"
          value={actual.temp_c.toFixed(1)}
          unit="°C"
          statusText={actual.temp_c > 32 ? 'Evaporación alta' : 'Temperatura normal'}
          subtitle={isWorker ? 'Medición en sitio' : 'Sensor DS18B20'}
          accentColor={actual.temp_c > 32 ? colors.amber : colors.green}
          icon="thermometer-outline"
          progress={Math.min(100, (actual.temp_c / 45) * 100)}
        />
        <KpiCard
          style={kpiCardStyle}
          title={isWorker ? 'Calidad del Agua' : 'Calidad Agua (TDS)'}
          value={actual.tds_ppm}
          unit="ppm"
          statusText={tdsStatus}
          subtitle={isWorker ? 'Agua del aljibe' : 'Aljibe • Sensor TDS V1.0'}
          accentColor={tdsColor}
          icon="flask-outline"
          progress={Math.min(100, (actual.tds_ppm / 1000) * 100)}
        />
      </View>

      <View style={[styles.lowerGrid, isDesktop && styles.lowerGridDesktop]}>
        <View style={[styles.card, isDesktop && { flex: 1.45 }]}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Resumen histórico del campus</Text>
              <Text style={styles.sectionSub}>Evolución de humedad del suelo y temperatura</Text>
            </View>
            <View style={styles.rangeRow}>
              {[
                { key: 'dia', label: '24H' },
                { key: 'semana', label: '7D' },
                { key: 'mes', label: '30D' },
              ].map((opt) => (
                <Pressable
                  key={opt.key}
                  style={[styles.rangeBtn, range === opt.key && styles.rangeBtnActive]}
                  onPress={() => setRange(opt.key)}
                >
                  <Text style={[styles.rangeText, range === opt.key && styles.rangeTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <TelemetryChart
            data={historial[range]}
            primaryKey="humedad"
            secondaryKey="temp"
            primaryLabel="Humedad suelo (%)"
            secondaryLabel="Temperatura (°C)"
            height={isMobile ? 175 : 210}
          />
        </View>

        <View style={[styles.rightCol, isDesktop && { flex: 1 }]}>
          <View style={[styles.card, styles.aiCard]}>
            <View style={styles.sectionHeader}>
              <View style={styles.aiTitleRow}>
                <Ionicons name="sparkles" size={18} color={colors.purple} />
                <Text style={styles.sectionTitle}>
                  {isWorker ? 'Recomendación Inteligente' : 'Agente Autónomo SIROD'}
                </Text>
              </View>
              <Pressable onPress={() => onNavigate('ia')}>
                <Text style={styles.linkText}>Abrir chat →</Text>
              </Pressable>
            </View>
            <Text style={styles.aiText}>{quickAiText}</Text>

            <View style={styles.quickActionRow}>
              <Pressable style={styles.primaryBtn} onPress={() => onNavigate('control')}>
                <Ionicons name="hand-left-outline" size={16} color={colors.textOnAccent} />
                <Text style={styles.primaryBtnText}>Operación Válvula</Text>
              </Pressable>
              {permissions?.canEditConfig && (
                <Pressable style={styles.secondaryBtn} onPress={() => onNavigate('config')}>
                  <Ionicons name="options-outline" size={16} color={colors.textPrimary} />
                  <Text style={styles.secondaryBtnText}>Umbrales</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Alertas recientes ({activeAlertsCount})</Text>
              <Pressable onPress={() => onNavigate('alertas')}>
                <Text style={styles.linkText}>Ver todas →</Text>
              </Pressable>
            </View>

            {recentAlerts.length === 0 ? (
              <Text style={styles.emptyText}>Sin anomalías registradas en esta zona.</Text>
            ) : (
              recentAlerts.map((alert) => {
                const alertColor =
                  alert.severidad === 'critica'
                    ? colors.red
                    : alert.severidad === 'advertencia'
                    ? colors.amber
                    : colors.cyan;
                return (
                  <View key={alert.id} style={styles.alertRow}>
                    <Ionicons name="alert-circle-outline" size={18} color={alertColor} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.alertTitle} numberOfLines={1}>
                        {alert.titulo}
                      </Text>
                      <Text style={styles.alertMeta}>{alert.fecha}</Text>
                    </View>
                    <StatusBadge
                      label={alert.activa ? 'Activa' : 'Resuelta'}
                      color={alert.activa ? alertColor : colors.textMuted}
                      bg={alert.activa ? `${alertColor}22` : colors.bgInput}
                      dot={false}
                    />
                  </View>
                );
              })
            )}
          </View>
        </View>
      </View>
    </ScrollView>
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
    guestNotice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.amberSoft,
      borderWidth: 1,
      borderColor: colors.amber,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    guestNoticeText: {
      color: colors.textPrimary,
      fontSize: 12,
      flex: 1,
      lineHeight: 17,
    },
    bannerCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      padding: 16,
      gap: 12,
    },
    bannerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },
    bannerTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
      minWidth: 210,
    },
    statusIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bannerEyebrow: {
      color: colors.textMuted,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.6,
    },
    bannerTitle: {
      color: colors.textPrimary,
      fontSize: 17,
      fontWeight: '700',
      marginTop: 2,
    },
    oledBox: {
      backgroundColor: colors.bgOled,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    oledHeader: {
      color: '#22D3EE',
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.8,
      marginBottom: 3,
    },
    oledText: {
      color: '#D1FAE5',
      fontSize: 12,
      fontFamily: 'monospace',
    },
    kpiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    lowerGrid: {
      gap: 16,
    },
    lowerGridDesktop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    rightCol: {
      gap: 16,
    },
    card: {
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 12,
    },
    aiCard: {
      borderColor: colors.purple,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    sectionTitle: {
      color: colors.textPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
    sectionSub: {
      color: colors.textMuted,
      fontSize: 12,
      marginTop: 2,
    },
    rangeRow: {
      flexDirection: 'row',
      backgroundColor: colors.bgInput,
      borderRadius: 10,
      padding: 3,
      gap: 4,
    },
    rangeBtn: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    rangeBtnActive: {
      backgroundColor: colors.cyanSoft,
    },
    rangeText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    rangeTextActive: {
      color: colors.cyan,
    },
    aiTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    linkText: {
      color: colors.cyan,
      fontSize: 12,
      fontWeight: '700',
    },
    aiText: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 20,
    },
    quickActionRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 4,
    },
    primaryBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.cyan,
      paddingVertical: 10,
      borderRadius: 10,
    },
    primaryBtnText: {
      color: colors.textOnAccent,
      fontSize: 13,
      fontWeight: '700',
    },
    secondaryBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.bgCardAlt,
      borderWidth: 1,
      borderColor: colors.borderLight,
      paddingVertical: 10,
      borderRadius: 10,
    },
    secondaryBtnText: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
    },
    alertRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    alertTitle: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
    },
    alertMeta: {
      color: colors.textMuted,
      fontSize: 11,
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: 13,
    },
  });