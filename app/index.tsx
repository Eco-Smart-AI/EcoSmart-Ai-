import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { fetchMyProfile, homeFor } from '@/utils/auth';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Leaf, ArrowRight } from 'lucide-react-native';

import { LandingHeader } from '../components/landing/LandingHeader';
import { HeroCarousel } from '../components/landing/HeroCarousel';
import { TrustMetrics } from '../components/landing/TrustMetrics';
import { AudienceCards } from '../components/landing/AudienceCards';
import { HowItWorksSteps } from '../components/landing/HowItWorksSteps';
import { AiFeaturesGrid } from '../components/landing/AiFeaturesGrid';
import { MinaPromoCard } from '../components/landing/MinaPromoCard';
import { TestimonialCard } from '../components/landing/TestimonialCard';
import { LandingFooter } from '../components/landing/LandingFooter';
import { LanguageBottomSheet } from '../components/sheets/LanguageBottomSheet';
import { colors, type, radius } from '@/theme';

export default function LandingScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [langSheetVisible, setLangSheetVisible] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [howItWorksY, setHowItWorksY] = useState(0);

  // Already signed in? Skip the landing page and open your home.
  useEffect(() => {
    if (SHOW_DEMO_TOOLS) return;
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive || !data.session) return;
      const p = await fetchMyProfile();
      if (!alive || !p) return;
      if (!p.phone && p.role !== 'admin') router.replace('/complete-profile' as any);
      else router.replace(homeFor(p.role) as any);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleGetStarted = () => {
    router.push('/choose-account' as any);
  };

  const handleSignIn = () => {
    router.push('/sign-in' as any);
  };

  const handleSelectRole = (role: 'household' | 'recycler') => {
    router.push({
      pathname: '/choose-account' as any,
      params: { role },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Header with Language Selector & Sign In */}
      <LandingHeader
        onOpenLanguage={() => setLangSheetVisible(true)}
        onSignIn={handleSignIn}
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. Hero Section */}
        <View style={styles.heroSection}>
          {/* Live Pilot Location Badge */}
          <View style={styles.badgePill}>
            <Leaf size={14} color={colors.brandDeep} />
            <Text style={styles.badgeText}>{t('landing.badge').replace(/^\S*🌱\s*/u, '')}</Text>
          </View>

          {/* Headline */}
          <Text style={styles.heroTitle}>{t('landing.heroTitle')}</Text>

          {/* Subtitle */}
          <Text style={styles.heroSubtitle}>{t('landing.heroSubtitle')}</Text>

          {/* Primary CTA */}
          <TouchableOpacity
            style={styles.heroCta}
            onPress={handleGetStarted}
            activeOpacity={0.85}
          >
            <Text style={styles.heroCtaText}>{t('common.getStarted')}</Text>
          </TouchableOpacity>

          {/* Secondary Link */}
          <TouchableOpacity
            style={styles.heroSecondaryLink}
            activeOpacity={0.7}
            onPress={() => scrollRef.current?.scrollTo({ y: howItWorksY, animated: true })}
            accessibilityRole="button"
          >
            <Text style={styles.heroSecondaryText}>
              {t('landing.seeHowItWorks').replace(/\s*→\s*$/, '')}
            </Text>
            <ArrowRight size={16} color={colors.action} />
          </TouchableOpacity>

          {/* Interactive AI Scan Result Card Demonstration */}
          <HeroCarousel onFindRecycler={handleGetStarted} />
        </View>

        {/* 3. Trust & Pilot Metrics (Kubwa / ₦0 / 100% ID-checked / Escrow) */}
        <TrustMetrics />

        {/* 4. Audience Pathways (For Households / For Recyclers) */}
        <AudienceCards onSelectRole={handleSelectRole} />

        {/* 5. Step-by-Step Flow (Scan -> Instant Price -> Recycle & Earn) */}
        <View onLayout={(e) => setHowItWorksY(e.nativeEvent.layout.y)}>
          <HowItWorksSteps />
        </View>

        {/* 6. AI Capabilities Grid */}
        <AiFeaturesGrid />

        {/* 7. 24/7 AI Assistant Showcase (Ask Mina) */}
        <MinaPromoCard onPressMina={() => {}} />

        {/* 8. Social Proof / Community Testimonial */}
        <TestimonialCard />

        {/* 9. Bottom Conversion Banner & Legal Footer */}
        <LandingFooter
          onGetStarted={handleGetStarted}
          onSignIn={handleSignIn}
        />
      </ScrollView>

      {/* S-01b: Multilingual Modal Bottom Sheet */}
      <LanguageBottomSheet
        visible={langSheetVisible}
        onClose={() => setLangSheetVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
    position: 'relative',
  },
  topWaveContainer: {
    position: 'absolute',
    top: 58,
    left: 0,
    right: 0,
    height: 240,
    zIndex: 0,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  // Figma: S-01 → "Hero" (padding 20 / 20 / 32, gap 16).
  heroSection: {
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  badgeText: {
    ...type.caption,
    color: colors.brandDeep,
  },
  heroTitle: {
    ...type.amountXl,
    color: colors.ink,
    textAlign: 'center',
  },
  heroSubtitle: {
    ...type.bodyLg,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  heroCta: {
    backgroundColor: colors.action,
    width: '100%',
    height: 52,
    paddingHorizontal: 24,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCtaText: {
    ...type.button,
    color: colors.onAction,
  },
  heroSecondaryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroSecondaryText: {
    ...type.bodyStrong,
    color: colors.action,
  },
});
