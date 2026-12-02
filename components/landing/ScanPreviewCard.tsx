import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Scan, ChevronRight, Leaf, Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, fonts, type, radius } from '@/theme';

interface Props {
  onFindRecycler?: () => void;
}

/** Figma: Design system → 06 · Landing → Hero carousel · Slide 1 ("Scan result card"). */
export const ScanPreviewCard: React.FC<Props> = ({ onFindRecycler }) => {
  const { t } = useTranslation();
  // The translation keeps a leading "✓ " / trailing " →" for older layouts; the design uses icons instead.
  const identified = t('landing.scanPreview.identified').replace(/^✓\s*/, '');
  const findRecycler = t('landing.scanPreview.findRecycler').replace(/\s*→\s*$/, '');

  return (
    <View style={styles.card}>
      <View style={styles.browserBar}>
        <View style={[styles.dot, { backgroundColor: '#FF5F57' }]} />
        <View style={[styles.dot, { backgroundColor: '#FEBC2E' }]} />
        <View style={[styles.dot, { backgroundColor: '#28C840' }]} />
        <View style={styles.urlPill}>
          <Text style={styles.urlText} numberOfLines={1}>
            {t('landing.scanPreview.url')}
          </Text>
        </View>
      </View>

      <View style={styles.topRow}>
        <View style={styles.leafIcon}>
          <Leaf size={16} color={colors.action} />
        </View>
        <Text style={styles.resultTitle}>{t('landing.scanPreview.scanResult')}</Text>
        <View style={styles.identifiedPill}>
          <Check size={12} color={colors.brandDeep} strokeWidth={3} />
          <Text style={styles.identifiedText}>{identified}</Text>
        </View>
      </View>

      <View style={styles.item}>
        <View style={styles.scanIconFrame}>
          <Scan size={22} color={colors.action} />
        </View>
        <View style={styles.itemText}>
          <Text style={styles.itemName}>{t('landing.scanPreview.plasticBottle')}</Text>
          <View style={styles.tagRow}>
            <View style={styles.tagPill}>
              <Text style={styles.tagText}>{t('landing.scanPreview.pet')}</Text>
            </View>
            <View style={styles.tagPill}>
              <Text style={styles.tagText}>{t('landing.scanPreview.recyclable')}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{t('landing.scanPreview.worthAbout')}</Text>
          <Text style={styles.statValue}>{t('landing.scanPreview.priceRange')}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{t('landing.scanPreview.recyclersNearYou')}</Text>
          <Text style={styles.statValue}>{t('landing.scanPreview.matchedCount')}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.findBtn}
        onPress={onFindRecycler}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <Text style={styles.findBtnText}>{findRecycler}</Text>
        <ChevronRight size={18} color={colors.onAction} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 320,
    padding: 16,
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    transform: [{ rotate: '3deg' }],
    shadowColor: '#1A401A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  browserBar: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  urlPill: {
    flex: 1,
    backgroundColor: colors.canvas,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  urlText: { ...type.caption, color: colors.inkMuted },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  leafIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTitle: { ...type.bodyStrong, color: colors.ink, flex: 1 },
  identifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  identifiedText: { ...type.caption, color: colors.brandDeep },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: colors.brandTint,
    borderRadius: 14,
  },
  scanIconFrame: {
    width: 44,
    height: 44,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { flex: 1, gap: 6 },
  itemName: { ...type.title3, color: colors.ink },
  tagRow: { flexDirection: 'row', gap: 6 },
  tagPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  tagText: { ...type.caption, color: colors.brandDeep },
  statsRow: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    gap: 2,
    padding: 10,
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.input,
  },
  statLabel: { ...type.small, color: colors.inkMuted },
  statValue: { ...type.amount, color: colors.ink },
  findBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.action,
    borderRadius: radius.input,
  },
  findBtnText: {
    ...type.bodyStrong,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
    flex: 1,
  },
});
