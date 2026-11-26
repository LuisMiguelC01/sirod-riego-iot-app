import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Line, Circle, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';

export default function TelemetryChart({
  data = [],
  primaryKey = 'humedad',
  secondaryKey = 'temp',
  primaryLabel = 'Humedad (%)',
  secondaryLabel = 'Temp (°C)',
  height = 190,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!data || data.length === 0) {
    return (
      <View style={[styles.emptyBox, { height }]}>
        <Text style={styles.emptyText}>Sin datos históricos disponibles.</Text>
      </View>
    );
  }

  const width = 560;
  const padX = 36;
  const padY = 20;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const maxPrimary = 100;
  const maxSecondary = Math.max(...data.map((d) => d[secondaryKey] || 0), 40);

  const getPoints = (key, maxVal) =>
    data
      .map((item, idx) => {
        const x = padX + (data.length === 1 ? chartW / 2 : (idx / (data.length - 1)) * chartW);
        const val = Number(item[key] || 0);
        const y = padY + chartH - (Math.min(val, maxVal) / maxVal) * chartH;
        return `${x},${y}`;
      })
      .join(' ');

  const primaryPoints = getPoints(primaryKey, maxPrimary);
  const secondaryPoints = getPoints(secondaryKey, maxSecondary);

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.green }]} />
          <Text style={styles.legendText}>{primaryLabel}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.cyan }]} />
          <Text style={styles.legendText}>{secondaryLabel}</Text>
        </View>
      </View>

      <View style={styles.svgContainer}>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padY + chartH - (tick / 100) * chartH;
            return (
              <React.Fragment key={tick}>
                <Line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke={colors.border}
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <SvgText x={6} y={y + 4} fill={colors.textMuted} fontSize="11">
                  {tick}
                </SvgText>
              </React.Fragment>
            );
          })}

          <Polyline
            points={primaryPoints}
            fill="none"
            stroke={colors.green}
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <Polyline
            points={secondaryPoints}
            fill="none"
            stroke={colors.cyan}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {data.map((item, idx) => {
            const x = padX + (data.length === 1 ? chartW / 2 : (idx / (data.length - 1)) * chartW);
            const y1 = padY + chartH - (Math.min(item[primaryKey] || 0, maxPrimary) / maxPrimary) * chartH;
            const y2 = padY + chartH - (Math.min(item[secondaryKey] || 0, maxSecondary) / maxSecondary) * chartH;
            return (
              <React.Fragment key={`${item.hora}_${idx}`}>
                <Circle cx={x} cy={y1} r="3.5" fill={colors.green} />
                <Circle cx={x} cy={y2} r="3" fill={colors.cyan} />
                <SvgText
                  x={x}
                  y={height - 4}
                  fill={colors.textSecondary}
                  fontSize="11"
                  textAnchor="middle"
                >
                  {item.hora}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    legendRow: {
      flexDirection: 'row',
      gap: 16,
      marginBottom: 8,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    legendText: {
      color: colors.textSecondary,
      fontSize: 12,
    },
    svgContainer: {
      width: '100%',
      overflow: 'hidden',
    },
    emptyBox: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.bgInput,
      borderRadius: 12,
    },
    emptyText: {
      color: colors.textMuted,
      fontSize: 13,
    },
  });