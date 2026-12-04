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
import { Lock, Eye, EyeOff, Check } from 'lucide-react-native';

import { TopGreenWave } from '../components/common/TopGreenWave';
import { AppHeader } from '../components/common/AppHeader';
import { LanguageBottomSheet } from '../components/sheets/LanguageBottomSheet';
import { colors, fonts } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { showToast } from '@/utils/toast';
import { LiveSetPassword } from '@/components/auth/LiveSetPassword';

export default function SetNewPasswordScreen() {
  return SHOW_DEMO_TOOLS ? <SetNewPasswordDemo /> : <LiveSetPassword />;
}

function SetNewPasswordDemo() {
  const router = useRouter();
  const { t } = useTranslation();

  const [password, setPassword] = useState(SHOW_DEMO_TOOLS ? 'Kubwa#2026' : '');
  const [confirmPassword, setConfirmPassword] = useState(SHOW_DEMO_TOOLS ? 'Kubwa#2026' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [langSheetVisible, setLangSheetVisible] = useState(false);

  // Requirement validations
  const hasMinLength = password.length >= 8;
  const hasCapital = /[A-Z]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSave = () => {
    if (!(hasMinLength && hasCapital && hasNumberOrSymbol)) {
      showToast('Your password needs all three things in the list.');
      return;
    }
    if (!passwordsMatch) {
      showToast('The two passwords don’t match yet.');
      return;
    }
    // Navigates to S-12 (Password reset successful)
    router.replace('/password-reset-success');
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
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Lock Icon */}
        <View style={styles.iconCircleWrapper}>
          <View style={styles.iconCircle}>
            <Lock size={28} color={colors.action} />
          </View>
        </View>

        {/* Headings */}
        <View style={styles.headingSection}>
          <Text style={styles.mainTitle}>{t('setNewPassword.title')}</Text>
          <Text style={styles.subTitle}>{t('setNewPassword.subtitle')}</Text>
        </View>

        {/* Card */}
        <View style={styles.formCard}>
          {/* New password input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('setNewPassword.newPassword')}</Text>
            <View style={styles.inputBoxActive}>
              <Lock size={18} color={colors.disabled} />
              <TextInput
                style={styles.textInput}
                placeholder="Enter new password"
                placeholderTextColor={colors.disabled}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                activeOpacity={0.7}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.inkMuted} />
                ) : (
                  <Eye size={18} color={colors.inkMuted} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Strength Meter */}
          <View style={styles.strengthRow}>
            <View style={styles.strengthBars}>
              <View style={[styles.strengthBar, hasMinLength && styles.strengthBarActive]} />
              <View style={[styles.strengthBar, hasCapital && styles.strengthBarActive]} />
              <View style={[styles.strengthBar, hasNumberOrSymbol && styles.strengthBarActive]} />
            </View>
            <Text style={styles.strengthLabel}>
              {(() => {
                const score = [hasMinLength, hasCapital, hasNumberOrSymbol].filter(Boolean).length;
                if (password.length === 0) return '';
                return score === 3 ? t('setNewPassword.strong') : score === 2 ? 'Okay' : 'Weak';
              })()}
            </Text>
          </View>

          {/* Requirements list */}
          <View style={styles.reqList}>
            <View style={styles.reqItem}>
              <Check size={14} color={hasMinLength ? colors.action : colors.disabled} strokeWidth={2.5} />
              <Text style={[styles.reqText, hasMinLength && styles.reqTextActive]}>
                {t('setNewPassword.req1')}
              </Text>
            </View>

            <View style={styles.reqItem}>
              <Check size={14} color={hasCapital ? colors.action : colors.disabled} strokeWidth={2.5} />
              <Text style={[styles.reqText, hasCapital && styles.reqTextActive]}>
                {t('setNewPassword.req2')}
              </Text>
            </View>

            <View style={styles.reqItem}>
              <Check size={14} color={hasNumberOrSymbol ? colors.action : colors.disabled} strokeWidth={2.5} />
              <Text style={[styles.reqText, hasNumberOrSymbol && styles.reqTextActive]}>
                {t('setNewPassword.req3')}
              </Text>
            </View>
          </View>

          {/* Confirm new password input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('setNewPassword.confirmNewPassword')}</Text>
            <View style={styles.inputBox}>
              <Lock size={18} color={colors.disabled} />
              <TextInput
                style={styles.textInput}
                placeholder="Confirm new password"
                placeholderTextColor={colors.disabled}
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              {passwordsMatch && (
                <Check size={18} color={colors.action} strokeWidth={2.5} />
              )}
            </View>
          </View>

          {/* Save new password CTA */}
          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Text style={styles.saveBtnText}>{t('setNewPassword.saveNewPassword')}</Text>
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
  safeArea: { flex: 1, backgroundColor: colors.surface, position: 'relative' },
  scrollContent: { paddingBottom: 40, alignItems: 'center' },
  iconCircleWrapper: { marginTop: 10, marginBottom: 16 },
  iconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingSection: { alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  mainTitle: { fontSize: 22,
    lineHeight: 28, fontFamily: fonts.manropeBold, color: colors.brandDeep, textAlign: 'center', marginBottom: 6 },
  subTitle: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center' },
  formCard: {
    alignSelf: 'stretch',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSunken,
  },
  inputGroup: { marginBottom: 14 },
  inputLabel: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink, marginBottom: 8 },
  inputBoxActive: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.action,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
    backgroundColor: colors.surface,
    gap: 10,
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
  textInput: { flex: 1, fontSize: 16, fontFamily: fonts.interRegular, color: colors.ink, height: '100%' },
  strengthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  strengthBars: { flexDirection: 'row', gap: 6, flex: 1, marginRight: 12 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  strengthBarActive: { backgroundColor: colors.action },
  strengthLabel: { fontSize: 12, fontFamily: fonts.interSemiBold, color: colors.action },
  reqList: { gap: 8, marginBottom: 20 },
  reqItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reqText: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted },
  reqTextActive: { color: colors.action, fontFamily: fonts.interMedium },
  saveBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  saveBtnText: { color: colors.onAction, fontSize: 16, fontFamily: fonts.interSemiBold,},
});
