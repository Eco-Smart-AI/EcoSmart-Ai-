import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, AlertCircle, MessageSquare } from 'lucide-react-native';

import { TopGreenWave } from '../components/common/TopGreenWave';
import { AppHeader } from '../components/common/AppHeader';
import { LanguageBottomSheet } from '../components/sheets/LanguageBottomSheet';
import { colors, fonts } from '@/theme';

import { showToast } from '@/utils/toast';
import { verifyEmailOtp, resendEmailOtp } from '@/utils/auth';
export default function VerifyPhoneScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { t } = useTranslation();

  const isEmailMode = params.mode === 'email' || Boolean(params.email);
  const rawEmail = ((params.email as string) || '').trim().toLowerCase();
  const rawPhone = (params.phone as string) || '0803 000 0089';

  const maskEmail = (addr: string) => {
    const [local, domain] = addr.split('@');
    if (!domain) return addr;
    const prefix = local.slice(0, Math.min(3, local.length));
    return `${prefix}•••••@${domain}`;
  };

  // Mask phone or email for privacy
  const maskedTarget = isEmailMode && rawEmail
    ? maskEmail(rawEmail)
    : rawPhone.length > 5
    ? `${rawPhone.slice(0, 3)}•••••${rawPhone.slice(-2)}`
    : '080•••••89';

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [hasError, setHasError] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resendTimer, setResendTimer] = useState(57);
  const [canResend, setCanResend] = useState(false);
  const [langSheetVisible, setLangSheetVisible] = useState(false);

  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  // Countdown timer for resend
  useEffect(() => {
    let interval: any;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleOtpChange = (value: string, index: number) => {
    if (hasError) setHasError(false);

    // Support pasting full 6 digit code
    if (value.length > 1) {
      const digits = value.replace(/[^0-9]/g, '').slice(0, 6).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        if (i < 6) newOtp[i] = d;
      });
      setOtp(newOtp);
      const nextIndex = Math.min(digits.length, 5);
      inputRefs.current[nextIndex]?.focus();

      if (digits.length === 6) {
        validateOtp(newOtp.join(''));
      }
      return;
    }

    const digit = value.replace(/[^0-9]/g, '');
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    // Auto-advance
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-validate when 6th digit entered
    if (index === 5 && digit) {
      const fullCode = newOtp.join('');
      validateOtp(fullCode);
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const validateOtp = async (code: string) => {
    if (verifying) return;
    if (isEmailMode && rawEmail) {
      setVerifying(true);
      setHasError(false);
      setErrorText('');
      const res = await verifyEmailOtp(rawEmail, code);
      setVerifying(false);
      if (!res.ok) {
        setHasError(true);
        setErrorText(res.message);
        return;
      }
      router.replace({
        pathname: '/account-verified',
        params: { phone: rawPhone, email: rawEmail, role: params.role || 'household' },
      });
      return;
    }

    // Demo mode fallback: '000000' triggers the wrong code error state (S-06b)
    if (code === '000000') {
      setHasError(true);
    } else {
      setHasError(false);
      router.push({
        pathname: '/account-verified',
        params: { phone: rawPhone, role: params.role || 'household' },
      });
    }
  };

  const handleManualVerify = () => {
    const fullCode = otp.join('');
    if (fullCode.length === 6) {
      validateOtp(fullCode);
    }
  };

  const handleResend = async () => {
    if (isEmailMode && rawEmail) {
      const res = await resendEmailOtp(rawEmail);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      showToast('A new 6-digit code was sent to your email.');
    }
    setResendTimer(59);
    setCanResend(false);
    setHasError(false);
    setErrorText('');
    setOtp(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();
  };

  const formattedTimer = `0:${resendTimer < 10 ? `0${resendTimer}` : resendTimer}`;
  const isFilled = otp.every((d) => d.length > 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <AppHeader
        showWave={false}
        showBack={false}
        onOpenLanguage={() => setLangSheetVisible(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Banner: Sent (S-06) vs Wrong Code Error (S-06b) */}
        <View style={styles.bannerContainer}>
          {hasError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={18} color={colors.errorText} />
              <Text style={styles.errorBannerText}>
                {errorText || t('verifyPhone.wrongCode')}
              </Text>
            </View>
          ) : (
            <View style={styles.successBanner}>
              <Check size={16} color={colors.action} strokeWidth={2.5} />
              <Text style={styles.successBannerText}>
                {isEmailMode
                  ? `6-digit code sent to ${maskedTarget}`
                  : t('verifyPhone.codeSent', { phone: maskedTarget })}
              </Text>
            </View>
          )}
        </View>

        {/* Message Bubble Icon Badge */}
        <View style={styles.iconCircleWrapper}>
          <View style={styles.iconCircle}>
            <MessageSquare size={28} color={colors.action} />
          </View>
        </View>

        {/* Headings */}
        <View style={styles.headingSection}>
          <Text style={styles.title}>
            {isEmailMode ? 'Verify your email' : t('verifyPhone.title')}
          </Text>
          <Text style={styles.subtitle}>
            {isEmailMode ? 'Enter the 6-digit code sent to ' : `${t('verifyPhone.subtitle')} `}
            <Text style={styles.boldPhone}>{maskedTarget}</Text>.
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.7}
            style={styles.changeNumberBtn}
          >
            <Text style={styles.changeNumberText}>
              {t('verifyPhone.changeNumber')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 6-Digit OTP Box Row */}
        <View style={styles.otpRow}>
          {otp.map((digit, index) => {
            const isCurrent = otp.findIndex((d) => d === '') === index;
            return (
              <View
                key={index}
                style={[
                  styles.otpBox,
                  digit ? styles.otpBoxFilled : null,
                  isCurrent && !hasError ? styles.otpBoxActive : null,
                  hasError ? styles.otpBoxError : null,
                ]}
              >
                <TextInput
                  ref={(ref) => {
                    inputRefs.current[index] = ref;
                  }}
                  style={[
                    styles.otpInput,
                    hasError && styles.otpInputError,
                  ]}
                  value={digit}
                  onChangeText={(val) => handleOtpChange(val, index)}
                  onKeyPress={(e) => handleKeyPress(e, index)}
                  keyboardType="number-pad"
                  maxLength={6}
                  selectTextOnFocus
                  autoFocus={index === 0}
                />
              </View>
            );
          })}
        </View>

        {/* Auto check helper */}
        <Text style={styles.autoCheckText}>
          {t('verifyPhone.autoCheckHelper')}
        </Text>

        {/* Verify Code Button */}
        <TouchableOpacity
          style={[styles.verifyBtn, isFilled && styles.verifyBtnActive]}
          onPress={handleManualVerify}
          activeOpacity={0.85}
          disabled={!isFilled}
        >
          <Text style={[styles.verifyBtnText, isFilled && styles.verifyBtnTextActive]}>
            {t('verifyPhone.verifyCode')}
          </Text>
        </TouchableOpacity>

        {/* Resend Timer & Call Me Links */}
        <View style={styles.bottomActions}>
          {canResend ? (
            <View style={styles.resendRow}>
              <Text style={styles.didntGetText}>
                {t('verifyPhone.didntGetIt')}{' '}
              </Text>
              <TouchableOpacity onPress={handleResend} activeOpacity={0.7}>
                <Text style={styles.resendLinkText}>
                  {t('verifyPhone.resendCode')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.timerText}>
              {t('verifyPhone.didntGetIt')}{' '}
              {t('verifyPhone.resendIn', { timer: formattedTimer })}
            </Text>
          )}

          <TouchableOpacity
            style={styles.callLinkBtn}
            onPress={() => showToast('We’ll call you with the code in a moment.')}
            activeOpacity={0.7}
          >
            <Text style={styles.callLinkText}>
              {t('verifyPhone.callInstead')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* S-01b: Language Bottom Sheet */}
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
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  bannerContainer: {
    width: '100%',
    marginTop: 10,
    marginBottom: 24,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brandTint,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    gap: 8,
  },
  successBannerText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    gap: 8,
  },
  errorBannerText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
    flex: 1,
    lineHeight: 18,
  },
  iconCircleWrapper: {
    marginBottom: 16,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingSection: {
    alignItems: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  boldPhone: {
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  changeNumberBtn: {
    marginTop: 6,
    paddingVertical: 4,
  },
  changeNumberText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    marginBottom: 16,
  },
  otpBox: {
    width: 46,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  otpBoxFilled: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  otpBoxActive: {
    borderColor: colors.action,
    backgroundColor: colors.surfaceSunken,
  },
  otpBoxError: {
    borderColor: colors.errorText,
    backgroundColor: colors.errorBg,
  },
  otpInput: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    width: '100%',
    height: '100%',
  },
  otpInputError: {
    color: colors.errorText,
  },
  autoCheckText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  verifyBtn: {
    width: '100%',
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceSunken,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  verifyBtnActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  verifyBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.disabled,
  },
  verifyBtnTextActive: {
    color: colors.onAction,
  },
  bottomActions: {
    alignItems: 'center',
    gap: 14,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  didntGetText: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  resendLinkText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  timerText: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  callLinkBtn: {
    paddingVertical: 6,
  },
  callLinkText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
});
