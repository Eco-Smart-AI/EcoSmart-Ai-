import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Recycle, Sparkles, Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScanPreviewCard } from './ScanPreviewCard';
import { colors, fonts, type } from '@/theme';

interface Props {
  onFindRecycler?: () => void;
}

const AUTO_ADVANCE_MS = 4000; // Figma: "Hero carousel · 3 slides, auto-advance 4 s"

/**
 * Figma: Design system → 06 · Landing → "Landing / Hero carousel" (440 × 416).
 * Slide 3 in Figma is an empty placeholder, so only slides 1–2 are built for now.
 */
export const HeroCarousel: React.FC<Props> = ({ onFindRecycler }) => {
  const { t } = useTranslation();
  const slides = [
    <ScanPreviewCard key="scan" onFindRecycler={onFindRecycler} />,
    <MaterialsSlide key="materials" />,
  ];
  const [index, setIndex] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const restart = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => setIndex((i) => (i + 1) % slides.length), AUTO_ADVANCE_MS);
  }, [slides.length]);

  useEffect(() => {
    restart();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [restart]);

  return (
    <View style={styles.container}>
      <View style={styles.visual}>{slides[index]}</View>
      <View style={styles.dots}>
        {slides.map((_, i) => (
          <Pressable
            key={i}
            onPress={() => {
              setIndex(i);
              restart();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('landing.heroSlides.slideLabel', { n: i + 1, total: slides.length })}
            hitSlop={8}
            style={[styles.dot, i === index && styles.dotActive]}
          />
        ))}
      </View>
    </View>
  );
};

/** Slide 2: material + earnings illustration (280 × 260, absolute layout as in Figma). */
const MaterialsSlide: React.FC = () => {
  const { t } = useTranslation();
  return (
    <View style={s2.root}>
      <View style={s2.halo} />
      <View style={s2.core}>
        <Recycle size={48} color={colors.onAction} />
      </View>
      <View style={s2.smallBubble}>
        <Sparkles size={22} color={colors.onAction} />
      </View>
      <View style={s2.nairaBubble}>
        <Text style={s2.nairaBig}>₦</Text>
      </View>

      <View style={[s2.chip, s2.chipTop]}>
        <View style={[s2.chipIcon, { backgroundColor: colors.brandTint }]}>
          <Check size={11} color={colors.action} strokeWidth={3} />
        </View>
        <View>
          <Text style={s2.chipTitle}>{t('landing.heroSlides.aluminium')}</Text>
          <Text style={s2.chipSub}>{t('landing.heroSlides.recyclable')}</Text>
        </View>
      </View>

      <View style={[s2.chip, s2.chipBottom]}>
        <View style={[s2.chipIcon, { backgroundColor: colors.pendingBg }]}>
          <Text style={s2.nairaSmall}>₦</Text>
        </View>
        <View>
          <Text style={s2.chipSub}>{t('landing.heroSlides.yourEarnings')}</Text>
          <Text style={s2.earnings}>{t('landing.heroSlides.earningsAmount')}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%', alignItems: 'center', gap: 16, marginTop: 8 },
  visual: { height: 380, width: '100%', alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D1D5DB' },
  dotActive: { width: 24, backgroundColor: colors.action },
});

const chipShadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.1,
  shadowRadius: 8,
  elevation: 3,
};

const s2 = StyleSheet.create({
  root: { width: 280, height: 260 },
  halo: {
    position: 'absolute', left: 50, top: 40, width: 180, height: 180, borderRadius: 90,
    backgroundColor: colors.brandTint,
  },
  core: {
    position: 'absolute', left: 85, top: 75, width: 110, height: 110, borderRadius: 55,
    backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.brand, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35,
    shadowRadius: 12, elevation: 6,
  },
  smallBubble: {
    position: 'absolute', left: 200, top: 16, width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.brand, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.28,
    shadowRadius: 7, elevation: 4,
  },
  nairaBubble: {
    position: 'absolute', left: 20, top: 190, width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.brandDeep, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.brandDeep, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.28,
    shadowRadius: 7, elevation: 4,
  },
  nairaBig: { ...type.title2, color: colors.onDeep },
  chip: {
    position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14,
    backgroundColor: colors.surface, ...chipShadow,
  },
  chipTop: { left: 8, top: 24, minWidth: 120 },
  chipBottom: { left: 150, top: 188, minWidth: 110 },
  chipIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  chipTitle: { fontFamily: fonts.interSemiBold, fontSize: 13, lineHeight: 18, color: colors.ink },
  chipSub: { fontFamily: fonts.interRegular, fontSize: 11, lineHeight: 15.5, color: colors.inkMuted },
  nairaSmall: { fontFamily: fonts.manropeBold, fontSize: 11, lineHeight: 15.5, color: '#F59E0B' },
  earnings: { fontFamily: fonts.manropeBold, fontSize: 14, lineHeight: 19.5, color: colors.brand },
});
