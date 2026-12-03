import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  HelpCircle,
  CheckCircle,
  Camera,
  MessageSquare,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
type NegotiationDemoState = 'G-B01' | 'G-B02' | 'G-B03' | 'G-B04' | 'G-B05';

export default function NegotiationScreen() {
  const router = useRouter();

  // State switcher for G-B01, G-B02, G-B03, G-B04, G-B05
  const [activeScreen, setActiveScreen] = useState<NegotiationDemoState>('G-B01');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const handleAction = (message: string) => {
    setActionFeedback(message);
    setTimeout(() => {
      setActionFeedback(null);
    }, 3500);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader showBack title="Your pickup" rightAction="bell" />

      {/* Demo Switcher */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoScroll}
          >
            <Text style={styles.demoTitle}>Handover State:</Text>
            {(
              [
                { key: 'G-B01', label: 'G-B01 New Rate' },
                { key: 'G-B02', label: 'G-B02 Unclear Photo' },
                { key: 'G-B03', label: 'G-B03 No Reply' },
                { key: 'G-B04', label: 'G-B04 Handover?' },
                { key: 'G-B05', label: 'G-B05 Dispute Sent' },
              ] as const
            ).map((item) => (
              <TouchableOpacity
                key={item.key}
                style={[styles.demoPill, activeScreen === item.key && styles.demoPillActive]}
                onPress={() => {
                  setActiveScreen(item.key);
                  setActionFeedback(null);
                }}
              >
                <Text
                  style={[
                    styles.demoPillText,
                    activeScreen === item.key && styles.demoPillTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Toast confirmation */}
        {actionFeedback && (
          <View style={styles.toastBanner}>
            <CheckCircle size={18} color={colors.action} />
            <Text style={styles.toastText}>{actionFeedback}</Text>
          </View>
        )}

        {/* ============================================================ */}
        {/* G-B01: New Rate Offered                                      */}
        {/* ============================================================ */}
        {activeScreen === 'G-B01' && (
          <View>
            <View style={styles.screenHeader}>
              <Text style={styles.headerContext}>Your pickup</Text>
              <Text style={styles.reqCode}>REQ-001</Text>
            </View>

            <Text style={styles.screenTitle}>Kubwa Green Hub offered a new price</Text>
            <Text style={styles.screenSubtitle}>
              You decide. If you say no, you keep your bottles.
            </Text>

            {/* Price Adjustment Card */}
            <View style={styles.priceCard}>
              <Text style={styles.priceLabel}>You would get</Text>
              <View style={styles.priceRow}>
                <Text style={styles.newPrice}>₦320</Text>
                <Text style={styles.oldPrice}>₦384</Text>
                <View style={styles.diffPill}>
                  <Text style={styles.diffPillText}>₦64 less</Text>
                </View>
              </View>
              <Text style={styles.calcSubtext}>3.2 kg × ₦100 per kg (was ₦120)</Text>
            </View>

            {/* Reason Card */}
            <View style={styles.reasonCard}>
              <View style={styles.reasonHeader}>
                <AlertTriangle size={18} color={colors.pendingText} />
                <Text style={styles.reasonTitle}>Their reason: Wet or dirty</Text>
              </View>
              <Text style={styles.reasonQuote}>“Some bottles had water inside”</Text>
            </View>

            {/* Escrow safety note */}
            <View style={styles.escrowNote}>
              <ShieldCheck size={16} color={colors.action} />
              <Text style={styles.escrowNoteText}>
                ₦450 remains safe in EcoSmart escrow until you approve or decline.
              </Text>
            </View>

            {/* CTAs */}
            <TouchableOpacity
              style={styles.primaryAcceptBtn}
              onPress={() =>
                handleAction('New rate accepted (₦320). Generating your handover code…')
              }
              activeOpacity={0.8}
            >
              <Text style={styles.primaryAcceptBtnText}>Accept ₦320</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryRejectBtn}
              onPress={() =>
                handleAction('Offer declined. Your bottles remain yours with zero penalty.')
              }
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryRejectBtnText}>No, keep my bottles</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* G-B02: Scale Photo Unclear                                   */}
        {/* ============================================================ */}
        {activeScreen === 'G-B02' && (
          <View>
            <View style={styles.screenHeader}>
              <Text style={styles.headerContext}>Your pickup</Text>
              <Text style={styles.reqCode}>REQ-001</Text>
            </View>

            <View style={styles.noReplyIconWrap}>
              <Camera size={32} color={colors.pendingText} />
            </View>

            <Text style={styles.screenTitle}>Waiting for a clearer scale photo</Text>
            <Text style={styles.screenSubtitle}>
              You asked Kubwa Green Hub to retake the scale photo so you can read the weight clearly.
            </Text>

            <View style={styles.reasonCard}>
              <View style={styles.reasonHeader}>
                <Clock size={16} color={colors.pendingText} />
                <Text style={styles.reasonTitle}>Don't give your 4-digit code yet</Text>
              </View>
              <Text style={styles.reasonQuote}>
                Wait until the new scale photo shows on your screen and you agree to the final Naira amount.
              </Text>
            </View>

            <View style={styles.escrowNote}>
              <ShieldCheck size={16} color={colors.action} />
              <Text style={styles.escrowNoteText}>
                ₦450 is still held safely by EcoSmart while they retake the photo.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryAcceptBtn}
              onPress={() => router.push('/pickup/REQ-001' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryAcceptBtnText}>Back to my pickup</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryRejectBtn}
              onPress={() => router.push('/chat/kubwa-green-hub' as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryRejectBtnText}>Message recycler</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* G-B03: No Reply                                              */}
        {/* ============================================================ */}
        {activeScreen === 'G-B03' && (
          <View>
            <View style={styles.screenHeader}>
              <Text style={styles.headerContext}>Your request</Text>
              <Text style={styles.reqCode}>REQ-001</Text>
            </View>

            <View style={styles.noReplyIconWrap}>
              <Clock size={36} color={colors.pendingText} />
            </View>

            <Text style={styles.screenTitle}>No reply from Kubwa Green Hub</Text>
            <Text style={styles.screenSubtitle}>
              It's been over an hour. Try another recycler, or let EcoSmart find one for you.
            </Text>

            {/* Option 1: EcoSmart Auto Match */}
            <View style={styles.matchCard}>
              <View style={styles.matchCardTop}>
                <View style={styles.sparkleIconWrap}>
                  <Sparkles size={20} color={colors.action} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.matchTitle}>Let EcoSmart match me</Text>
                  <Text style={styles.matchDesc}>
                    We send your request to recyclers who buy PET near Kubwa. The first to accept gets it.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.matchCtaBtn}
                onPress={() =>
                  handleAction('EcoSmart matching activated! Searching nearest verified recyclers…')
                }
                activeOpacity={0.8}
              >
                <Text style={styles.matchCtaBtnText}>Match me</Text>
                <ArrowRight size={16} color={colors.onAction} />
              </TouchableOpacity>
            </View>

            {/* Option 2: Choose another recycler */}
            <TouchableOpacity
              style={styles.chooseOtherBtn}
              onPress={() => router.push('/recyclers')}
              activeOpacity={0.7}
            >
              <Text style={styles.chooseOtherBtnText}>Choose another recycler</Text>
            </TouchableOpacity>

            {/* Option 3: Cancel Request */}
            <TouchableOpacity
              style={styles.cancelRequestBtn}
              onPress={() => handleAction('Request REQ-001 cancelled. No fees charged.')}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelRequestBtnText}>Cancel request</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* G-B04: Handover Check ("Did you give your bottles?")         */}
        {/* ============================================================ */}
        {activeScreen === 'G-B04' && (
          <View>
            <View style={styles.screenHeader}>
              <Text style={styles.headerContext}>Your pickup</Text>
              <Text style={styles.reqCode}>REQ-001</Text>
            </View>

            <View style={styles.questionIconWrap}>
              <HelpCircle size={36} color={colors.focus} />
            </View>

            <Text style={styles.screenTitle}>Did you give your bottles to Kubwa Green Hub?</Text>
            <Text style={styles.screenSubtitle}>
              You accepted ₦384 two hours ago, but the payment hasn't been completed.
            </Text>

            {/* Summary card */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>You accepted</Text>
                <Text style={styles.summaryValBold}>₦384</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Safe with EcoSmart</Text>
                <Text style={styles.summaryValGreen}>₦450</Text>
              </View>
            </View>

            {/* Guarantee note */}
            <View style={styles.guaranteeNote}>
              <ShieldCheck size={20} color={colors.action} />
              <Text style={styles.guaranteeText}>
                If you say yes, the money stays safe and our support team will sort it out with you.
              </Text>
            </View>

            {/* Options */}
            <TouchableOpacity
              style={styles.primaryAcceptBtn}
              onPress={() => setActiveScreen('G-B05')}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryAcceptBtnText}>Yes, I handed them over</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryRejectBtn}
              onPress={() =>
                handleAction('Understood. Escrow returned to pool and pickup closed.')
              }
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryRejectBtnText}>No, I still have them</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* G-B05: Dispute Sent & Escrow Locked                          */}
        {/* ============================================================ */}
        {activeScreen === 'G-B05' && (
          <View>
            <View style={styles.screenHeader}>
              <Text style={styles.headerContext}>Dispute · REQ-001</Text>
              <View style={styles.inReviewPill}>
                <Text style={styles.inReviewPillText}>In review</Text>
              </View>
            </View>

            <Text style={styles.screenTitle}>We're looking into your pickup</Text>
            <Text style={styles.screenSubtitle}>
              ₦450 is locked safely with EcoSmart while our team checks the scale photo and pickup log.
            </Text>

            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>1. Problem reported</Text>
                <Text style={styles.summaryValGreen}>Done ✓</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>2. EcoSmart reviewing photos</Text>
                <Text style={styles.summaryValBold}>Within 24h</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>3. Money paid to your wallet</Text>
                <Text style={styles.summaryLabel}>Up to ₦450</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryAcceptBtn}
              onPress={() => router.push('/reports' as any)}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryAcceptBtnText}>View resolution in My reports →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryRejectBtn}
              onPress={() => router.push('/mina' as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryRejectBtnText}>Ask Mina a question</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom Nav */}
      <BottomNavBar activeTab="requests" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    backgroundColor: colors.pendingBg,
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingVertical: 8,
  },
  demoScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  demoTitle: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
    marginRight: 4,
  },
  demoPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  toastText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    flex: 1,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerContext: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  reqCode: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  inReviewPill: {
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  inReviewPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  screenTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    lineHeight: 28,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 20,
    marginBottom: 20,
  },
  priceCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    ...shadows.card,
  },
  priceLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  newPrice: {
    fontSize: 32,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
  },
  oldPrice: {
    fontSize: 20,
    fontFamily: fonts.interSemiBold,
    color: colors.disabled,
    textDecorationLine: 'line-through',
  },
  diffPill: {
    backgroundColor: colors.errorBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  diffPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  calcSubtext: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  reasonCard: {
    backgroundColor: colors.pendingBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  reasonTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  reasonQuote: {
    fontSize: 13.5,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    paddingLeft: 24,
    lineHeight: 19,
  },
  escrowNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.brandTint,
    borderRadius: 12,
    padding: 12,
    marginBottom: 22,
  },
  escrowNoteText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interMedium,
    flex: 1,
  },
  primaryAcceptBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 12,
  },
  primaryAcceptBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  secondaryRejectBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  secondaryRejectBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  noReplyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  questionIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  matchCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#C7E4B2',
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  matchCardTop: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  sparkleIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTitle: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 4,
  },
  matchDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
  },
  matchCtaBtn: {
    backgroundColor: colors.action,
    paddingVertical: 12,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  matchCtaBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  chooseOtherBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  chooseOtherBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  cancelRequestBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelRequestBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  summaryValBold: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  summaryValGreen: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.action,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  guaranteeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.brandTint,
    borderRadius: 16,
    padding: 14,
    marginBottom: 24,
  },
  guaranteeText: {
    fontSize: 13,
    color: colors.action,
    fontFamily: fonts.interMedium,
    lineHeight: 18,
    flex: 1,
  },
});
