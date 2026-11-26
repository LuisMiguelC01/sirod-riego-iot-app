import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

function renderInlineBold(text, baseStyle, boldStyle) {
  const parts = String(text).split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={idx} style={[baseStyle, boldStyle]}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    return (
      <Text key={idx} style={baseStyle}>
        {part}
      </Text>
    );
  });
}

export default function FormattedText({ text, color, accentColor, fontSize = 13 }) {
  const lines = String(text || '')
    .replace(/\r/g, '')
    .split('\n');

  const baseStyle = {
    color,
    fontSize,
    lineHeight: Math.round(fontSize * 1.5),
  };

  const boldStyle = {
    fontWeight: '700',
    color,
  };

  return (
    <View style={styles.container}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();

        if (!line) {
          return <View key={index} style={styles.spacer} />;
        }

        // Encabezados tipo ### Título
        if (/^#{1,3}\s+/.test(line)) {
          const cleanHeading = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
          return (
            <Text key={index} style={[baseStyle, styles.heading, { color }]}>
              {cleanHeading}
            </Text>
          );
        }

        // Viñetas tipo "* texto" o "- texto"
        if (/^[-*•]\s+/.test(line)) {
          const content = line.replace(/^[-*•]\s+/, '');
          return (
            <View key={index} style={styles.bulletRow}>
              <Text style={[baseStyle, styles.bulletDot, { color: accentColor || color }]}>•</Text>
              <Text style={[baseStyle, styles.bulletText]}>
                {renderInlineBold(content, baseStyle, boldStyle)}
              </Text>
            </View>
          );
        }

        // Párrafo normal con negritas inline
        return (
          <Text key={index} style={baseStyle}>
            {renderInlineBold(line, baseStyle, boldStyle)}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  spacer: {
    height: 4,
  },
  heading: {
    fontWeight: '800',
    marginTop: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingLeft: 2,
  },
  bulletDot: {
    fontWeight: '800',
  },
  bulletText: {
    flex: 1,
  },
});