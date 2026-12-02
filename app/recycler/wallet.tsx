import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Wallet,
  Lock,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Copy,
  Check,
  Clock,
  Info,
  AlertCircle,
  Sparkles,
  Building2,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts } from '@/theme';

type WalletViewState = 'overview' | 'top_up' | 'cash_out' | 'cash_out_done';

export default function RecyclerWalletScreen() {
  const router = useRouter();
  const [viewState, setViewState] = useState<WalletViewState>('overview');
  const [cashOutAmount, setCashOutAmount] = useState('1,550');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const demoTabs: { id: WalletViewState; label: string }[] = [
    { id: 'overview', label: '1. Wallet Overview' },
    { id: 'top_up', label: '2. Top Up' },
    { id: 'cash_out', label: '3. Cash Out' },
    { id: 'cash_out_done', label: '4. Cash Out Sent' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Sub-Header below green wave */}
      <View style={styles.header}>
        {viewState === 'overview' ? (
          <Text style={styles.headerTitle}>Wallet</Text>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => setViewState('overview')}
              style={styles.backBtn}
            >
              <ArrowLeft size={20} color={colors.ink} />
            </TouchableOpacity>
            <Text style={styles.headerTitleSmall}>
              {viewState === 'top_up' ? 'Top up' : 'Cash out'}
            </Text>
          </View>
        )}
      </View>

      {/* Demo Switcher Pills */}
      <View style={styles.demoPillsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.demoPillsScroll}
        >
          {demoTabs.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.demoPill, viewState === t.id && styles.demoPillActive]}
              onPress={() => setViewState(t.id)}
            >
              <Text style={[styles.demoPillText, viewState === t.id && styles.demoPillTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ================= FRAME 1: WALLET OVERVIEW ================= */}
        {viewState === 'overview' && (
          <View style={styles.contentWrap}>
            {/* Dark Green Wallet Hero Card */}
            <View style={styles.heroWalletCard}>
              <View style={styles.heroTopRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Wallet size={14} color={colors.brandTint} />
                  <Text style={styles.heroBrandText}>ECOSMART WALLET</Text>
                </View>
                <View style={styles.verifiedPill}>
                  <Text style={styles.verifiedPillText}>✓ Verified</Text>
                </View>
              </View>

              <Text style={styles.availableLabel}>Available</Text>
              <Text style={styles.availableAmount}>₦1,550</Text>

              <View style={styles.heroSubBoxesRow}>
                <View style={styles.heroSubBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Lock size={12} color="#FDE68A" />
                    <Text style={styles.subBoxLabel}>Set aside</Text>
                  </View>
                  <Text style={[styles.subBoxValue, { color: '#FDE68A' }]}>₦450</Text>
                  <Text style={styles.subBoxNote}>Locked for 1 active pickup</Text>
                </View>

                <View style={styles.heroSubBox}>
                  <Text style={styles.subBoxLabel}>Paid this week</Text>
                  <Text style={styles.subBoxValue}>₦24,800</Text>
                  <Text style={styles.subBoxNote}>To 31 households</Text>
                </View>
              </View>
            </View>

            {/* Action Buttons Row */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.topUpPrimaryBtn}
                onPress={() => setViewState('top_up')}
              >
                <Text style={styles.topUpPrimaryBtnText}>Top up</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cashOutOutlineBtn}
                onPress={() => setViewState('cash_out')}
              >
                <Text style={styles.cashOutOutlineBtnText}>Cash out</Text>
              </TouchableOpacity>
            </View>

            {/* Recent Activity List */}
            <View style={styles.activityCard}>
              <Text style={styles.activityHeader}>Recent activity</Text>

              {/* Row 1: Set aside */}
              <View style={styles.activityRow}>
                <View style={[styles.actIconCircle, { backgroundColor: colors.pendingBg }]}>
                  <Lock size={16} color={colors.pendingText} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.actTitle}>Set aside · Musa A.</Text>
                  <Text style={styles.actSub}>Today, 10:05 · pickup active</Text>
                </View>
                <Text style={styles.actAmountNeg}>–₦450</Text>
              </View>

              {/* Row 2: Returned */}
              <View style={styles.activityRow}>
                <View style={[styles.actIconCircle, { backgroundColor: colors.brandTint }]}>
                  <ArrowDownLeft size={16} color={colors.action} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.actTitle}>Returned · Amaka O.</Text>
                  <Text style={styles.actSub}>Yesterday · unused</Text>
                </View>
                <Text style={styles.actAmountPos}>+₦66</Text>
              </View>

              {/* Row 3: Paid */}
              <View style={styles.activityRow}>
                <View style={[styles.actIconCircle, { backgroundColor: '#E0F2FE' }]}>
                  <ArrowUpRight size={16} color="#0284C7" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.actTitle}>Paid · Amaka O.</Text>
                  <Text style={styles.actSub}>Yesterday · 3.2 kg PET</Text>
                </View>
                <Text style={styles.actAmountNeg}>–₦384</Text>
              </View>

              {/* Row 4: Top up */}
              <View style={[styles.activityRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.actIconCircle, { backgroundColor: colors.brandTint }]}>
                  <Plus size={16} color={colors.action} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.actTitle}>Top up · bank transfer</Text>
                  <Text style={styles.actSub}>Mon, 9 Nov</Text>
                </View>
                <Text style={styles.actAmountPos}>+₦2,000</Text>
              </View>
            </View>
          </View>
        )}

        {/* ================= FRAME 2: TOP UP ================= */}
        {viewState === 'top_up' && (
          <View style={styles.contentWrap}>
            <Text style={styles.pageMainTitle}>Send money to your EcoSmart account</Text>
            <Text style={styles.pageMainSub}>
              Transfer from any bank or app. It shows in your wallet in about a minute.
            </Text>

            <View style={styles.bankAccountCard}>
              <Text style={styles.accFieldLabel}>Account number</Text>
              <View style={styles.accNumRow}>
                <Text style={styles.accNumberBig}>2094817365</Text>
                <TouchableOpacity style={styles.copyPillBtn} onPress={handleCopy}>
                  {copied ? (
                    <Check size={14} color={colors.action} />
                  ) : (
                    <Copy size={14} color={colors.action} />
                  )}
                  <Text style={styles.copyPillText}>{copied ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.divider} />

              <View style={styles.bankMetaRow}>
                <Text style={styles.bankMetaLabel}>Bank</Text>
                <Text style={styles.bankMetaValue}>Moniepoint MFB (Partner Bank)</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.bankMetaRow}>
                <Text style={styles.bankMetaLabel}>Account name</Text>
                <Text style={styles.bankMetaValue}>EcoSmart / Musa Waste</Text>
              </View>
            </View>

            <Text style={styles.sectionHeader}>Other ways to top up</Text>

            <TouchableOpacity style={styles.otherMethodCard}>
              <View style={styles.methodIconCircle}>
                <Text style={{ fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.neutralText }}>#</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.methodTitle}>USSD</Text>
                <Text style={styles.methodSub}>Dial a code from your bank</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.otherMethodCard}>
              <View style={styles.methodIconCircle}>
                <Building2 size={18} color={colors.neutralText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.methodTitle}>Cash at a POS agent</Text>
                <Text style={styles.methodSub}>Give cash, the agent sends it to this account</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cashOutOutlineBtn, { marginTop: 24, paddingVertical: 15 }]}
              onPress={() => setViewState('overview')}
            >
              <Text style={styles.cashOutOutlineBtnText}>I've sent the money</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= FRAME 3: CASH OUT ================= */}
        {viewState === 'cash_out' && (
          <View style={styles.contentWrap}>
            <View style={styles.cashOutSummaryBox}>
              <Text style={styles.canCashOutLabel}>You can cash out</Text>
              <Text style={styles.canCashOutAmount}>₦1,550</Text>
              <Text style={styles.canCashOutNote}>
                ₦450 set aside for active pickups isn't included
              </Text>
            </View>

            <Text style={styles.sectionHeader}>Amount</Text>
            <View style={styles.amountInputBox}>
              <Text style={styles.amountPrefix}>₦</Text>
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                value={cashOutAmount}
                onChangeText={setCashOutAmount}
              />
            </View>
            <TouchableOpacity onPress={() => setCashOutAmount('1,550')}>
              <Text style={styles.cashOutAllLink}>Cash out all</Text>
            </TouchableOpacity>

            {/* Payout Destination Card */}
            <View style={styles.payoutBankCard}>
              <View style={styles.payoutIconCircle}>
                <Building2 size={18} color="#0284C7" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.payoutBankTitle}>OPay · •••• 6789</Text>
                <Text style={styles.payoutBankOwner}>MUSA ABDULLAHI</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/recycler/profile' as any)}>
                <Text style={styles.changeLink}>Change</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.pilotFreeNotice}>
              <Clock size={15} color={colors.inkMuted} />
              <Text style={styles.pilotFreeText}>
                Usually arrives in a few minutes. Free during the pilot.
              </Text>
            </View>

            {/* Ask Mina Prompt Card */}
            <TouchableOpacity
              style={styles.minaCashOutRow}
              onPress={() => router.push('/recycler/mina' as any)}
            >
              <Image
                source={require('../../assets/images/mina-avatar.png')}
                style={{ width: 24, height: 24, borderRadius: 12 }}
                resizeMode="cover"
              />
              <Text style={styles.minaCashOutText}>Questions about cash out?</Text>
              <Text style={styles.askMinaLink}>Ask Mina →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 24 }]}
              onPress={() => setViewState('cash_out_done')}
            >
              <Text style={styles.primaryBtnText}>Cash out ₦{cashOutAmount}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= FRAME 4: CASH OUT SUCCESS ================= */}
        {viewState === 'cash_out_done' && (
          <View style={styles.contentWrap}>
            <View style={styles.doneCheckCircle}>
              <Check size={32} color={colors.action} />
            </View>
            <Text style={styles.doneTitle}>₦{cashOutAmount} is on its way</Text>
            <Text style={styles.doneSub}>
              To OPay · •••• 6789. Usually arrives in a few minutes.
            </Text>

            <View style={styles.doneSummaryCard}>
              <View style={styles.doneMetricsRow}>
                <View style={styles.doneMetricBox}>
                  <Text style={styles.doneMetricLabel}>Fee</Text>
                  <Text style={styles.doneMetricValue}>Free</Text>
                </View>
                <View style={styles.doneMetricBox}>
                  <Text style={styles.doneMetricLabel}>Wallet now</Text>
                  <Text style={styles.doneMetricValue}>₦0</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Info size={14} color={colors.inkMuted} />
                <Text style={styles.doneSetAsideNote}>
                  ₦450 is still set aside for your active pickup.
                </Text>
              </View>
            </View>

            <View style={styles.supportNoticeBox}>
              <AlertCircle size={15} color={colors.inkMuted} />
              <Text style={styles.supportNoticeText}>
                Not received after 30 minutes? Contact support from Profile.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 32 }]}
              onPress={() => setViewState('overview')}
            >
              <Text style={styles.primaryBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Floating Ask Mina Button */}
      {viewState === 'overview' && (
        <TouchableOpacity
          style={styles.floatingMinaBtn}
          onPress={() => router.push('/recycler/mina' as any)}
          activeOpacity={0.85}
        >
          <Image
            source={require('../../assets/images/mina-avatar.png')}
            style={{ width: 34, height: 34, borderRadius: 17 }}
            resizeMode="cover"
          />
        </TouchableOpacity>
      )}

      {/* 5-Tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Wallet" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceSunken,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  headerTitleSmall: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  bellBtn: {
    padding: 6,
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
    paddingBottom: 110,
  },
  contentWrap: {
    gap: 14,
  },
  heroWalletCard: {
    backgroundColor: colors.action,
    borderRadius: 16,
    padding: 18,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroBrandText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.brandTint,
    letterSpacing: 0.6,
  },
  verifiedPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  availableLabel: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
    marginTop: 12,
  },
  availableAmount: {
    fontSize: 34,
    fontFamily: fonts.manropeExtraBold,
    color: colors.onAction,
    marginTop: 2,
  },
  heroSubBoxesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  heroSubBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    padding: 12,
  },
  subBoxLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.border,
  },
  subBoxValue: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.onAction,
    marginTop: 4,
  },
  subBoxNote: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.brandTint,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  topUpPrimaryBtn: {
    flex: 1,
    backgroundColor: colors.action,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topUpPrimaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  cashOutOutlineBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cashOutOutlineBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  activityCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  activityHeader: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 10,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.canvas,
  },
  actIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  actSub: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  actAmountNeg: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  actAmountPos: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  pageMainTitle: {
    fontSize: 21,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  pageMainSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 19,
  },
  bankAccountCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  accFieldLabel: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  accNumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  accNumberBig: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    letterSpacing: 0.5,
  },
  copyPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  copyPillText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  divider: {
    height: 1,
    backgroundColor: colors.canvas,
    marginVertical: 12,
  },
  bankMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bankMetaLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  bankMetaValue: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  sectionHeader: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginTop: 6,
  },
  otherMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  methodIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  methodSub: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  cashOutSummaryBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    alignItems: 'center',
  },
  canCashOutLabel: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  canCashOutAmount: {
    fontSize: 32,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
    marginTop: 4,
  },
  canCashOutNote: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 6,
  },
  amountInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  amountPrefix: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.inkMuted,
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  cashOutAllLink: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  payoutBankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 4,
  },
  payoutIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payoutBankTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  payoutBankOwner: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  changeLink: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  pilotFreeNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  pilotFreeText: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    flex: 1,
  },
  minaCashOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.brandTint,
    borderRadius: 12,
    padding: 14,
  },
  minaCashOutText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    flex: 1,
  },
  askMinaLink: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  primaryBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  doneCheckCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 16,
  },
  doneTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 8,
  },
  doneSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  doneSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 8,
  },
  doneMetricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  doneMetricBox: {
    flex: 1,
    backgroundColor: colors.surfaceSunken,
    borderRadius: 12,
    padding: 12,
  },
  doneMetricLabel: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  doneMetricValue: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginTop: 4,
  },
  doneSetAsideNote: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
  supportNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  supportNoticeText: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    flex: 1,
  },
  floatingMinaBtn: {
    position: 'absolute',
    bottom: 82,
    right: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
});
