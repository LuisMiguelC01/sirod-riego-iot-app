import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

export default function StatusBadge({ label, color, bg, dot = true }) {
  const { colors } = useTheme();
  const resolvedColor = color || colors.green;
  const resolvedBg = bg || colors.greenSoft;

  return (
    <View style={[styles.badge, { backgroundColor: resolvedBg, borderColor: resolvedColor }]}>
      {dot && <View style={[styles.dot, { backgroundColor: resolvedColor }]} />}
      <Text style={[styles.text, { color: resolvedColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});