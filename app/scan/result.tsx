import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Edit3,
  Scale,
  Ban,
  HelpCircle,
  Bell,
  Check,
  Clock,
  Sun,
  Users,
  ChevronRight,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { CorrectionSheet, WasteCategory } from '../../components/scan/CorrectionSheet';
import { colors, fonts, shadows, type, radius } from '@/theme';

type ScanResultMode = 'recyclable' | 'not_sure' | 'not_recyclable' | 'not_collected_yet';

type AmountId = 'few' | 'bag' | 'several';
const AMOUNT_OPTIONS: { id: AmountId; label: string; short: string; kg: number }[] = [
  { id: 'few', label: 'A few items', short: 'a few items', kg: 1 },
  { id: 'bag', label: '1 bag', short: '1 bag', kg: 3 },
  { id: 'several', label: 'Several bags', short: 'several bags', kg: 9 },
];

/** ₦ per kg that Kubwa recyclers pay. PET matches the Figma (₦150–₦450 for ~3 kg). */
const PRICE_BANDS: Record<string, { min: number; max: number }> = {
  pet: { min: 50, max: 150 },
};

const READY_TIPS = [
  { title: 'Empty, rinse and dry', sub: 'Pour out liquid and give it a quick rinse.' },
  { title: 'Flatten to save space', sub: "Gently squash the bottle when it's dry." },
  { title: 'Keep caps separate', sub: 'Ask your recycler if they take caps.' },
];

const ITEM_TYPE_LABEL: Record<string, string> = { pet: 'PET · type 1' };

const formatKg = (kg: number) => (Number.isInteger(kg) ? String(kg) : kg.toFixed(1));

