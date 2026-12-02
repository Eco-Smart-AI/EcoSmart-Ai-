import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

export const TrustMetrics: React.FC = () => {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {/* Cell 1: Pilot Location */}
        <View style={[styles.cell, styles.borderRight, styles.borderBottom]}>
          <Text style={styles.value}>{t('landing.metrics.kubwa')}</Text>
          <Text style={styles.label}>{t('landing.metrics.kubwaSub')}</Text>
        </View>

        {/* Cell 2: Free to join */}
        <View style={[styles.cell, styles.borderBottom]}>
          <Text style={styles.value}>{t('landing.metrics.free')}</Text>
          <Text style={styles.label}>{t('landing.metrics.freeSub')}</Text>
        </View>

        {/* Cell 3: Recyclers ID Checked */}
        <View style={[styles.cell, styles.borderRight]}>
          <Text style={styles.value}>{t('landing.metrics.verified')}</Text>
          <Text style={styles.label}>{t('landing.metrics.verifiedSub')}</Text>
        </View>

        {/* Cell 4: Escrow Protection */}
        <View style={styles.cell}>
          <Text style={styles.value}>{t('landing.metrics.escrow')}</Text>
          <Text style={styles.label}>{t('landing.metrics.escrowSub')}</Text>
        </View>
      </View>
    </View>
  );
};

// Figma: S-01 → "Pilot facts" (bordered 2×2 grid, radius 16, inside 20/24 padding).
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  cell: {
    width: '50%',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  borderRight: {
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  value: {
    ...type.title2,
    color: colors.action,
    textAlign: 'center',
  },
  label: {
    ...type.small,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
