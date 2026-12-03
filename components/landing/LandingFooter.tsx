import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

import { showToast } from '@/utils/toast';
import { useRouter } from 'expo-router';
interface Props {
  onGetStarted: () => void;
  onSignIn: () => void;
}

export const LandingFooter: React.FC<Props> = ({ onGetStarted, onSignIn }) => {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      {/* Conversion Banner */}
      <View style={styles.ctaBanner}>
        <Text style={styles.ctaTitle}>{t('landing.ctaBanner.title')}</Text>
        <Text style={styles.ctaSubtitle}>{t('landing.ctaBanner.subtitle')}</Text>

        <TouchableOpacity
          style={styles.ctaPrimaryBtn}
          onPress={onGetStarted}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaPrimaryText}>{t('common.getStarted')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.ctaSecondaryBtn}
          onPress={onSignIn}
          activeOpacity={0.8}
        >
          <Text style={styles.ctaSecondaryText}>{t('common.signIn')}</Text>
        </TouchableOpacity>
      </View>

      {/* Footer Navigation & Legal */}
      <View style={styles.footerNav}>
        <View style={styles.linksRow}>
          <TouchableOpacity onPress={() => showToast('Terms of service page is coming soon.')} activeOpacity={0.7}>
            <Text style={styles.linkText}>{t('landing.footer.terms')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => showToast('Privacy policy page is coming soon.')} activeOpacity={0.7}>
            <Text style={styles.linkText}>{t('landing.footer.privacy')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/mina' as any)} activeOpacity={0.7}>
            <Text style={styles.linkText}>{t('landing.footer.help')}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => showToast('Contact page is coming soon. Ask Mina in the app for help meanwhile.')} activeOpacity={0.7}>
            <Text style={styles.linkText}>{t('landing.footer.contact')}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.copyrightText}>{t('landing.footer.copyright')}</Text>
      </View>
    </View>
  );
};

// Figma: S-01 → "Final CTA" (brand-deep card, radius 24) + "Footer".
const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
  },
  ctaBanner: {
    backgroundColor: colors.brandDeep,
    marginHorizontal: 20,
    marginBottom: 32,
    borderRadius: radius.sheet,
    padding: 24,
    gap: 12,
    alignItems: 'center',
  },
  ctaTitle: {
    ...type.title2,
    color: colors.onDeep,
    textAlign: 'center',
  },
  ctaSubtitle: {
    ...type.body,
    color: colors.onDeep,
    opacity: 0.85,
    textAlign: 'center',
  },
  ctaPrimaryBtn: {
    backgroundColor: colors.surface,
    width: '100%',
    height: 52,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPrimaryText: {
    ...type.button,
    color: colors.action,
  },
  ctaSecondaryBtn: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.6)',
    width: '100%',
    height: 52,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaSecondaryText: {
    ...type.button,
    color: colors.onDeep,
  },
  footerNav: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  linksRow: {
    flexDirection: 'row',
    gap: 20,
  },
  linkText: {
    ...type.bodyStrong,
    color: colors.brandDeep,
  },
  copyrightText: {
    ...type.small,
    color: colors.inkMuted,
    textAlign: 'center',
  },
});
