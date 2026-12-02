import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Home, RefreshCw, ArrowRight, Check, Lock, ShieldCheck } from 'lucide-react-native';

import { TopGreenWave } from '../components/common/TopGreenWave';
import { AppHeader } from '../components/common/AppHeader';
import { LanguageBottomSheet } from '../components/sheets/LanguageBottomSheet';
import { colors, fonts } from '@/theme';

export default function ChooseAccountScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [langSheetVisible, setLangSheetVisible] = useState(false);

  const handleSelectRole = (role: 'household' | 'recycler') => {
    router.push({
      pathname: '/sign-up',
      params: { role },
    });
  };

  const handleSignIn = () => {
    router.push('/sign-in');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header with White Bar & Small Green Wave Strip */}
      <AppHeader
        showBack={false}
        onOpenLanguage={() => setLangSheetVisible(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Illustration with Wavy Bottom Profile */}
        <View style={styles.illustrationWrapper}>
          <Image
            source={require('../assets/images/onboarding-hero.png')}
            style={styles.illustrationImage}
            resizeMode="cover"
          />
        </View>

        {/* Headings */}
        <View style={styles.headingSection}>
          <Text style={styles.mainTitle}>{t('chooseAccount.title')}</Text>
          <Text style={styles.subTitle}>{t('chooseAccount.subtitle')}</Text>
        </View>

        {/* Divider with Center Badge */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerBadgeText}>{t('chooseAccount.iam')}</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Role Cards List */}
        <View style={styles.cardsContainer}>
          {/* Card 1: Household */}
          <TouchableOpacity
            style={styles.roleCard}
            onPress={() => handleSelectRole('household')}
            activeOpacity={0.8}
          >
            <View style={styles.roleIconCircle}>
              <Home size={24} color={colors.action} />
            </View>
            <View style={styles.roleInfo}>
              <Text style={styles.roleTitle}>{t('chooseAccount.householdTitle')}</Text>
              <Text style={styles.roleDesc}>{t('chooseAccount.householdDesc')}</Text>
            </View>
            <View style={styles.arrowCircle}>
              <ArrowRight size={18} color={colors.inkMuted} />
            </View>
          </TouchableOpacity>

          {/* Card 2: Recycler */}
          <TouchableOpacity
            style={styles.roleCard}
            onPress={() => handleSelectRole('recycler')}
            activeOpacity={0.8}
          >
            <View style={styles.roleIconCircle}>
              <RefreshCw size={22} color={colors.action} />
            </View>
            <View style={styles.roleInfo}>
              <Text style={styles.roleTitle}>{t('chooseAccount.recyclerTitle')}</Text>
              <Text style={styles.roleDesc}>{t('chooseAccount.recyclerDesc')}</Text>
            </View>
            <View style={styles.arrowCircle}>
              <ArrowRight size={18} color={colors.inkMuted} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Sign in Prompt */}
        <View style={styles.signInRow}>
          <Text style={styles.signInPromptText}>
            {t('chooseAccount.alreadyHaveAccount')}{' '}
          </Text>
          <TouchableOpacity onPress={handleSignIn} activeOpacity={0.7}>
            <Text style={styles.signInLinkText}>{t('chooseAccount.signIn')}</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom Trust Indicators */}
        <View style={styles.trustBar}>
          <View style={styles.trustItem}>
            <Check size={14} color={colors.action} strokeWidth={2.5} />
            <Text style={styles.trustText}>{t('chooseAccount.freeToJoin')}</Text>
          </View>
          <View style={styles.trustItem}>
            <Lock size={13} color={colors.action} strokeWidth={2.5} />
            <Text style={styles.trustText}>{t('chooseAccount.moneyProtected')}</Text>
          </View>
          <View style={styles.trustItem}>
            <ShieldCheck size={14} color={colors.action} strokeWidth={2.5} />
            <Text style={styles.trustText}>{t('chooseAccount.verifiedRecyclers')}</Text>
          </View>
        </View>
      </ScrollView>

      {/* S-01b: Language Bottom Sheet Modal */}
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
  scrollContent: {
    paddingBottom: 36,
  },
  illustrationWrapper: {
    width: '100%',
    height: 195,
    overflow: 'hidden',
    backgroundColor: colors.brandTint,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  headingSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 22,
  },
  mainTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontFamily: fonts.manropeBold,
    color: colors.brandDeep,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subTitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerBadgeText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.brandDeep,
  },
  cardsContainer: {
    paddingHorizontal: 20,
    gap: 14,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  roleIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 10,
  },
  roleTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 3,
  },
  roleDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
  },
  arrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 26,
    marginBottom: 30,
  },
  signInPromptText: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  signInLinkText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  trustBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    fontSize: 12,
    color: colors.inkMuted,
    fontFamily: fonts.interSemiBold,
  },
});
