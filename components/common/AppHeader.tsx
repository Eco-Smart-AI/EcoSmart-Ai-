import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Globe, ArrowLeft, Bell, ChevronDown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, fonts } from '@/theme';
import { TopGreenWave } from './TopGreenWave';

export const WAVE_HEIGHT = 10;

interface Props {
  onOpenLanguage?: () => void;
  /** Figma BrandHeader "Sub": a back row under the wave, with this page title. */
  showBack?: boolean;
  title?: string;
  onBack?: () => void;
  /** Brand wave header (entry + main tab pages). Defaults to off on inner pages with a back title. */
  showWave?: boolean;
  rightAction?: 'lang' | 'bell' | 'none';
  onPressBell?: () => void;
}

export const AppHeader: React.FC<Props> = ({
  onOpenLanguage,
  showBack = false,
  title,
  onBack,
  showWave,
  rightAction = 'lang',
  onPressBell,
}) => {
  const router = useRouter();
  const { i18n } = useTranslation();
  const currentLangLabel = (i18n.language || 'en').toUpperCase();

  const goBack =
    onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home' as any)));
  // Inner pages put the back arrow and page title in the header itself (one row),
  // instead of a second white row under the wave.
  const isSubPage = showBack && !!title;
  // Rule: entry and main tab pages get the tinted brand header with the wave;
  // inner task pages (scan, chat, forms, steps) get a plain, slim header.
  const brand = showWave ?? !isSubPage;

  return (
    <View style={styles.headerWrapper}>
      {/* One tinted header block; the wave is its soft bottom edge into the page. */}
      <View style={[styles.navBar, !brand && styles.navBarPlain]}>
        {isSubPage ? (
          <View style={styles.subTitleRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={goBack}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
            >
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.subTitle} numberOfLines={1} accessibilityRole="header">
              {title}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.logoRow}
            onPress={() => router.replace('/')}
            activeOpacity={0.8}
            accessibilityRole="link"
            accessibilityLabel="EcoSmart AI home"
          >
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.brandLogoImage}
              resizeMode="contain"
            />
          </TouchableOpacity>
        )}

        {rightAction === 'bell' ? (
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={onPressBell || (() => router.push('/profile?view=notifications' as any))}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Bell size={22} color={colors.ink} strokeWidth={2} />
          </TouchableOpacity>
        ) : rightAction === 'lang' && onOpenLanguage ? (
          <TouchableOpacity
            style={[styles.langPill, !brand && styles.langPillPlain]}
            onPress={onOpenLanguage}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Select language"
          >
            <Globe size={16} color={colors.ink} />
            <Text style={styles.langPillText}>{currentLangLabel}</Text>
            <ChevronDown size={14} color={colors.ink} />
          </TouchableOpacity>
        ) : null}
      </View>

      {brand && (
        <View style={styles.waveContainer} pointerEvents="none">
          <TopGreenWave height={WAVE_HEIGHT} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    width: '100%',
    // Transparent so the wave blends into whatever the page background is.
    backgroundColor: 'transparent',
    zIndex: 20,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 56,
    paddingLeft: 16,
    paddingRight: 6,
    backgroundColor: colors.brandTint,
  },
  navBarPlain: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  subTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: -10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTitle: {
    flex: 1,
    fontFamily: fonts.manropeBold,
    fontSize: 17,
    lineHeight: 24,
    color: colors.ink,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
  },
  brandLogoImage: {
    width: 112,
    height: 29,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 10,
    marginRight: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  langPillPlain: {
    backgroundColor: colors.surfaceSunken,
  },
  langPillText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveContainer: {
    width: '100%',
    height: WAVE_HEIGHT,
    backgroundColor: 'transparent',
  },
});

export default AppHeader;
