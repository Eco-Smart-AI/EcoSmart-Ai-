import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Scan, Zap, TrendingUp } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

export const HowItWorksSteps: React.FC = () => {
  const { t } = useTranslation();
  const steps = [
    { n: 1, Icon: Scan, title: t('landing.howItWorks.step1Title'), sub: t('landing.howItWorks.step1Sub') },
    { n: 2, Icon: Zap, title: t('landing.howItWorks.step2Title'), sub: t('landing.howItWorks.step2Sub') },
    { n: 3, Icon: TrendingUp, title: t('landing.howItWorks.step3Title'), sub: t('landing.howItWorks.step3Sub') },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>{t('landing.howItWorks.title')}</Text>
      {steps.map(({ n, Icon, title, sub }) => (
        <View key={n} style={styles.step}>
          <View style={styles.numberBadge}>
            <Text style={styles.numberText}>{n}</Text>
          </View>
          <View style={styles.stepCard}>
            <View style={styles.iconBox}>
              <Icon size={18} color={colors.action} />
            </View>
            <View style={styles.content}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.sub}>{sub}</Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};

// Figma: S-01 → "How it works" (number outside the card).
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 28,
    gap: 16,
  },
  sectionTitle: {
    ...type.title2,
    color: colors.ink,
    textAlign: 'center',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    ...type.bodyStrong,
    color: colors.onAction,
  },
  stepCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...type.bodyStrong,
    color: colors.ink,
  },
  sub: {
    ...type.small,
    color: colors.inkMuted,
  },
});
