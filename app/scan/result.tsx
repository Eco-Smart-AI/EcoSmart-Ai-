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
import { useRouter, useLocalSearchParams } from 'expo-router';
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
  XCircle,
  Package,
  Keyboard,
  Trash2,
  Flame,
  Droplet,
  Box,
  Milk,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { CorrectionSheet, WasteCategory } from '../../components/scan/CorrectionSheet';
import { colors, fonts, shadows, type, radius } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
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


/* ── Shared pieces for the four result screens (Figma G-S03 – G-S06) ── */
type Tone = 'success' | 'pending' | 'error' | 'neutral';
const TONES: Record<Tone, { text: string; bg: string }> = {
  success: { text: colors.brandDeep, bg: colors.brandTint },
  pending: { text: '#B54708', bg: '#FFFAEB' },
  error: { text: '#B42318', bg: '#FEF3F2' },
  neutral: { text: '#364152', bg: '#EEF2F6' },
};
const TONE_ICON: Record<Tone, React.ElementType> = {
  success: CheckCircle2,
  pending: HelpCircle,
  error: XCircle,
  neutral: Clock,
};

const ResultCard: React.FC<{
  tone: Tone;
  badge: string;
  name: string;
  sub: string;
  photo?: any;
  placeholderIcon?: React.ReactNode;
  onChange: () => void;
}> = ({ tone, badge, name, sub, photo, placeholderIcon, onChange }) => {
  const Icon = TONE_ICON[tone];
  return (
    <View style={styles.g03ResultCard}>
      <View style={[styles.g03Photo, !photo && styles.g03PhotoPlaceholder]}>
        {photo ? (
          <Image source={photo} style={styles.g03PhotoImage} resizeMode="cover" />
        ) : (
          placeholderIcon
        )}
        <View style={styles.g03VerdictBadge}>
          <Icon size={16} color={TONES[tone].text} />
          <Text style={[styles.g03VerdictBadgeText, { color: TONES[tone].text }]}>{badge}</Text>
        </View>
      </View>
      <View style={styles.g03ItemRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.g03ItemName}>{name}</Text>
          <Text style={styles.g03ItemSub}>{sub}</Text>
        </View>
        <TouchableOpacity onPress={onChange} activeOpacity={0.7}>
          <Text style={styles.g03ChangeLink}>Not right? Change it</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const VerdictBanner: React.FC<{ tone: Tone; title: string; sub: string }> = ({ tone, title, sub }) => {
  const Icon = TONE_ICON[tone];
  return (
    <View style={[styles.g03Banner, { backgroundColor: TONES[tone].bg }]}>
      <View style={styles.g03BannerIcon}>
        <Icon size={20} color={TONES[tone].text} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.g03BannerTitle, { color: TONES[tone].text }]}>{title}</Text>
        <Text style={styles.g03BannerSub}>{sub}</Text>
      </View>
    </View>
  );
};

const TipList: React.FC<{ tone: Tone; title: string; rows: { icon: React.ReactNode; text: string }[] }> = ({
  tone,
  title,
  rows,
}) => (
  <View style={styles.g03Card}>
    <Text style={styles.g03CardTitle}>{title}</Text>
    {rows.map((r) => (
      <View key={r.text} style={styles.g05Row}>
        <View style={[styles.g05RowIcon, { backgroundColor: TONES[tone].bg }]}>{r.icon}</View>
        <Text style={styles.g05RowText}>{r.text}</Text>
      </View>
    ))}
  </View>
);

const GUESS_OPTIONS = [
  { id: 'pet', materialId: 'pet', title: 'PET bottle', name: 'PET bottles', sub: 'Clear water or soft-drink bottle', best: true },
  { id: 'hdpe', materialId: 'hdpe', title: 'HDPE bottle', name: 'HDPE bottles', sub: 'Thick, milky bottle (oil, bleach)', best: false },
  { id: 'glass', materialId: 'glass', title: 'Glass bottle', name: 'Glass bottles', sub: 'Hard, heavy bottle', best: false },
];

