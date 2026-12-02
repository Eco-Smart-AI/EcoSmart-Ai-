import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

export const TestimonialCard: React.FC = () => {
  const { t } = useTranslation();

  return (
    <View style={styles.card}>
      <Text style={styles.quoteIcon}>“</Text>
      <Text style={styles.quoteText}>{t('landing.testimonial.quote')}</Text>

      <View style={styles.authorRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarInitial}>A</Text>
        </View>
        <View style={styles.authorDetails}>
          <Text style={styles.authorName}>{t('landing.testimonial.name')}</Text>
          <Text style={styles.authorMeta}>{t('landing.testimonial.meta')}</Text>
        </View>
        <View style={styles.controls}>
          <TouchableOpacity style={styles.chevronBtn} activeOpacity={0.7}>
            <ChevronLeft size={18} color={colors.inkMuted} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.chevronBtn} activeOpacity={0.7}>
            <ChevronRight size={18} color={colors.inkMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

// Figma: S-01 → "Testimonial" (quote card radius 20, padding 20, gap 14).
const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    marginVertical: 28,
    padding: 20,
    gap: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  quoteIcon: {
    ...type.amountXl,
    color: colors.brand,
  },
  quoteText: {
    ...type.bodyLg,
    color: colors.ink,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    ...type.bodyStrong,
    color: colors.brandDeep,
  },
  authorDetails: {
    flex: 1,
    gap: 2,
  },
  authorName: {
    ...type.bodyStrong,
    color: colors.ink,
  },
  authorMeta: {
    ...type.small,
    color: colors.inkMuted,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
  },
  chevronBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
