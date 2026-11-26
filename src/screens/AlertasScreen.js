import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import StatusBadge from '../components/common/StatusBadge';

const RULES_SUMMARY = [
  { title: 'Cierre urgente de válvula', rule: 'Humedad ≥ Meta + Flujo > 0.05 L/min' },
  { title: 'Posible fuga / apertura sin orden', rule: 'Estado 0 + Flujo > 0.05 L/min' },
  { title: 'Orden de apertura pendiente', rule: 'Humedad < Mínimo + Flujo = 0 L/min' },
  { title: 'Suelo críticamente seco', rule: 'Humedad ≤ (Mínimo - 10%)' },
  { title: 'Salinidad alta en aljibe (TDS)', rule: 'Lectura TDS > 800 ppm' },
  { title: 'Desconexión ESP32', rule: 'Sin reporte Wi-Fi > 2 min' },
];

export default function AlertasScreen({ sirod }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { allAlerts, activeAlertsCount, resolveAlert, permissions } = sirod;
  const [tab, setTab] = useState('activas');

  const isWorker = Boolean(permissions?.canOperateField && !permissions?.canEditConfig);
  const filtered = allAlerts.filter((a) => (tab === 'activas' ? a.activa : !a.activa));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View>
        <Text style={styles.pageTitle}>
          {isWorker ? 'Avisos y Alertas de Riego' : 'Centro de Alertas y Agente Autónomo'}
        </Text>
        <Text style={styles.pageSub}>
          {isWorker
            ? 'Notificaciones automáticas para cuidar la cancha, las zonas verdes y evitar desperdicios de agua.'
            : 'Reglas de decisión automática cruzando humedad del suelo, sensor de flujo YF-S201, TDS y conexión del ESP32.'}
        </Text>
      </View>

      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabBtn, tab === 'activas' && styles.tabBtnActive]}
          onPress={() => setTab('activas')}
        >
          <Text style={[styles.tabText, tab === 'activas' && styles.tabTextActive]}>
            Activas ({activeAlertsCount})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'historial' && styles.tabBtnActive]}
          onPress={() => setTab('historial')}
        >
          <Text style={[styles.tabText, tab === 'historial' && styles.tabTextActive]}>
            Historial ({allAlerts.length - activeAlertsCount})
          </Text>
        </Pressable>
      </View>

      {filtered.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="shield-checkmark-outline" size={34} color={colors.green} />
          <Text style={styles.emptyTitle}>
            {tab === 'activas' ? 'Sin alertas activas' : 'Sin alertas en historial'}
          </Text>
          <Text style={styles.emptySub}>
            La zona de riego y la válvula de bola operan dentro de parámetros normales.
          </Text>
        </View>
      ) : (
        filtered.map((alert) => {
          const color =
            alert.severidad === 'critica'
              ? colors.red
              : alert.severidad === 'advertencia'
              ? colors.amber
              : colors.cyan;
          const bg =
            alert.severidad === 'critica'
              ? colors.redSoft
              : alert.severidad === 'advertencia'
              ? colors.amberSoft
              : colors.cyanSoft;

          return (
            <View key={alert.id} style={[styles.alertCard, { borderLeftColor: color }]}>
              <View style={styles.alertTop}>
                <View style={styles.alertTitleRow}>
                  <Ionicons name="warning-outline" size={20} color={color} />
                  <Text style={styles.alertTitle}>{alert.titulo}</Text>
                </View>
                <StatusBadge
                  label={alert.severidad.toUpperCase()}
                  color={color}
                  bg={bg}
                  dot={false}
                />
              </View>

              <Text style={styles.alertMsg}>{alert.mensaje}</Text>

              <View style={styles.alertFooter}>
                <Text style={styles.alertDate}>{alert.fecha}</Text>
                {alert.activa && permissions?.canResolveAlerts && (
                  <Pressable style={styles.resolveBtn} onPress={() => resolveAlert(alert.id)}>
                    <Ionicons name="checkmark-done-outline" size={15} color={colors.green} />
                    <Text style={styles.resolveBtnText}>Marcar resuelta</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })
      )}

      {/* Fórmulas lógicas del agente autónomo: ocultas para Trabajador, visibles para Admin e Invitado */}
      {!isWorker && (
        <View style={styles.rulesCard}>
          <Text style={styles.rulesTitle}>Reglas activas del agente autónomo (Válvula Manual)</Text>
          {RULES_SUMMARY.map((r) => (
            <View key={r.title} style={styles.ruleRow}>
              <Text style={styles.ruleName}>{r.title}</Text>
              <Text style={styles.ruleFormula}>{r.rule}</Text>
            </View>
          ))}
        </View>
      )}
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
      gap: 14,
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
    tabBar: {
      flexDirection: 'row',
      backgroundColor: colors.bgCard,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 4,
      gap: 6,
    },
    tabBtn: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 10,
      borderRadius: 9,
    },
    tabBtnActive: {
      backgroundColor: colors.cyanSoft,
    },
    tabText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
    },
    tabTextActive: {
      color: colors.cyan,
    },
    emptyCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 28,
      alignItems: 'center',
      gap: 8,
    },
    emptyTitle: {
      color: colors.textPrimary,
      fontSize: 16,
      fontWeight: '700',
    },
    emptySub: {
      color: colors.textSecondary,
      fontSize: 13,
      textAlign: 'center',
    },
    alertCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      borderLeftWidth: 4,
      padding: 14,
      gap: 8,
    },
    alertTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    alertTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    alertTitle: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
      flex: 1,
    },
    alertMsg: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },
    alertFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
    },
    alertDate: {
      color: colors.textMuted,
      fontSize: 11,
    },
    resolveBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.greenSoft,
      borderWidth: 1,
      borderColor: colors.green,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    resolveBtnText: {
      color: colors.green,
      fontSize: 12,
      fontWeight: '700',
    },
    rulesCard: {
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      gap: 10,
      marginTop: 4,
    },
    rulesTitle: {
      color: colors.textPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    ruleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 10,
      flexWrap: 'wrap',
    },
    ruleName: {
      color: colors.textPrimary,
      fontSize: 12,
      fontWeight: '600',
    },
    ruleFormula: {
      color: colors.textMuted,
      fontSize: 11,
      fontFamily: 'monospace',
    },
  });