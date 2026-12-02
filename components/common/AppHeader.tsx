import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Globe, ArrowLeft, Bell, ChevronDown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, fonts } from '@/theme';
import { TopGreenWave } from './TopGreenWave';

interface Props {
  onOpenLanguage?: () => void;
  /** Figma BrandHeader "Sub": a back row under the wave, with this page title. */
  showBack?: boolean;
  title?: string;
  onBack?: () => void;
  showWave?: boolean;
  rightAction?: 'lang' | 'bell' | 'none';
  onPressBell?: () => void;
}

export const AppHeader: React.FC<Props> = ({
  onOpenLanguage,
  showBack = false,
  title,
  onBack,
  showWave = true,
  rightAction = 'lang',
  onPressBell,
}) => {
  const router = useRouter();
  const { i18n } = useTranslation();
  const currentLangLabel = (i18n.language || 'en').toUpperCase();

  return (
    <View style={styles.headerWrapper}>
      {/* 1. White Navigation Bar */}
      <View style={styles.navBar}>
        <View style={styles.leftRow}>
          <TouchableOpacity
            style={styles.logoRow}
            onPress={() => router.replace('/')}
            activeOpacity={0.8}
          >
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.brandLogoImage}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>

        {rightAction === 'bell' ? (
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={onPressBell || (() => alert('No new notifications'))}
            activeOpacity={0.7}
            accessibilityLabel="Notifications"
          >
            <Bell size={21} color={colors.ink} strokeWidth={2} />
          </TouchableOpacity>
        ) : rightAction === 'lang' && onOpenLanguage ? (
          <TouchableOpacity
            style={styles.langPill}
            onPress={onOpenLanguage}
            activeOpacity={0.7}
            accessibilityLabel="Select language"
          >
            <Globe size={16} color={colors.inkMuted} />
            <Text style={styles.langPillText}>{currentLangLabel}</Text>
            <ChevronDown size={14} color={colors.inkMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 2. Small Green Tint Wave Strip directly under the white nav */}
      {showWave && (
        <View style={styles.waveContainer} pointerEvents="none">
          <TopGreenWave />
        </View>
      )}

      {/* Figma BrandHeader "Sub": back row under the wave (only when a title is given;
          screens that draw their own back row keep theirs). */}
      {showBack && !!title && (
        <View style={styles.backRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home' as any)))}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.backTitle} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    width: '100%',
    backgroundColor: colors.surface,
    zIndex: 20,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 60,
    paddingLeft: 16,
    paddingRight: 4,
    backgroundColor: colors.surface,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 48,
    paddingLeft: 4,
    paddingRight: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backTitle: {
    flex: 1,
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    paddingHorizontal: 8,
    marginRight: 12,
    borderRadius: 999,
  },
  langPillText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  bellBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveContainer: {
    width: '100%',
    height: 26,
    backgroundColor: 'transparent',
  },
});
