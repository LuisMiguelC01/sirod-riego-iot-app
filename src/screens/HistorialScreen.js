import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, Share, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { CAMPUS_BASELINE } from '../data/mockData';
import { ROLES } from '../services/userService';
import StatusBadge from '../components/common/StatusBadge';
import TelemetryChart from '../components/charts/TelemetryChart';

export default function HistorialScreen({ sirod, currentUser }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { activeZone, allBitacora, permissions } = sirod;
  const { historial, bitacora, resumen_consumo, actual } = activeZone;

  const [range, setRange] = useState('dia');
  const [secondaryMetric, setSecondaryMetric] = useState('temp');
  const [adminScope, setAdminScope] = useState('todas'); // 'todas' | 'zona'
  const [exportMsg, setExportMsg] = useState('');

  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const isWorker = currentUser?.role === ROLES.TRABAJADOR;

  // Filtrado de bitácoras según rol
  const visibleBitacora = useMemo(() => {
    if (isAdmin) {
      return adminScope === 'todas'
        ? allBitacora
        : (bitacora || []).map((b) => ({
            ...b,
            zonaNombre: b.zonaNombre || activeZone.nombre,
          }));
    }

    if (isWorker) {
      return allBitacora.filter(
        (b) =>
          (b.authorUid && b.authorUid === currentUser?.uid) ||
          (b.authorEmail &&
            currentUser?.email &&
            b.authorEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
          (b.responsable &&
            currentUser?.name &&
            b.responsable.toLowerCase() === currentUser.name.toLowerCase())
      );
    }

    // Invitado: muestra la bitácora de la zona activa
    return (bitacora || []).map((b) => ({
      ...b,
      zonaNombre: b.zonaNombre || activeZone.nombre,
    }));
  }, [isAdmin, isWorker, adminScope, allBitacora, bitacora, activeZone.nombre, currentUser]);

  const litrosAhorradosHoy = Math.max(
    0,
    CAMPUS_BASELINE.riego_sin_control_ldia - resumen_consumo.litros_hoy
  );

  const handleExportCSV = async () => {
    const headers = 'Fecha,Zona,Responsable,Evento,Estado,Litros,HumedadInicio(%),HumedadFin(%)';
    const rows = visibleBitacora.map(
      (b) =>
        `"${b.fecha}","${b.zonaNombre || activeZone.nombre}","${b.responsable || 'Sistema'}","${b.evento}","${b.duracion}","${b.litros}",${b.humedad_inicio},${b.humedad_fin}`
    );
    const csvContent = [headers, ...rows].join('\n');

    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `sirod_bitacora_${isAdmin ? adminScope : activeZone.id}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setExportMsg('Reporte CSV descargado correctamente.');
      } else {
        await Share.share({
          title: `Reporte SIROD UNIAJC`,
          message: csvContent,
        });
        setExportMsg('Reporte CSV listo para compartir.');
      }
      setTimeout(() => setExportMsg(''), 3500);
    } catch (_) {
      setExportMsg('No se pudo exportar el reporte en este dispositivo.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>Historial, KPIs y Bitácoras</Text>
          <Text style={styles.pageSub}>
            Medición de demanda hídrica y trazabilidad operativa en {CAMPUS_BASELINE.institucion}.
          </Text>
        </View>
        <Pressable style={styles.exportBtn} onPress={handleExportCSV}>
          <Ionicons name="download-outline" size={17} color={colors.textOnAccent} />
          <Text style={styles.exportBtnText}>Exportar CSV</Text>
        </Pressable>
      </View>

      {exportMsg ? (
        <View style={styles.noticeBox}>
          <Ionicons name="checkmark-circle-outline" size={16} color={colors.green} />
          <Text style={styles.noticeText}>{exportMsg}</Text>
        </View>
      ) : null}

      <View style={styles.baselineCard}>
        <View style={styles.baselineHeader}>
          <Ionicons name="analytics-outline" size={18} color={colors.cyan} />
          <Text style={styles.baselineTitle}>Línea Base Campus UNIAJC Sede Sur</Text>
        </View>
        <Text style={styles.baselineText}>
          Consumo total estimado del campus: {CAMPUS_BASELINE.consumo_total_campus_ldia.toLocaleString('es-CO')} L/día • Riego histórico sin medición: {'>'}{CAMPUS_BASELINE.riego_sin_control_ldia.toLocaleString('es-CO')} L/día • Fuente: {CAMPUS_BASELINE.fuente_riego}.
        </Text>
      </View>

      <View style={styles.summaryGrid}>
        <SummaryCard
          label="Sesión actual (ESP32)"
          value={`${(actual.volumen_ml / 1000).toFixed(2)} L`}
          sub={`${actual.volumen_ml} mL medidos`}
          color={colors.cyan}
          icon="water-outline"
          styles={styles}
        />
        <SummaryCard
          label="Consumo proyectado hoy"
          value={`${resumen_consumo.litros_hoy.toLocaleString('es-CO')} L`}
          sub="Vs. >13.000 L/día sin control"
          color={colors.textPrimary}
          icon="today-outline"
          styles={styles}
        />
        <SummaryCard
          label="Ahorro estimado hoy"
          value={`${litrosAhorradosHoy.toLocaleString('es-CO')} L`}
          sub={`-${resumen_consumo.ahorro_estimado_pct}% en picos de riego`}
          color={colors.green}
          icon="trending-down-outline"
          styles={styles}
        />
        <SummaryCard
          label="Acumulado mensual"
          value={`${(resumen_consumo.litros_mes / 1000).toFixed(1)} m³`}
          sub={`${resumen_consumo.litros_mes.toLocaleString('es-CO')} L totales`}
          color={colors.purple}
          icon="calendar-outline"
          styles={styles}
        />
      </View>

      <View style={styles.card}>
        <View style={styles.chartToolbar}>
          <View style={styles.pillGroup}>
            {[
              { key: 'dia', label: 'Día' },
              { key: 'semana', label: 'Semana' },
              { key: 'mes', label: 'Mes' },
            ].map((item) => (
              <Pressable
                key={item.key}
                style={[styles.pillBtn, range === item.key && styles.pillBtnActive]}
                onPress={() => setRange(item.key)}
              >
                <Text style={[styles.pillText, range === item.key && styles.pillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.pillGroup}>
            <Pressable
              style={[styles.pillBtn, secondaryMetric === 'temp' && styles.pillBtnActive]}
              onPress={() => setSecondaryMetric('temp')}
            >
              <Text style={[styles.pillText, secondaryMetric === 'temp' && styles.pillTextActive]}>
                vs Temperatura
              </Text>
            </Pressable>
            <Pressable
              style={[styles.pillBtn, secondaryMetric === 'caudal' && styles.pillBtnActive]}
              onPress={() => setSecondaryMetric('caudal')}
            >
              <Text style={[styles.pillText, secondaryMetric === 'caudal' && styles.pillTextActive]}>
                vs Flujo/Litros
              </Text>
            </Pressable>
          </View>
        </View>

        <TelemetryChart
          data={historial[range]}
          primaryKey="humedad"
          secondaryKey={secondaryMetric}
          primaryLabel="Humedad suelo (%)"
          secondaryLabel={secondaryMetric === 'temp' ? 'Temperatura (°C)' : 'Caudal / Consumo'}
          height={215}
        />
      </View>

      {/* Sección de Bitácoras adaptada al rol */}
      <View style={styles.card}>
        <View style={styles.bitacoraHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>
              {isAdmin
                ? 'Bitácora General de Operaciones'
                : isWorker
                ? 'Mis Bitácoras Registradas'
                : 'Bitácora de Maniobras y Riegos'}
            </Text>
            <Text style={styles.cardSub}>
              {isAdmin
                ? 'Supervisa todos los registros realizados por trabajadores y administradores en el campus.'
                : isWorker
                ? `Mostrando únicamente los registros creados por ${currentUser?.name}.`
                : `Historial de maniobras en ${activeZone.nombre}.`}
            </Text>
          </View>

          {isAdmin && (
            <View style={styles.pillGroup}>
              <Pressable
                style={[styles.pillBtn, adminScope === 'todas' && styles.pillBtnActive]}
                onPress={() => setAdminScope('todas')}
              >
                <Text style={[styles.pillText, adminScope === 'todas' && styles.pillTextActive]}>
                  Todas ({allBitacora.length})
                </Text>
              </Pressable>
              <Pressable
                style={[styles.pillBtn, adminScope === 'zona' && styles.pillBtnActive]}
                onPress={() => setAdminScope('zona')}
              >
                <Text style={[styles.pillText, adminScope === 'zona' && styles.pillTextActive]}>
                  Zona activa
                </Text>
              </Pressable>
            </View>
          )}

          {isWorker && (
            <StatusBadge
              label={`${visibleBitacora.length} tuyos`}
              color={colors.cyan}
              bg={colors.cyanSoft}
              dot={false}
            />
          )}
        </View>

        {visibleBitacora.length === 0 ? (
          <View style={styles.emptyLogBox}>
            <Ionicons name="document-text-outline" size={26} color={colors.textMuted} />
            <Text style={styles.emptyLogText}>
              {isWorker
                ? 'Aún no has registrado maniobras en campo. Ve a la pestaña "Operación" para confirmar una apertura, cierre o inspección.'
                : 'Sin registros en esta bitácora todavía.'}
            </Text>
          </View>
        ) : (
          visibleBitacora.map((item) => (
            <View key={item.id} style={styles.logRow}>
              <View style={styles.logIcon}>
                <Ionicons name="time-outline" size={18} color={colors.cyan} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.logTitle}>{item.evento}</Text>
                <Text style={styles.logMeta}>
                  {item.fecha} • {item.responsable || 'Sistema SIROD'} • {item.zonaNombre}
                </Text>
                <Text style={styles.logMeta}>
                  Humedad: {item.humedad_inicio}% → {item.humedad_fin}%
                </Text>
              </View>
              <View style={styles.logStats}>
                <Text style={styles.logLiters}>{item.litros}</Text>
                <Text style={styles.logDuration}>{item.duracion}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function SummaryCard({ label, value, sub, color, icon, styles }) {
  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryHeader}>
        <Ionicons name={icon} size={17} color={color} />
        <Text style={styles.summaryLabel}>{label}</Text>
      </View>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={styles.summarySub}>{sub}</Text>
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
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 12,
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
    exportBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.cyan,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 10,
    },
    exportBtnText: {
      color: colors.textOnAccent,
      fontSize: 13,
      fontWeight: '700',
    },
    noticeBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.greenSoft,
      borderWidth: 1,
      borderColor: colors.green,
      borderRadius: 10,
      padding: 10,
    },
    noticeText: {
      color: colors.textPrimary,
      fontSize: 13,
    },
    baselineCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.cyan,
      padding: 14,
      gap: 6,
    },
    baselineHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    baselineTitle: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '700',
    },
    baselineText: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18,
    },
    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    summaryCard: {
      flex: 1,
      minWidth: 150,
      backgroundColor: colors.bgCard,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 4,
    },
    summaryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    summaryLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    summaryValue: {
      fontSize: 21,
      fontWeight: '800',
      marginTop: 4,
    },
    summarySub: {
      color: colors.textMuted,
      fontSize: 11,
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
    bitacoraHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },
    chartToolbar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 8,
    },
    pillGroup: {
      flexDirection: 'row',
      backgroundColor: colors.bgInput,
      borderRadius: 10,
      padding: 3,
      gap: 4,
    },
    pillBtn: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 8,
    },
    pillBtnActive: {
      backgroundColor: colors.cyanSoft,
    },
    pillText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
    },
    pillTextActive: {
      color: colors.cyan,
    },
    emptyLogBox: {
      alignItems: 'center',
      padding: 20,
      gap: 8,
      backgroundColor: colors.bgInput,
      borderRadius: 12,
    },
    emptyLogText: {
      color: colors.textSecondary,
      fontSize: 12.5,
      textAlign: 'center',
      lineHeight: 18,
    },
    logRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    logIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.cyanSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logTitle: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '600',
    },
    logMeta: {
      color: colors.textMuted,
      fontSize: 11,
      marginTop: 2,
    },
    logStats: {
      alignItems: 'flex-end',
    },
    logLiters: {
      color: colors.cyan,
      fontSize: 14,
      fontWeight: '700',
    },
    logDuration: {
      color: colors.textSecondary,
      fontSize: 11,
    },
  });