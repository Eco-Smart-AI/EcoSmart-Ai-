import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, type } from '@/theme';

interface Props {
  labels: string[];
  /** Index of the current step; it and every earlier step are filled green. */
  currentIndex: number;
}

/** Figma: "Pickup steps" — 4px bars with 12px labels underneath (G-P01 – G-P06, G-T01 – G-T03). */
export const StepBars: React.FC<Props> = ({ labels, currentIndex }) => (
  <View style={styles.container} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: labels.length, now: currentIndex + 1 }}>
    <View style={styles.row}>
      {labels.map((l, i) => (
        <View key={l} style={[styles.bar, i <= currentIndex && styles.barDone]} />
      ))}
    </View>
    <View style={styles.row}>
      {labels.map((l, i) => (
        <Text key={l} style={[styles.label, i <= currentIndex && styles.labelDone]} numberOfLines={1}>
          {l}
        </Text>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { gap: 6, width: '100%' },
  row: { flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  barDone: { backgroundColor: colors.action },
  label: { ...type.caption, flex: 1, textAlign: 'center', color: colors.inkMuted },
  labelDone: { color: colors.action },
});

export default StepBars;