export default function ScanResultScreen() {
  const router = useRouter();

  // 4 Set-D Result Modes: Recyclable, Not sure, Not recyclable, Not collected yet
  const [resultMode, setResultMode] = useState<ScanResultMode>('recyclable');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [notifySubscribed, setNotifySubscribed] = useState(false);

  // Dynamic scanned material details + YOLOv8 bottle count + Custom Nigerian Name
  const [material, setMaterial] = useState<{
    id: string;
    name: string;
    title: string;
    weight: number;
    rate: number;
    itemCount: number;
    customNigerianName?: string;
  }>({
    id: 'pet',
    name: 'PET bottles',
    title: 'Plastic bottle',
    weight: 3.2,
    rate: 120,
    itemCount: 160,
    customNigerianName: undefined,
  });

  // G-S03 "How much do you have?" — chips or a typed weight drive the estimate range.
  const [amountChoice, setAmountChoice] = useState<AmountId>('bag');
  const [typedKg, setTypedKg] = useState('');
  const typed = parseFloat(typedKg);
  const chosen = AMOUNT_OPTIONS.find((o) => o.id === amountChoice)!;
  const estimateKg = typedKg && !isNaN(typed) && typed > 0 ? typed : chosen.kg;
  const amountLabel = typedKg ? '' : chosen.short;
  const priceBand = PRICE_BANDS[material.id] ?? { min: Math.round(material.rate * 0.4), max: material.rate };
  const estimateLow = Math.round(estimateKg * priceBand.min);
  const estimateHigh = Math.round(estimateKg * priceBand.max);

  const handleApplyCorrection = (
    cat: WasteCategory,
    newWeight: number,
    customNigerianName?: string,
    newCount?: number
  ) => {
    setMaterial({
      id: cat.id,
      name: cat.name,
      title: customNigerianName || (cat.id === 'hdpe' ? 'Hard, heavy bottle' : cat.name),
      weight: newWeight,
      rate: cat.unitPrice,
      itemCount: newCount || Math.max(1, Math.round(newWeight * cat.unitsPer1Kg)),
      customNigerianName,
    });
    setResultMode('recyclable');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader showBack title="Your result" rightAction="bell" />

      {/* Demo State Switcher */}
      <View style={styles.demoBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.demoScroll}
        >
          <Text style={styles.demoTitle}>Scan Result:</Text>
          <TouchableOpacity
            style={[styles.demoPill, resultMode === 'recyclable' && styles.demoPillActive]}
            onPress={() => setResultMode('recyclable')}
          >
            <Text
              style={[
                styles.demoPillText,
                resultMode === 'recyclable' && styles.demoPillTextActive,
              ]}
            >
              Recyclable
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoPill, resultMode === 'not_sure' && styles.demoPillActive]}
            onPress={() => setResultMode('not_sure')}
          >
            <Text
              style={[
                styles.demoPillText,
                resultMode === 'not_sure' && styles.demoPillTextActive,
              ]}
            >
              Not sure
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoPill, resultMode === 'not_recyclable' && styles.demoPillActive]}
            onPress={() => setResultMode('not_recyclable')}
          >
            <Text
              style={[
                styles.demoPillText,
                resultMode === 'not_recyclable' && styles.demoPillTextActive,
              ]}
            >
              Not recyclable
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoPill, resultMode === 'not_collected_yet' && styles.demoPillActive]}
            onPress={() => setResultMode('not_collected_yet')}
          >
            <Text
              style={[
                styles.demoPillText,
                resultMode === 'not_collected_yet' && styles.demoPillTextActive,
              ]}
            >
              Not collected yet
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ======================================================= */}
        {/* 1. Scan result · Recyclable                             */}
        {/* ======================================================= */}
        {resultMode === 'recyclable' && (
          <View style={styles.g03Content}>
            {/* Result card — photo with verdict badge, item name, change link */}
            <View style={styles.g03ResultCard}>
              <View style={styles.g03Photo}>
                <Image
                  source={require('../../assets/images/scan-result-bottle.jpg')}
                  style={styles.g03PhotoImage}
                  resizeMode="cover"
                />
                <View style={styles.g03VerdictBadge}>
                  <CheckCircle2 size={16} color={colors.brandDeep} />
                  <Text style={styles.g03VerdictBadgeText}>Recyclable</Text>
                </View>
              </View>
              <View style={styles.g03ItemRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.g03ItemName}>{material.title}</Text>
                  <Text style={styles.g03ItemSub}>
                    {material.customNigerianName
                      ? `Local name · ${material.name}`
                      : ITEM_TYPE_LABEL[material.id] ?? material.name}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSheetVisible(true)} activeOpacity={0.7}>
                  <Text style={styles.g03ChangeLink}>Not right? Change it</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Verdict banner */}
            <View style={styles.g03Banner}>
              <View style={styles.g03BannerIcon}>
                <Check size={20} color={colors.brandDeep} strokeWidth={2.5} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.g03BannerTitle}>Good news — you can sell this</Text>
                <Text style={styles.g03BannerSub}>Recyclers in Kubwa buy {material.name}.</Text>
              </View>
            </View>

            {/* How much do you have? */}
            <View style={styles.g03Card}>
              <Text style={styles.g03CardTitle}>How much do you have?</Text>
              <View style={styles.g03Chips}>
                {AMOUNT_OPTIONS.map((opt) => {
                  const active = amountChoice === opt.id && !typedKg;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.g03Chip, active && styles.g03ChipActive]}
                      onPress={() => {
                        setAmountChoice(opt.id);
                        setTypedKg('');
                      }}
                      activeOpacity={0.8}
                    >
                      {active && <Check size={14} color={colors.onDeep} strokeWidth={3} />}
                      <Text style={[styles.g03ChipText, active && styles.g03ChipTextActive]}>{opt.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={{ gap: 8 }}>
                <Text style={styles.g03FieldLabel}>Or type the weight (kg)</Text>
                <TextInput
                  style={styles.g03Field}
                  value={typedKg}
                  onChangeText={(v) => setTypedKg(v.replace(/[^0-9.]/g, ''))}
                  placeholder="e.g. 3"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="decimal-pad"
                />
                <Text style={styles.g03FieldHelper}>1 bag is about 3 kg. Your recycler checks the weight.</Text>
              </View>
              <View style={styles.g03Estimate}>
                <Text style={styles.g03EstimateLabel}>You could get</Text>
                <Text style={styles.g03EstimateValue}>
                  ₦{estimateLow.toLocaleString()} – ₦{estimateHigh.toLocaleString()}
                </Text>
                <Text style={styles.g03EstimateLabel}>
                  For about {formatKg(estimateKg)} kg{amountLabel ? ` (${amountLabel})` : ''}. The final price is agreed when the recycler weighs it with you.
                </Text>
              </View>
            </View>

            {/* Buyers want this near you */}
            <TouchableOpacity
              style={styles.g03BuyersRow}
              onPress={() => router.push('/wanted' as any)}
              activeOpacity={0.8}
            >
              <View style={styles.g03BuyersIcon}>
                <Users size={20} color={colors.action} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.g03CardTitle}>3 buyers want {material.id.toUpperCase()} near you</Text>
                <Text style={styles.g03ItemSub}>Money already set aside · up to ₦{priceBand.max}/kg</Text>
              </View>
              <ChevronRight size={20} color={colors.inkMuted} />
            </TouchableOpacity>

            {/* Get it ready before pickup */}
            <View style={[styles.g03Card, { gap: 14 }]}>
              <View style={{ gap: 2 }}>
                <Text style={styles.g03CardTitle}>Get it ready before pickup</Text>
                <Text style={styles.g03ItemSub}>Clean items sell faster and for a better price.</Text>
              </View>
              {READY_TIPS.map((tip, i) => (
                <View key={tip.title} style={styles.g03Tip}>
                  <View style={styles.g03TipNumber}>
                    <Text style={styles.g03TipNumberText}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.g03CardTitle}>{tip.title}</Text>
                    <Text style={styles.g03ItemSub}>{tip.sub}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Actions */}
            <View style={{ gap: 8 }}>
              <TouchableOpacity
                style={styles.g03PrimaryBtn}
                onPress={() => router.push('/recyclers')}
                activeOpacity={0.85}
              >
                <Text style={styles.g03PrimaryBtnText}>Find recyclers near me</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.g03TertiaryBtn}
                onPress={() => router.push('/scan')}
                activeOpacity={0.7}
              >
                <Text style={styles.g03TertiaryBtnText}>Scan another item</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ======================================================= */}
        {/* 2. Scan result · Not sure                               */}
        {/* ======================================================= */}
        {resultMode === 'not_sure' && (
          <View>
            <View style={styles.notSureIconWrap}>
              <HelpCircle size={38} color={colors.pendingText} />
            </View>

            <View style={styles.amberPillSelf}>
              <AlertTriangle size={13} color={colors.pendingText} />
              <Text style={styles.amberPillText}>Low light or blurry photo</Text>
            </View>

            <Text style={styles.rejectTitle}>We're not quite sure</Text>
            <Text style={styles.rejectSubhead}>
              We couldn't see the label clearly. Retake in good light, or pick what you scanned below:
            </Text>

            {/* Quick Pick Material Options */}
            <View style={styles.quickPickSection}>
              <Text style={styles.quickPickLabel}>WHICH ONE IS IT?</Text>

              <TouchableOpacity
                style={styles.quickPickCard}
                onPress={() => {
                  setMaterial({
                    id: 'pet',
                    name: 'Clear PET Plastic',
                    title: 'Clear drink bottle (PET)',
                    weight: 3.0,
                    rate: 120,
                    itemCount: 150,
                  });
                  setResultMode('recyclable');
                }}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.quickPickTitle}>Clear drink bottle (PET)</Text>
                  <Text style={styles.quickPickSub}>Water or soda bottle · ₦100–150/kg</Text>
                </View>
                <ArrowRight size={18} color={colors.action} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickPickCard}
                onPress={() => {
                  setMaterial({
                    id: 'hdpe',
                    name: 'HDPE Rigid Plastic',
                    title: 'Hard, heavy bottle',
                    weight: 3.0,
                    rate: 130,
                    itemCount: 50,
                  });
                  setResultMode('recyclable');
                }}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.quickPickTitle}>Thick plastic container (HDPE)</Text>
                  <Text style={styles.quickPickSub}>Shampoo, detergent, jerrycan · ₦110–140/kg</Text>
                </View>
                <ArrowRight size={18} color={colors.action} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickPickCard}
                onPress={() => {
                  setMaterial({
                    id: 'cans',
                    name: 'Aluminium Drink Cans',
                    title: 'Aluminium cans',
                    weight: 2.5,
                    rate: 220,
                    itemCount: 167,
                  });
                  setResultMode('recyclable');
                }}
                activeOpacity={0.75}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.quickPickTitle}>Drink can (Aluminium)</Text>
                  <Text style={styles.quickPickSub}>Malt, soda, energy drink cans · ₦180–250/kg</Text>
                </View>
                <ArrowRight size={18} color={colors.action} />
              </TouchableOpacity>
            </View>

            {/* Light tip */}
            <View style={styles.tipBoxAmber}>
              <Sun size={16} color={colors.pendingText} />
              <Text style={styles.tipBoxAmberText}>
                Tip: Put one item on a plain surface and show the recycling triangle or label.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={() => router.push('/scan')}
              activeOpacity={0.8}
            >
              <RotateCcw size={18} color={colors.onAction} />
              <Text style={styles.primaryCtaBtnText}>Retake photo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ======================================================= */}
        {/* 3. Scan result · Not recyclable                         */}
        {/* ======================================================= */}
        {resultMode === 'not_recyclable' && (
          <View>
            <View style={styles.rejectIconWrap}>
              <Ban size={40} color={colors.errorText} />
            </View>

            <View style={styles.redPillSelf}>
              <Text style={styles.redPillText}>Not recyclable</Text>
            </View>

            <Text style={styles.rejectTitle}>This item can't be recycled</Text>
            <Text style={styles.rejectSubhead}>
              Single-use food wrappers, takeaway styrofoam, and soiled nylons cannot be reprocessed.
            </Text>

            <View style={styles.rejectReasonsCard}>
              <Text style={styles.rejectSectionTitle}>Why it can't be recycled:</Text>
              <Text style={styles.rejectReasonItem}>
                • Mixed plastic-foil layers or expanded polystyrene (takeaway packs) break recycling machines.
              </Text>
              <Text style={styles.rejectReasonItem}>
                • Food oil and grease contaminate clean plastic batches.
              </Text>
            </View>

            <View style={styles.properDisposalCard}>
              <Text style={styles.properDisposalTitle}>What to do with it:</Text>
              <Text style={styles.properDisposalText}>
                Put it in your general household waste bin for AEPB collection. Keep it separate from your clean PET bottles and cans.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={() => router.push('/scan')}
              activeOpacity={0.8}
            >
              <RotateCcw size={18} color={colors.onAction} />
              <Text style={styles.primaryCtaBtnText}>Scan another item</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ======================================================= */}
        {/* 4. Scan result · Not collected yet                      */}
        {/* ======================================================= */}
        {resultMode === 'not_collected_yet' && (
          <View>
            <View style={styles.notCollectedIconWrap}>
              <Clock size={38} color={colors.focus} />
            </View>

            <View style={styles.bluePillSelf}>
              <Text style={styles.bluePillText}>Not collected in Kubwa yet</Text>
            </View>

            <Text style={styles.rejectTitle}>Recyclable, but no buyer near you yet</Text>
            <Text style={styles.rejectSubhead}>
              Carton juice packs (Tetra Pak) and glass jars can be recycled, but no verified recycler in Kubwa is buying them this week.
            </Text>

            <View style={styles.rejectReasonsCard}>
              <Text style={styles.rejectSectionTitle}>What recyclers in Kubwa buy right now:</Text>
              <Text style={styles.rejectReasonItem}>• Clear PET drink bottles (₦100–150/kg)</Text>
              <Text style={styles.rejectReasonItem}>• Hard HDPE containers & jerrycans (₦110–140/kg)</Text>
              <Text style={styles.rejectReasonItem}>• Aluminium drink cans (₦180–250/kg)</Text>
              <Text style={styles.rejectReasonItem}>• Clean brown cardboard boxes (₦50–80/kg)</Text>
            </View>

            {/* Notify Me Card */}
            <View style={styles.notifyCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.notifyCardTitle}>Want to know when a buyer starts?</Text>
                <Text style={styles.notifyCardSub}>
                  We'll send you one notification when a recycler in Kubwa starts collecting this item.
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.notifyToggleBtn, notifySubscribed && styles.notifyToggleBtnDone]}
                onPress={() => setNotifySubscribed(!notifySubscribed)}
                activeOpacity={0.8}
              >
                {notifySubscribed ? (
                  <>
                    <Check size={14} color={colors.action} strokeWidth={2.8} />
                    <Text style={styles.notifyToggleTextDone}>Saved</Text>
                  </>
                ) : (
                  <>
                    <Bell size={14} color={colors.ink} />
                    <Text style={styles.notifyToggleText}>Notify me</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={() => router.push('/scan')}
              activeOpacity={0.8}
            >
              <RotateCcw size={18} color={colors.onAction} />
              <Text style={styles.primaryCtaBtnText}>Scan another item</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Manual Correction Bottom Sheet */}
      <CorrectionSheet
        visible={sheetVisible}
        currentCategory={material.id}
        currentWeight={material.weight}
        onClose={() => setSheetVisible(false)}
        onApply={handleApplyCorrection}
      />

      {/* Bottom Navigation */}
      <BottomNavBar activeTab="scan" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  /* ── G-S03 · Result · Recyclable (Figma) ── */
  g03Content: { gap: 14, paddingBottom: 8 },
  g03ResultCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    overflow: 'hidden',
  },
  g03Photo: { height: 200, backgroundColor: colors.canvas, overflow: 'hidden' },
  g03PhotoImage: { width: '100%', height: '100%' },
  g03VerdictBadge: {
    position: 'absolute',
    left: 12,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  g03VerdictBadgeText: { ...type.bodyStrong, color: colors.brandDeep },
  g03ItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  g03ItemName: { ...type.title2, color: colors.ink },
  g03ItemSub: { ...type.small, color: colors.inkMuted },
  g03ChangeLink: { ...type.bodyStrong, color: colors.action },
  g03Banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.card,
    backgroundColor: colors.brandTint,
  },
  g03BannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  g03BannerTitle: { ...type.bodyStrong, color: colors.brandDeep },
  g03BannerSub: { ...type.small, color: colors.ink },
  g03Card: {
    gap: 12,
    padding: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  g03CardTitle: { ...type.bodyStrong, color: colors.ink },
  g03Chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  g03Chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  g03ChipActive: { backgroundColor: colors.brandDeep, borderColor: colors.brandDeep },
  g03ChipText: { ...type.bodyStrong, color: colors.ink },
  g03ChipTextActive: { color: colors.onDeep },
  g03FieldLabel: { ...type.bodyStrong, color: colors.ink },
  g03Field: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSunken,
    ...type.bodyLg,
    color: colors.ink,
  },
  g03FieldHelper: { ...type.small, color: colors.inkMuted },
  g03Estimate: {
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.brandWash,
  },
  g03EstimateLabel: { ...type.small, color: colors.inkMuted },
  g03EstimateValue: { ...type.title1, color: colors.brandDeep },
  g03BuyersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  g03BuyersIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.input,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  g03Tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  g03TipNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  g03TipNumberText: { ...type.bodyStrong, color: colors.brandDeep },
  g03PrimaryBtn: {
    height: 52,
    paddingHorizontal: 24,
    borderRadius: radius.full,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  g03PrimaryBtnText: { ...type.button, color: colors.onAction },
  g03TertiaryBtn: { height: 52, alignItems: 'center', justifyContent: 'center' },
  g03TertiaryBtnText: { ...type.button, color: colors.action },

  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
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
    color: '#1E3A8A',
    marginRight: 4,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: '#1E3A8A',
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedBadgeText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  retakeSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  retakeSmallText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  materialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    ...shadows.card,
  },
  materialIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialHeadline: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    letterSpacing: -0.2,
  },
  materialSubtype: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  valuationCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#C7E4B2',
    marginBottom: 14,
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  valuationLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  valuationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  valuationAmount: {
    fontSize: 34,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
  },
  weightBadge: {
    backgroundColor: colors.brandTint,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
  },
  weightBadgeText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  valuationFormula: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  checklistCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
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
    marginBottom: 8,
  },
  checkItemText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
  },
  changeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    marginBottom: 12,
  },
  changeLinkText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    textDecorationLine: 'underline',
  },
  escrowBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.brandTint,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  escrowBannerText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interMedium,
    flex: 1,
  },
  primaryCtaBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryCtaBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },

  /* Not Sure / Not Recyclable / Not Collected Yet Shared Styles */
  notSureIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  notCollectedIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  rejectIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  amberPillSelf: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: colors.pendingBg,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  amberPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  redPillSelf: {
    alignSelf: 'center',
    backgroundColor: colors.errorBg,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  redPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
  bluePillSelf: {
    alignSelf: 'center',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  bluePillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.focus,
  },
  rejectTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 6,
  },
  rejectSubhead: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  quickPickSection: {
    marginBottom: 16,
    gap: 10,
  },
  quickPickLabel: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  quickPickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  quickPickTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 2,
  },
  quickPickSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  tipBoxAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.pendingBg,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  tipBoxAmberText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    lineHeight: 18,
    flex: 1,
  },
  rejectReasonsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    ...shadows.card,
  },
  rejectSectionTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 10,
  },
  rejectReasonItem: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 19,
    marginBottom: 8,
  },
  properDisposalCard: {
    backgroundColor: colors.pendingBg,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 24,
  },
  properDisposalTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
    marginBottom: 6,
  },
  properDisposalText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.pendingText,
    lineHeight: 19,
  },
  notifyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 24,
  },
  notifyCardTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: '#1E3A8A',
    marginBottom: 4,
  },
  notifyCardSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: '#1E40AF',
    lineHeight: 17,
  },
  notifyToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#93C5FD',
  },
  notifyToggleBtnDone: {
    backgroundColor: colors.brandTint,
    borderColor: '#86EFAC',
  },
  notifyToggleText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  notifyToggleTextDone: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
});
