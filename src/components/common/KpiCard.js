import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeContext';

export default function KpiCard({
  title,
  value,
  unit,
  statusText,
  subtitle,
  accentColor,
  icon,
  progress = 0,
  style,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const safeProgress = Math.max(0, Math.min(100, Number(progress) || 0));
  const color = accentColor || colors.cyan;

  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: `${color}22` }]}>
          <Ionicons name={icon} size={17} color={color} />
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      </View>

      <View style={styles.valueRow}>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>

      <View style={styles.metaBlock}>
        <Text style={[styles.statusText, { color }]} numberOfLines={1}>
          {statusText}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${safeProgress}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      flexGrow: 1,
      flexBasis: '46%',
      minWidth: 145,
      backgroundColor: colors.bgCard,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 10,
      justifyContent: 'space-between',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    iconBox: {
      width: 32,
      height: 32,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    title: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 11.5,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      lineHeight: 15,
    },
    valueRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 5,
      marginVertical: 2,
    },
    value: {
      color: colors.textPrimary,
      fontSize: 25,
      fontWeight: '800',
      flexShrink: 1,
    },
    unit: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    metaBlock: {
      gap: 3,
    },
    statusText: {
      fontSize: 12,
      fontWeight: '700',
    },
    subtitle: {
      color: colors.textMuted,
      fontSize: 11,
    },
    track: {
      height: 6,
      borderRadius: 4,
      backgroundColor: colors.bgInput,
      overflow: 'hidden',
      marginTop: 2,
    },
    fill: {
      height: '100%',
      borderRadius: 4,
    },
  });