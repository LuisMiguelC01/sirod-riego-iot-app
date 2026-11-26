import React, { useMemo } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useResponsive } from '../hooks/useResponsive';

const HIGHLIGHTS = [
  {
    icon: 'hardware-chip-outline',
    title: 'Telemetría ESP32 en vivo',
    desc: 'Humedad del suelo, caudal (YF-S201), temperatura y agua del aljibe (TDS).',
  },
  {
    icon: 'water-outline',
    title: 'Válvula Manual Asistida',
    desc: 'Avisos claros al operario en cancha deportiva y zonas verdes con detección de fugas.',
  },
  {
    icon: 'sparkles-outline',
    title: 'Agente IA + Roles RBAC',
    desc: 'Diagnósticos con Gemini API y control para Admin, Trabajador e Invitado.',
  },
];

export default function WelcomeScreen({ onGoToLogin, onEnterGuest }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { width, isCompactLandscape } = useResponsive();
  const isTwoCol = width >= 640;
  const styles = useMemo(() => createStyles(colors, isCompactLandscape), [colors, isCompactLandscape]);

  const content = (
    <View style={isTwoCol ? styles.cardWide : styles.wrapperMobile}>
      {/* Barra superior */}
      <View style={styles.topBar}>
        <View style={styles.badgePill}>
          <View style={styles.liveDot} />
          <Text style={styles.badgeText} numberOfLines={1}>
            UNIAJC Sede Sur • Gestión Hídrica IoT
          </Text>
        </View>

        <Pressable
          style={styles.themeBtn}
          onPress={toggleTheme}
          accessibilityLabel="Cambiar tema"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={isCompactLandscape ? 16 : 19}
            color={isDark ? colors.amber : colors.purple}
          />
        </Pressable>
      </View>

      {/* Cuerpo principal: 2 columnas en horizontal/web, 1 columna en móvil vertical */}
      <View style={isTwoCol ? styles.splitBody : styles.stackBody}>
        <View style={[styles.heroSection, isTwoCol && styles.heroSectionWide]}>
          <View style={[styles.brandHeader, isTwoCol && styles.brandHeaderWide]}>
            <View style={styles.logoRing}>
              <View style={styles.logoInner}>
                <Ionicons
                  name="water"
                  size={isCompactLandscape ? 26 : 38}
                  color={colors.cyan}
                />
              </View>
            </View>

            <View style={isTwoCol ? styles.brandTextWide : styles.brandTextMobile}>
              <Text style={styles.brandTitle}>SIROD</Text>
              <Text
                style={[styles.brandSubtitle, isTwoCol && styles.textLeft]}
                numberOfLines={isCompactLandscape ? 2 : 3}
              >
                Sistema Inteligente de Riego Orientado a la Demanda Hídrica — Sede Sur
              </Text>
            </View>
          </View>

          <View style={styles.highlightsBox}>
            {HIGHLIGHTS.map((item) => (
              <View key={item.title} style={styles.highlightRow}>
                <View style={styles.highlightIcon}>
                  <Ionicons
                    name={item.icon}
                    size={isCompactLandscape ? 16 : 20}
                    color={colors.cyan}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.highlightTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text
                    style={styles.highlightDesc}
                    numberOfLines={isCompactLandscape ? 1 : 2}
                  >
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Panel derecho / inferior de acceso */}
        <View style={isTwoCol ? styles.accessPanelWide : styles.footerMobile}>
          {isTwoCol && (
            <View style={styles.accessHeader}>
              <Text style={styles.accessTitle}>Acceso al Sistema</Text>
              {!isCompactLandscape && (
                <Text style={styles.accessDesc}>
                  Inicia sesión como Administrador o Trabajador, o ingresa como Invitado en modo solo lectura.
                </Text>
              )}
            </View>
          )}

          <Pressable style={styles.primaryBtn} onPress={onGoToLogin}>
            <Ionicons name="log-in-outline" size={18} color={colors.textOnAccent} />
            <Text style={styles.primaryBtnText}>Iniciar sesión</Text>
          </Pressable>

          <Pressable style={styles.guestBtn} onPress={onEnterGuest}>
            <Ionicons name="eye-outline" size={18} color={colors.cyan} />
            <Text style={styles.guestBtnText} numberOfLines={1}>
              {isCompactLandscape ? 'Invitado (Solo lectura)' : 'Ingresar como invitado (Solo lectura)'}
            </Text>
          </Pressable>

          <Text style={styles.guestNote} numberOfLines={isCompactLandscape ? 2 : 3}>
            El modo Invitado permite a jurados y docentes visualizar toda la app y probar la IA sin modificar configuraciones.
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      {isCompactLandscape ? (
        <View style={styles.compactContainer}>{content}</View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const createStyles = (colors, compact) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.bgPrimary,
    },
    compactContainer: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: 20,
    },
    wrapperMobile: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
      justifyContent: 'space-between',
      gap: 20,
    },
    cardWide: {
      width: '100%',
      maxWidth: 940,
      alignSelf: 'center',
      backgroundColor: colors.bgCard,
      borderRadius: compact ? 16 : 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: compact ? 14 : 28,
      gap: compact ? 10 : 24,
    },
    topBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    badgePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.bgCardAlt,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: compact ? 10 : 12,
      paddingVertical: compact ? 4 : 6,
      borderRadius: 999,
      flexShrink: 1,
    },
    liveDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.green,
    },
    badgeText: {
      color: colors.textSecondary,
      fontSize: compact ? 11 : 12,
      fontWeight: '600',
    },
    themeBtn: {
      width: compact ? 32 : 38,
      height: compact ? 32 : 38,
      borderRadius: 10,
      backgroundColor: colors.bgCardAlt,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stackBody: {
      flex: 1,
      justifyContent: 'space-between',
      gap: 20,
    },
    splitBody: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: compact ? 14 : 28,
    },
    heroSection: {
      alignItems: 'center',
      gap: compact ? 8 : 14,
    },
    heroSectionWide: {
      flex: 1.25,
      alignItems: 'stretch',
    },
    brandHeader: {
      alignItems: 'center',
      gap: 8,
    },
    brandHeaderWide: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: compact ? 10 : 16,
    },
    brandTextMobile: {
      alignItems: 'center',
      gap: 4,
    },
    brandTextWide: {
      flex: 1,
      alignItems: 'flex-start',
      gap: 2,
    },
    logoRing: {
      width: compact ? 52 : 80,
      height: compact ? 52 : 80,
      borderRadius: compact ? 15 : 22,
      backgroundColor: colors.cyanSoft,
      borderWidth: 1.5,
      borderColor: colors.cyan,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoInner: {
      width: compact ? 38 : 60,
      height: compact ? 38 : 60,
      borderRadius: compact ? 11 : 16,
      backgroundColor: colors.bgCard,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandTitle: {
      color: colors.textPrimary,
      fontSize: compact ? 22 : 32,
      fontWeight: '800',
      letterSpacing: 2.5,
    },
    brandSubtitle: {
      color: colors.textSecondary,
      fontSize: compact ? 11 : 14,
      textAlign: 'center',
      lineHeight: compact ? 15 : 20,
      maxWidth: 360,
    },
    textLeft: {
      textAlign: 'left',
    },
    highlightsBox: {
      width: '100%',
      backgroundColor: colors.bgCardAlt,
      borderRadius: compact ? 12 : 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: compact ? 10 : 16,
      gap: compact ? 7 : 12,
    },
    highlightRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: compact ? 8 : 12,
    },
    highlightIcon: {
      width: compact ? 28 : 36,
      height: compact ? 28 : 36,
      borderRadius: 8,
      backgroundColor: colors.cyanSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    highlightTitle: {
      color: colors.textPrimary,
      fontSize: compact ? 12 : 13,
      fontWeight: '700',
    },
    highlightDesc: {
      color: colors.textSecondary,
      fontSize: compact ? 10.5 : 12,
      lineHeight: compact ? 14 : 17,
    },
    footerMobile: {
      gap: 10,
      paddingBottom: 4,
    },
    accessPanelWide: {
      flex: 0.9,
      backgroundColor: colors.bgCardAlt,
      borderRadius: compact ? 14 : 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: compact ? 14 : 22,
      gap: compact ? 9 : 12,
    },
    accessHeader: {
      gap: 4,
      marginBottom: compact ? 2 : 6,
    },
    accessTitle: {
      color: colors.textPrimary,
      fontSize: compact ? 16 : 20,
      fontWeight: '700',
    },
    accessDesc: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },
    primaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.cyan,
      paddingVertical: compact ? 11 : 14,
      paddingHorizontal: 14,
      borderRadius: 12,
    },
    primaryBtnText: {
      color: colors.textOnAccent,
      fontSize: compact ? 13 : 15,
      fontWeight: '700',
    },
    guestBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.cyanSoft,
      borderWidth: 1,
      borderColor: colors.cyan,
      paddingVertical: compact ? 10 : 13,
      paddingHorizontal: 12,
      borderRadius: 12,
      overflow: 'hidden',
    },
    guestBtnText: {
      color: colors.cyan,
      fontSize: compact ? 12.5 : 14,
      fontWeight: '700',
      flexShrink: 1,
    },
    guestNote: {
      color: colors.textMuted,
      fontSize: compact ? 10 : 11,
      textAlign: 'center',
      lineHeight: compact ? 14 : 16,
    },
  });