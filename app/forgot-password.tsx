import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock, Mail, AlertCircle, ArrowLeft } from 'lucide-react-native';

import { TopGreenWave } from '../components/common/TopGreenWave';
import { AppHeader } from '../components/common/AppHeader';
import { LanguageBottomSheet } from '../components/sheets/LanguageBottomSheet';
import { colors, fonts } from '@/theme';

import { showToast } from '@/utils/toast';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { requestPasswordReset } from '@/utils/auth';
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<'phone' | 'email'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [hasError, setHasError] = useState(false);
  const [langSheetVisible, setLangSheetVisible] = useState(false);

  const live = !SHOW_DEMO_TOOLS;
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSendCode = async () => {
    if (live) {
      // No SMS yet: the request goes to EcoSmart, who phone you with a temporary password.
      setSending(true);
      const r = await requestPasswordReset(phoneNumber);
      setSending(false);
      if (!r.ok) return showToast(r.message);
      setSent(true);
      return;
    }
    // For demo purposes: if input contains '0000' or 'notfound', trigger S-09c error state
    if (
      (activeTab === 'phone' && phoneNumber.includes('0000')) ||
      (activeTab === 'email' && emailAddress.includes('notfound'))
    ) {
      setHasError(true);
      return;
    }

    if (activeTab === 'phone' ? phoneNumber.replace(/\D/g, '').length < 10 : !emailAddress.includes('@')) {
      showToast(activeTab === 'phone' ? 'Enter your phone number.' : 'Enter your email address.');
      return;
    }

    setHasError(false);
    // Navigates to S-10 (Reset Code)
    router.push({
      pathname: '/reset-code',
      params: {
        target: activeTab === 'phone' ? `080•••••89` : emailAddress || 'user@example.com',
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        showWave={false}
        showBack={false}
        onOpenLanguage={() => setLangSheetVisible(true)}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Lock Icon Circle */}
        <View style={styles.iconCircleWrapper}>
          <View style={styles.iconCircle}>
            <Lock size={28} color={colors.action} />
          </View>
        </View>

        {/* Headings */}
        <View style={styles.headingSection}>
          <Text style={styles.mainTitle}>{t('forgotPassword.title')}</Text>
          <Text style={styles.subTitle}>
            {live
              ? 'Enter the phone number you signed up with. EcoSmart will call you on it with a new temporary password.'
              : t('forgotPassword.subtitle')}
          </Text>
        </View>

        {live && sent ? (
          <View style={styles.formCard}>
            <Text style={[styles.inputLabel, { fontSize: 17 }]}>Request sent</Text>
            <Text style={[styles.helperText, { fontSize: 14, lineHeight: 20 }]}>
              If this number has an EcoSmart account, we’ll call you on it — usually the same day — with a temporary password. Sign in with it, then you can keep using the app.
            </Text>
            <TouchableOpacity style={styles.sendBtn} onPress={() => router.replace('/sign-in' as any)} activeOpacity={0.85}>
              <Text style={styles.sendBtnText}>Back to sign in</Text>
            </TouchableOpacity>
          </View>
        ) : (
        <>
        {/* Tab Switcher: Phone vs Email (demo only) */}
        {!live && (
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'phone' && styles.tabBtnActive]}
            onPress={() => {
              setActiveTab('phone');
              setHasError(false);
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.tabBtnText,
                activeTab === 'phone' && styles.tabBtnTextActive,
              ]}
            >
              {t('forgotPassword.phoneTab')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'email' && styles.tabBtnActive]}
            onPress={() => {
              setActiveTab('email');
              setHasError(false);
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.tabBtnText,
                activeTab === 'email' && styles.tabBtnTextActive,
              ]}
            >
              {t('forgotPassword.emailTab')}
            </Text>
          </TouchableOpacity>
        </View>
        )}

        {/* Form Card */}
        <View style={styles.formCard}>
          {activeTab === 'phone' ? (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('forgotPassword.phoneLabel')}</Text>
              <View style={[styles.phoneInputBox, hasError && styles.inputBoxError]}>
                <View style={styles.countryPrefixRow}>
                  <Text style={styles.countryCodeText}>NG +234</Text>
                </View>
                <View style={styles.prefixDivider} />
                <TextInput
                  style={[styles.phoneTextInput, hasError && styles.textInputError]}
                  placeholder="803 000 0000"
                  placeholderTextColor={colors.disabled}
                  keyboardType="phone-pad"
                  value={phoneNumber}
                  onChangeText={(val) => {
                    setPhoneNumber(val);
                    if (hasError) setHasError(false);
                  }}
                />
                {hasError && <AlertCircle size={18} color={colors.errorText} />}
              </View>

              {hasError ? (
                <View style={styles.errorRow}>
                  <AlertCircle size={14} color={colors.errorText} />
                  <Text style={styles.errorText}>
                    {t('forgotPassword.notFoundError')}
                  </Text>
                </View>
              ) : (
                <Text style={styles.helperText}>
                  {live ? 'Joined with Google? Go back and tap Google instead — no password needed.' : t('forgotPassword.phoneHelper')}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('forgotPassword.emailLabel')}</Text>
              <View style={[styles.inputBox, hasError && styles.inputBoxError]}>
                <Mail size={18} color={hasError ? colors.errorText : colors.disabled} />
                <TextInput
                  style={[styles.textInput, hasError && styles.textInputError]}
                  placeholder={t('forgotPassword.emailPlaceholder')}
                  placeholderTextColor={colors.disabled}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={emailAddress}
                  onChangeText={(val) => {
                    setEmailAddress(val);
                    if (hasError) setHasError(false);
                  }}
                />
                {hasError && <AlertCircle size={18} color={colors.errorText} />}
              </View>

              {hasError && (
                <View style={styles.errorRow}>
                  <AlertCircle size={14} color={colors.errorText} />
                  <Text style={styles.errorText}>
                    {t('forgotPassword.notFoundError')}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Send Code CTA */}
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={handleSendCode}
            activeOpacity={0.85}
          >
            <Text style={styles.sendBtnText}>
              {live ? (sending ? 'Sending…' : 'Ask EcoSmart to reset it') : t('forgotPassword.sendCode')}
            </Text>
          </TouchableOpacity>
        </View>
        </>
        )}

        {/* Back to sign in link */}
        <View style={styles.signInRow}>
          <Text style={styles.signInPromptText}>
            {t('forgotPassword.rememberPassword')}{' '}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/sign-in')}
            activeOpacity={0.7}
          >
            <Text style={styles.signInLinkText}>{t('forgotPassword.signIn')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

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
    paddingBottom: 40,
    alignItems: 'center',
  },
  iconCircleWrapper: {
    marginTop: 10,
    marginBottom: 16,
  },
  iconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  mainTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.manropeBold,
    color: colors.brandDeep,
    textAlign: 'center',
    marginBottom: 6,
  },
  subTitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  tabContainer: {
    flexDirection: 'row',
    width: '90%',
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  tabBtnActive: {
    backgroundColor: colors.action,
  },
  tabBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  tabBtnTextActive: {
    color: colors.onAction,
  },
  formCard: {
    alignSelf: 'stretch',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSunken,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 8,
  },
  phoneInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.action,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    backgroundColor: colors.surface,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    backgroundColor: colors.surface,
    gap: 10,
  },
  inputBoxError: {
    borderColor: colors.errorText,
    backgroundColor: colors.errorBg,
  },
  countryPrefixRow: {
    marginRight: 10,
  },
  countryCodeText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  prefixDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
    marginRight: 12,
  },
  phoneTextInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    height: '100%',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    height: '100%',
  },
  textInputError: {
    color: colors.errorText,
  },
  helperText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 6,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    color: colors.errorText,
    flex: 1,
    fontFamily: fonts.interMedium,
    lineHeight: 16,
  },
  sendBtn: {
    backgroundColor: colors.surfaceSunken,
    borderWidth: 1,
    borderColor: colors.border,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  sendBtnText: {
    color: colors.ink,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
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
});
