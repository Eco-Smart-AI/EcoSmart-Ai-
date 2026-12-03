import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Clock,
  Wallet,
  AlertTriangle,
  HelpCircle,
  Camera,
  Check,
  ShieldCheck,
  Phone,
  MessageSquare,
  TrendingDown,
  Info,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { showToast } from '@/utils/toast';
type WhatIfScenario =
  | 'no_show_timer'
  | 'refunded_wallet'
  | 'top_up_difference'
  | 'propose_rate'
  | 'report_problem'
  | 'cancel_modal'
  | 'timeout_question';

export default function RecyclerPickupWhatIfsScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<WhatIfScenario>('no_show_timer');

  // Rate proposal state
  const [rateReason, setRateReason] = useState<'wet' | 'mixed' | 'quality'>('wet');
  const [newRate, setNewRate] = useState('100');
  const [rateMessage, setRateMessage] = useState('Some bottles had water inside');

  // Report problem state
  const [problemReason, setProblemReason] = useState<string>('photo_mismatch');

  const scenarios: { id: WhatIfScenario; label: string }[] = [
    { id: 'no_show_timer', label: '1. Waiting Timer' },
    { id: 'refunded_wallet', label: '2. Refunded No-show' },
    { id: 'top_up_difference', label: '3. Top Up Heavier' },
    { id: 'propose_rate', label: '4. Propose Rate' },
    { id: 'report_problem', label: '5. Report Problem' },
    { id: 'cancel_modal', label: '6. Cancel Modal' },
    { id: 'timeout_question', label: '7. Pickup Timeout' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        showWave={false}
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Sub-Header below green wave */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push('/recycler/pickup' as any)}
          style={styles.headerBackBtn}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>
            {scenario === 'report_problem'
              ? 'Report a problem'
              : scenario === 'propose_rate'
              ? 'Propose a new rate'
              : 'Pickup · Musa A.'}
          </Text>
        </View>
        <Text style={styles.headerSub}>REQ-001</Text>
      </View>

      {/* Interactive Scenario Switcher Pills */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoPillsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.demoPillsScroll}>
            {scenarios.map((sc) => (
              <TouchableOpacity
                key={sc.id}
                style={[styles.demoPill, scenario === sc.id && styles.demoPillActive]}
                onPress={() => setScenario(sc.id)}
              >
                <Text style={[styles.demoPillText, scenario === sc.id && styles.demoPillTextActive]}>
                  {sc.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ================= SCENARIO 1: WAITING FOR MUSA (NO-SHOW COUNTDOWN) ================= */}
        {scenario === 'no_show_timer' && (
          <View style={styles.contentWrap}>
            <View style={styles.clockCircleWrap}>
              <Clock size={36} color={colors.pendingText} />
            </View>
            <Text style={styles.mainTitle}>Waiting for Musa</Text>
            <Text style={styles.mainSub}>
              Stay nearby. If Musa doesn't come, you can cancel and get your money back.
            </Text>

            <View style={styles.timerBox}>
              <Text style={styles.timerDigits}>09:12</Text>
              <Text style={styles.timerSubText}>left to wait</Text>
            </View>

            <View style={styles.checklistCard}>
              <Text style={styles.checklistTitle}>Before you can cancel</Text>
              
              <View style={styles.checkItem}>
                <Check size={16} color={colors.action} />
                <Text style={styles.checkItemText}>You're at the pickup area</Text>
              </View>

              <View style={styles.checkItem}>
                <Check size={16} color={colors.action} />
                <Text style={styles.checkItemText}>You called or messaged Musa</Text>
              </View>

              <View style={styles.checkItem}>
                <Clock size={16} color={colors.disabled} />
                <Text style={[styles.checkItemText, { color: colors.disabled }]}>15 minutes have passed</Text>
              </View>
            </View>

            <View style={styles.contactRow}>
              <TouchableOpacity
                style={styles.contactBtn}
                onPress={() => router.push('/recycler/call' as any)}
              >
                <Phone size={18} color={colors.action} />
                <Text style={styles.contactBtnText}>Call Musa</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.contactBtn}
                onPress={() => router.push('/recycler/chat' as any)}
              >
                <MessageSquare size={18} color={colors.action} />
                <Text style={styles.contactBtnText}>Message</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.dangerActionBtn}
              onPress={() => setScenario('refunded_wallet')}
            >
              <Text style={styles.dangerActionText}>Cancel · household not here</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= SCENARIO 2: REFUNDED NO-SHOW ================= */}
        {scenario === 'refunded_wallet' && (
          <View style={styles.contentWrap}>
            <View style={styles.walletSuccessWrap}>
              <Wallet size={36} color={colors.action} />
            </View>
            <Text style={styles.mainTitle}>₦450 is back in your wallet</Text>
            <Text style={styles.mainSub}>
              Musa didn't come, so this pickup was cancelled. It won't affect your rating.
            </Text>

            <View style={styles.infoSummaryCard}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Reason</Text>
                <Text style={styles.infoValue}>Household not here</Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>You waited</Text>
                <Text style={styles.infoValue}>15 min</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 20 }]}
              onPress={() => router.push('/recycler/requests' as any)}
            >
              <Text style={styles.primaryBtnText}>Back to requests</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= SCENARIO 3: TOP UP DIFFERENCE (HEAVIER) ================= */}
        {scenario === 'top_up_difference' && (
          <View style={styles.contentWrap}>
            <View style={styles.sheetBox}>
              <Text style={styles.sheetTitle}>Add ₦150 to continue</Text>
              <Text style={styles.sheetSub}>
                The waste weighs more than expected. Add the difference before Musa sees the amount.
              </Text>

              <View style={styles.amountNeededBox}>
                <Text style={styles.neededLabel}>Still needed</Text>
                <Text style={styles.neededAmount}>₦150</Text>
              </View>

              <View style={styles.breakdownRow}>
                <View>
                  <Text style={styles.breakdownLabel}>New total (5.0 kg)</Text>
                  <Text style={styles.breakdownVal}>₦600</Text>
                </View>
                <View>
                  <Text style={styles.breakdownLabel}>Already set aside</Text>
                  <Text style={styles.breakdownVal}>₦450</Text>
                </View>
              </View>

              <View style={styles.payMethodWrap}>
                <Wallet size={18} color={colors.action} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.payMethodTitle}>Bank transfer</Text>
                  <Text style={styles.payMethodSub}>Or change method</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 18 }]}
                onPress={() => router.push('/recycler/pickup' as any)}
              >
                <Text style={styles.primaryBtnText}>Add ₦150</Text>
              </TouchableOpacity>

              <Text style={styles.subtextNotice}>
                Musa keeps his waste until the full amount is covered.
              </Text>
            </View>
          </View>
        )}

        {/* ================= SCENARIO 4: PROPOSE A NEW RATE ================= */}
        {scenario === 'propose_rate' && (
          <View style={styles.contentWrap}>
            <Text style={styles.mainTitle}>Propose a new rate</Text>
            <Text style={styles.mainSub}>Musa must agree before the price changes.</Text>

            <Text style={styles.fieldHeading}>Why?</Text>
            <View style={styles.tagsRow}>
              {[
                { id: 'wet', label: 'Wet or dirty' },
                { id: 'mixed', label: 'Mixed materials' },
                { id: 'quality', label: 'Lower quality' },
              ].map((tag) => (
                <TouchableOpacity
                  key={tag.id}
                  style={[styles.rateTag, rateReason === tag.id && styles.rateTagActive]}
                  onPress={() => setRateReason(tag.id as any)}
                >
                  <Text style={[styles.rateTagText, rateReason === tag.id && styles.rateTagTextActive]}>
                    {rateReason === tag.id ? '✓ ' : ''}{tag.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldHeading}>New rate</Text>
            <View style={styles.rateInputRow}>
              <Text style={styles.rateCurrency}>₦</Text>
              <TextInput
                style={styles.rateTextInput}
                keyboardType="numeric"
                value={newRate}
                onChangeText={setNewRate}
              />
              <Text style={styles.rateUnit}>per kg</Text>
            </View>
            <Text style={styles.rateSubInfo}>Agreed rate was ₦120 per kg</Text>

            <View style={styles.musaCalculationCard}>
              <Text style={styles.calcTitle}>Musa will see</Text>
              <View style={styles.priceWithDiscountRow}>
                <Text style={styles.newPrice}>₦320</Text>
                <Text style={styles.oldStrikethrough}>₦384</Text>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountBadgeText}>₦64 less</Text>
                </View>
              </View>
              <Text style={styles.rateCalcFormula}>3.2 kg × ₦100 per kg</Text>
              <View style={styles.infoRowDivider} />
              <Text style={styles.rateCancelNote}>
                If Musa says no, there's no deal and your ₦450 comes back.
              </Text>
            </View>

            <Text style={styles.fieldHeading}>Message to Musa (optional)</Text>
            <TextInput
              style={styles.messageInputBox}
              value={rateMessage}
              onChangeText={setRateMessage}
              placeholder="e.g. Some bottles had water inside"
              multiline
            />

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 16 }]}
              onPress={() => router.push('/recycler/pickup' as any)}
            >
              <Text style={styles.primaryBtnText}>Send to Musa</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelTextBtn}
              onPress={() => router.push('/recycler/pickup' as any)}
            >
              <Text style={styles.cancelTextBtnText}>Keep ₦120/kg</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= SCENARIO 5: REPORT A PROBLEM (DISPUTE) ================= */}
        {scenario === 'report_problem' && (
          <View style={styles.contentWrap}>
            <Text style={styles.mainTitle}>What's wrong?</Text>
            <Text style={styles.mainSub}>The money stays set aside until EcoSmart support checks.</Text>

            <View style={styles.problemOptionsList}>
              {[
                { id: 'photo_mismatch', label: 'Not the waste in the photo' },
                { id: 'unfair_amount', label: "Musa won't accept a fair amount" },
                { id: 'no_code', label: "Musa won't give the code" },
                { id: 'other', label: 'Something else' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  style={[styles.problemOption, problemReason === opt.id && styles.problemOptionActive]}
                  onPress={() => setProblemReason(opt.id)}
                >
                  <Text style={styles.problemOptionText}>{opt.label}</Text>
                  <View style={[styles.radioCircle, problemReason === opt.id && styles.radioCircleSelected]}>
                    {problemReason === opt.id && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={() => showToast('Photo upload is coming soon.')} style={styles.photoUploadBtn}>
              <Camera size={20} color={colors.action} />
              <Text style={styles.photoUploadText}>Add a photo (optional)</Text>
            </TouchableOpacity>

            <View style={styles.reassuranceBox}>
              <ShieldCheck size={20} color={colors.action} />
              <Text style={styles.reassuranceText}>
                Stay calm. Support will look at the photos, chat and amounts and decide fairly.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 24 }]}
              onPress={() => router.push('/recycler/requests' as any)}
            >
              <Text style={styles.primaryBtnText}>Send to support</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= SCENARIO 6: CANCEL THIS PICKUP? MODAL ================= */}
        {scenario === 'cancel_modal' && (
          <View style={styles.contentWrap}>
            <View style={styles.modalCard}>
              <Text style={styles.modalHeading}>Cancel this pickup?</Text>

              <View style={styles.consequenceBox}>
                <View style={styles.consequenceRow}>
                  <Wallet size={20} color={colors.action} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.consequenceTitle}>₦450 comes back to your wallet</Text>
                    <Text style={styles.consequenceSub}>Straight away</Text>
                  </View>
                </View>

                <View style={[styles.consequenceRow, { marginTop: 14 }]}>
                  <TrendingDown size={20} color={colors.pendingText} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.consequenceTitle}>Your reliability score goes down</Text>
                    <Text style={styles.consequenceSub}>Musa is already waiting for you</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => router.push('/recycler/pickup' as any)}
              >
                <Text style={styles.primaryBtnText}>Keep pickup</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelPickupDangerBtn}
                onPress={() => router.push('/recycler/requests' as any)}
              >
                <Text style={styles.cancelPickupDangerText}>Cancel pickup</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ================= SCENARIO 7: TIMEOUT QUESTION ================= */}
        {scenario === 'timeout_question' && (
          <View style={styles.contentWrap}>
            <View style={styles.helpCircleWrap}>
              <HelpCircle size={40} color={colors.action} />
            </View>
            <Text style={styles.mainTitle}>Did the pickup with Musa happen?</Text>
            <Text style={styles.mainSub}>
              The pickup time ended 2 hours ago and nothing was confirmed.
            </Text>

            <View style={styles.timeoutInfoBox}>
              <View style={styles.timeoutRow}>
                <Text style={styles.timeoutLabel}>Pickup time</Text>
                <Text style={styles.timeoutVal}>Today, 10:00–11:00</Text>
              </View>
              <View style={styles.infoDivider} />
              <View style={styles.timeoutRow}>
                <Text style={styles.timeoutLabel}>Set aside</Text>
                <Text style={styles.timeoutVal}>₦450</Text>
              </View>
            </View>

            <View style={styles.timeoutTipRow}>
              <Info size={14} color={colors.inkMuted} />
              <Text style={styles.timeoutTipText}>
                If no one answers in 24 hours, the pickup closes and your ₦450 comes back.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 24 }]}
              onPress={() => router.push('/recycler/pickup' as any)}
            >
              <Text style={styles.primaryBtnText}>Yes, I collected the waste</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineActionBtn}
              onPress={() => setScenario('refunded_wallet')}
            >
              <Text style={styles.outlineActionText}>No, it didn't happen</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Recycler 5-tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Requests" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBackBtn: {
    padding: 6,
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  demoPillsContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.canvas,
    paddingVertical: 8,
  },
  demoPillsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  demoPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.canvas,
  },
  demoPillActive: {
    backgroundColor: colors.action,
  },
  demoPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  contentWrap: {
    gap: 14,
  },
  clockCircleWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 10,
  },
  walletSuccessWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 10,
  },
  helpCircleWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 10,
  },
  mainTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 12,
  },
  mainSub: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  timerBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
    marginTop: 8,
  },
  timerDigits: {
    fontSize: 36,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
  },
  timerSubText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
  },
  checklistCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    ...shadows.card,
  },
  checklistTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 10,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  checkItemText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
  },
  contactRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: 12,
  },
  contactBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  dangerActionBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  dangerActionText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  infoSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    ...shadows.card,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  infoValue: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  infoDivider: {
    height: 1,
    backgroundColor: colors.canvas,
    marginVertical: 8,
  },
  primaryBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  sheetBox: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  sheetSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
  },
  amountNeededBox: {
    backgroundColor: colors.pendingBg,
    padding: 14,
    borderRadius: 12,
    marginTop: 14,
    alignItems: 'center',
  },
  neededLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
  },
  neededAmount: {
    fontSize: 26,
    fontFamily: fonts.manropeBold,
    color: colors.pendingText,
    marginTop: 2,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingHorizontal: 8,
  },
  breakdownLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  breakdownVal: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 2,
  },
  payMethodWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  payMethodTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  payMethodSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  subtextNotice: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    textAlign: 'center',
    marginTop: 10,
  },
  fieldHeading: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  rateTag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rateTagActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.action,
  },
  rateTagText: {
    fontSize: 13,
    color: colors.neutralText,
    fontFamily: fonts.interMedium,
  },
  rateTagTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  rateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 8,
  },
  rateCurrency: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginRight: 6,
  },
  rateTextInput: {
    flex: 1,
    fontSize: 24,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  rateUnit: {
    fontSize: 16,
    color: colors.inkMuted,
    fontFamily: fonts.interSemiBold,
  },
  rateSubInfo: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
  },
  musaCalculationCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
    ...shadows.card,
  },
  calcTitle: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  priceWithDiscountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  newPrice: {
    fontSize: 24,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  oldStrikethrough: {
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  discountBadgeText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  rateCalcFormula: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    marginTop: 4,
  },
  infoRowDivider: {
    height: 1,
    backgroundColor: colors.canvas,
    marginVertical: 10,
  },
  rateCancelNote: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  messageInputBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    minHeight: 70,
    textAlignVertical: 'top',
    marginTop: 8,
  },
  cancelTextBtn: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelTextBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  problemOptionsList: {
    gap: 8,
    marginTop: 10,
  },
  problemOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 12,
  },
  problemOptionActive: {
    borderColor: colors.action,
    backgroundColor: colors.surfaceSunken,
  },
  problemOptionText: {
    fontSize: 15,
    color: colors.ink,
    fontFamily: fonts.interSemiBold,
    flex: 1,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  radioCircleSelected: {
    borderColor: colors.action,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.action,
  },
  photoUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.action,
    borderStyle: 'dashed',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 10,
  },
  photoUploadText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  reassuranceBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.brandTint,
    padding: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  reassuranceText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    flex: 1,
    lineHeight: 18,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    ...shadows.card,
  },
  modalHeading: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
  },
  consequenceBox: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    padding: 14,
    marginVertical: 18,
  },
  consequenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  consequenceTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  consequenceSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 1,
  },
  cancelPickupDangerBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  cancelPickupDangerText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  timeoutInfoBox: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 10,
  },
  timeoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  timeoutLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  timeoutVal: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  timeoutTipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceSunken,
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  timeoutTipText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
  outlineActionBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  outlineActionText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
});
