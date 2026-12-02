import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Globe, ChevronDown } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import { colors, type, radius } from '@/theme';

interface Props {
  onOpenLanguage: () => void;
  onSignIn: () => void;
}

export const LandingHeader: React.FC<Props> = ({ onOpenLanguage, onSignIn }) => {
  const { i18n, t } = useTranslation();
  const currentLangLabel = (i18n.language || 'en').toUpperCase();

  return (
    <View style={styles.headerWrapper}>
      <View style={styles.navBar}>
        {/* Brand Logo */}
        <View style={styles.logoRow}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Right Controls */}
        <View style={styles.actions}>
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

          <TouchableOpacity
            style={styles.signInBtn}
            onPress={onSignIn}
            activeOpacity={0.7}
          >
            <Text style={styles.signInBtnText}>{t('common.signIn')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Small Green Tint Wave under the white nav */}
      <View style={styles.waveContainer} pointerEvents="none">
        <Svg width="100%" height={26} viewBox="0 0 400 22" preserveAspectRatio="none">
          <Path
            d="M 0,0 L 400,0 L 400,10 C 310,20 210,5 120,16 C 60,22 0,11 0,11 Z"
            fill={colors.brandTint}
          />
        </Svg>
      </View>
    </View>
  );
};

// Figma: S-01 · Landing page → "Header · public" (brand row 60px + BrandWave 26px).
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
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImage: {
    width: 112,
    height: 29,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 36,
    paddingHorizontal: 8,
    borderRadius: radius.full,
  },
  langPillText: {
    ...type.small,
    color: colors.inkMuted,
  },
  signInBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.action,
    backgroundColor: colors.surface,
  },
  signInBtnText: {
    ...type.bodyStrong,
    color: colors.action,
  },
  waveContainer: {
    width: '100%',
    height: 26,
    backgroundColor: 'transparent',
  },
});