export default function ScanResultScreen() {
  const router = useRouter();

  // 4 Set-D Result Modes: Recyclable, Not sure, Not recyclable, Not collected yet
  const params = useLocalSearchParams<{ mode?: string }>();
  const initialMode: ScanResultMode = (['recyclable', 'not_sure', 'not_recyclable', 'not_collected_yet'] as const).includes(
    params.mode as ScanResultMode
  )
    ? (params.mode as ScanResultMode)
    : 'recyclable';
  const [resultMode, setResultMode] = useState<ScanResultMode>(initialMode);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [notifySubscribed, setNotifySubscribed] = useState(false);
  const [guess, setGuess] = useState('pet');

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
      {SHOW_DEMO_TOOLS && (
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
      )}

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

        {/* G-S04 · Result · Not sure (low confidence) */}
        {resultMode === 'not_sure' && (
          <View style={styles.g03Content}>
            <ResultCard
              tone="pending"
              badge="Not sure"
              name="Plastic bottle?"
              sub="From your photo"
              photo={require('../../assets/images/scan-result-bottle.jpg')}
              onChange={() => setSheetVisible(true)}
            />
            <VerdictBanner
              tone="pending"
              title="We're not sure what this is"
              sub="Pick the right one below, or take a clearer photo."
            />
            <View style={styles.g03Card}>
              <Text style={styles.g03CardTitle}>Is it one of these?</Text>
              {GUESS_OPTIONS.map((opt) => {
                const selected = guess === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.g04Option, selected && styles.g04OptionSelected]}
                    onPress={() => setGuess(opt.id)}
                    activeOpacity={0.8}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                  >
                    <View style={[styles.g04Radio, selected && styles.g04RadioSelected]}>
                      {selected && <Check size={14} color={colors.onAction} strokeWidth={3} />}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.g03CardTitle}>{opt.title}</Text>
                      <Text style={styles.g03ItemSub}>{opt.sub}</Text>
                    </View>
                    {opt.best && (
                      <View style={styles.g04Tag}>
                        <Text style={styles.g04TagText}>Best match</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity onPress={() => setSheetVisible(true)} activeOpacity={0.7}>
                <Text style={styles.g03ChangeLink}>None of these</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.g04MinaRow}
              onPress={() => router.push('/mina' as any)}
              activeOpacity={0.8}
            >
              <Image source={require('../../assets/images/mina-avatar.png')} style={styles.g04MinaAvatar} />
              <Text style={styles.g04MinaText}>Not sure what it is?</Text>
              <Text style={styles.g04MinaLink}>Ask Mina →</Text>
            </TouchableOpacity>
            <View style={{ gap: 8 }}>
              <TouchableOpacity
                style={styles.g03PrimaryBtn}
                onPress={() => {
                  const opt = GUESS_OPTIONS.find((o) => o.id === guess)!;
                  setMaterial((prev) => ({ ...prev, id: opt.materialId, title: opt.title, name: opt.name }));
                  setResultMode('recyclable');
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.g03PrimaryBtnText}>
                  Yes, it's {/^[AEIOU]/i.test(GUESS_OPTIONS.find((o) => o.id === guess)!.title) ? 'an' : 'a'}{' '}
                  {GUESS_OPTIONS.find((o) => o.id === guess)!.title}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.g04SecondaryBtn} onPress={() => router.push('/scan')} activeOpacity={0.85}>
                <Text style={styles.g04SecondaryBtnText}>Take a clearer photo</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* G-S05 · Result · Not recyclable */}
        {resultMode === 'not_recyclable' && (
          <View style={styles.g03Content}>
            <ResultCard
              tone="error"
              badge="Not recyclable"
              name="Snack wrapper"
              sub="Plastic and foil layers"
              placeholderIcon={<Package size={56} color={colors.inkMuted} />}
              onChange={() => setSheetVisible(true)}
            />
            <VerdictBanner tone="error" title="No one can buy or collect this" sub="Put it with your general waste." />
            <TipList
              tone="error"
              title="How to throw it away"
              rows={[
                { icon: <Trash2 size={20} color={TONES.error.text} />, text: 'Put it in a covered general-waste bin.' },
                { icon: <Flame size={20} color={TONES.error.text} />, text: "Don't burn it. The smoke is harmful." },
                { icon: <Droplet size={20} color={TONES.error.text} />, text: 'Keep it out of drains and recycling bags.' },
              ]}
            />
            <View style={{ gap: 8 }}>
              <TouchableOpacity style={styles.g03PrimaryBtn} onPress={() => router.push('/scan')} activeOpacity={0.85}>
                <Text style={styles.g03PrimaryBtnText}>Scan another item</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.g03TertiaryBtn} onPress={() => router.push('/home' as any)} activeOpacity={0.7}>
                <Text style={styles.g03TertiaryBtnText}>Back to home</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* G-S06 · Result · Not collected yet (pilot) */}
        {resultMode === 'not_collected_yet' && (
          <View style={styles.g03Content}>
            <ResultCard
              tone="neutral"
              badge="Not collected yet"
              name="Computer keyboard"
              sub="Electronic waste (e-waste)"
              placeholderIcon={<Keyboard size={56} color={colors.inkMuted} />}
              onChange={() => setSheetVisible(true)}
            />
            <VerdictBanner
              tone="neutral"
              title="We don't collect this in Kubwa yet"
              sub="It can be recycled. We'll tell you when pickups start."
            />
            <TipList
              tone="neutral"
              title="Keep it safe for now"
              rows={[
                { icon: <Box size={20} color={TONES.neutral.text} />, text: 'Store it in a dry place.' },
                { icon: <Flame size={20} color={TONES.neutral.text} />, text: "Don't burn it or break it open." },
                { icon: <Milk size={20} color={TONES.neutral.text} />, text: 'Keep it apart from bottles and cans.' },
              ]}
            />
            <View style={{ gap: 8 }}>
              <TouchableOpacity
                style={[styles.g03PrimaryBtn, notifySubscribed && styles.g06PrimaryBtnDone]}
                onPress={() => setNotifySubscribed(!notifySubscribed)}
                activeOpacity={0.85}
              >
                <Text style={styles.g03PrimaryBtnText}>
                  {notifySubscribed ? "We'll tell you when it's collected ✓" : "Tell me when it's collected"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.g04SecondaryBtn} onPress={() => router.push('/scan')} activeOpacity={0.85}>
                <Text style={styles.g04SecondaryBtnText}>Scan another item</Text>
              </TouchableOpacity>
            </View>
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
  g03PhotoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  g04Option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  g04OptionSelected: { borderWidth: 2, borderColor: colors.action, backgroundColor: colors.brandWash },
  g04Radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.disabled,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  g04RadioSelected: { borderWidth: 0, backgroundColor: colors.action },
  g04Tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.brandTint },
  g04TagText: { ...type.caption, color: colors.brandDeep },
  g04MinaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 14,
    backgroundColor: colors.brandWash,
  },
  g04MinaAvatar: { width: 36, height: 36, borderRadius: 18 },
  g04MinaText: { flex: 1, fontFamily: fonts.interRegular, fontSize: 14, color: colors.ink },
  g04MinaLink: { fontFamily: fonts.interSemiBold, fontSize: 14, color: colors.action },
  g04SecondaryBtn: {
    height: 52,
    paddingHorizontal: 24,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.action,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  g04SecondaryBtnText: { ...type.button, color: colors.action },
  g05Row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  g05RowIcon: { width: 40, height: 40, borderRadius: radius.input, alignItems: 'center', justifyContent: 'center' },
  g05RowText: { ...type.body, color: colors.ink, flex: 1 },
  g06PrimaryBtnDone: { backgroundColor: colors.brandDeep },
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
