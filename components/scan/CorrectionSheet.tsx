import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
} from 'react-native';
import { X, Sparkles, Tag } from 'lucide-react-native';
import {
  NIGERIAN_WASTE_HEURISTICS,
  submitCustomNigerianLabel,
} from '../../services/wasteAiService';
import { colors, fonts } from '@/theme';

export interface WasteCategory {
  id: string;
  name: string;
  sub: string;
  unitPrice: number;
  unitsPer1Kg: number;
  unitPlural: string;
}

const CATEGORIES: WasteCategory[] = [
  {
    id: 'pet',
    name: 'Clear PET Plastic bottles',
    sub: '50 bottles ≈ 1 kg · Eva, Coke, Pepsi, Bigi bottles',
    unitPrice: 120,
    unitsPer1Kg: 50,
    unitPlural: 'bottles',
  },
  {
    id: 'hdpe',
    name: 'Hard, heavy plastic (HDPE)',
    sub: '17 containers ≈ 1 kg · Hypo, detergent, gallon jugs',
    unitPrice: 105,
    unitsPer1Kg: 17,
    unitPlural: 'containers',
  },
  {
    id: 'cans',
    name: 'Aluminium Cans',
    sub: '67 cans ≈ 1 kg · Maltina, Amstel, soda cans (Gongon)',
    unitPrice: 600,
    unitsPer1Kg: 67,
    unitPlural: 'cans',
  },
  {
    id: 'carton',
    name: 'Cardboard & Paper',
    sub: '8 cartons ≈ 1 kg · Indomie cartons, brown boxes',
    unitPrice: 60,
    unitsPer1Kg: 8,
    unitPlural: 'cartons',
  },
  {
    id: 'sachet',
    name: 'Pure Water Sachets / Nylon (LDPE)',
    sub: '333 sachets ≈ 1 kg · Pure water leather, sachet bags',
    unitPrice: 50,
    unitsPer1Kg: 333,
    unitPlural: 'sachets',
  },
  {
    id: 'glass',
    name: 'Glass Bottles & Jars',
    sub: '4 bottles ≈ 1 kg · Beverage bottles, jars',
    unitPrice: 30,
    unitsPer1Kg: 4,
    unitPlural: 'glass bottles',
  },
];

const POPULAR_NIGERIAN_NAMES = [
  { label: 'Pure water nylon', bucket: 'sachet' },
  { label: 'Eva rubber', bucket: 'pet' },
  { label: 'La Casera bottle', bucket: 'pet' },
  { label: 'Hypo gallon', bucket: 'hdpe' },
  { label: 'Maltina pan / Gongon', bucket: 'cans' },
  { label: 'Indomie carton', bucket: 'carton' },
];

interface Props {
  visible: boolean;
  currentCategory: string;
  currentWeight: number;
  currentCustomName?: string;
  onClose: () => void;
  onApply: (
    selectedCat: WasteCategory,
    weight: number,
    customNigerianName?: string,
    itemCount?: number
  ) => void;
}

export const CorrectionSheet: React.FC<Props> = ({
  visible,
  currentCategory,
  currentWeight,
  currentCustomName = '',
  onClose,
  onApply,
}) => {
  const [selectedId, setSelectedId] = useState<string>(currentCategory || 'pet');
  const [weight, setWeight] = useState<number>(currentWeight || 3.2);
  const [customName, setCustomName] = useState<string>(currentCustomName);

  const activeCat = CATEGORIES.find((c) => c.id === selectedId) || CATEGORIES[0];
  const heuristic = NIGERIAN_WASTE_HEURISTICS[selectedId] || NIGERIAN_WASTE_HEURISTICS.pet;
  const approxItems = Math.max(1, Math.round(weight / heuristic.unitWeightKg));

  const handleApply = () => {
    if (customName.trim()) {
      submitCustomNigerianLabel({
        customName: customName.trim(),
        bucketId: activeCat.id,
        itemCount: approxItems,
      });
    }
    onApply(activeCat, weight, customName.trim() || undefined, approxItems);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Not right? Teach EcoSmart AI</Text>
              <Text style={styles.subtitle}>
                Add the local Nigerian name or adjust the bottle count & material
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.inkMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.contentScroll} showsVerticalScrollIndicator={false}>
            {/* NEW: Custom Nigerian Name Active-Learning Box */}
            <View style={styles.customNameBox}>
              <View style={styles.customNameHeader}>
                <Sparkles size={15} color={colors.action} />
                <Text style={styles.customNameTitle}>
                  Custom Nigerian Name (helps AI learn local terms)
                </Text>
              </View>
              <TextInput
                style={styles.customNameInput}
                placeholder="e.g. Pure water nylon, Eva rubber, Maltina pan, Gongon..."
                placeholderTextColor={colors.disabled}
                value={customName}
                onChangeText={setCustomName}
              />
              <View style={styles.chipsWrap}>
                {POPULAR_NIGERIAN_NAMES.map((chip) => (
                  <TouchableOpacity
                    key={chip.label}
                    style={[
                      styles.nameChip,
                      customName === chip.label && styles.nameChipActive,
                    ]}
                    onPress={() => {
                      setCustomName(chip.label);
                      setSelectedId(chip.bucket);
                    }}
                  >
                    <Tag size={11} color={customName === chip.label ? colors.action : colors.inkMuted} />
                    <Text
                      style={[
                        styles.nameChipText,
                        customName === chip.label && styles.nameChipTextActive,
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Weight & Bottle Count Stepper */}
            <View style={styles.weightSection}>
              <Text style={styles.sectionLabel}>
                Estimated Weight & Unit Count ({activeCat.unitsPer1Kg} {activeCat.unitPlural} = 1 kg)
              </Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() =>
                    setWeight((w) => Math.max(0.04, parseFloat((w - 0.5).toFixed(2))))
                  }
                  activeOpacity={0.7}
                >
                  <Text style={styles.stepperBtnText}>−</Text>
                </TouchableOpacity>

                <View style={styles.stepperValueBox}>
                  <Text style={styles.stepperValueText}>{weight} kg</Text>
                  <Text style={styles.stepperSubtext}>
                    ≈ {approxItems} {activeCat.unitPlural} (₦{Math.round(weight * activeCat.unitPrice)})
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setWeight((w) => parseFloat((w + 0.5).toFixed(2)))}
                  activeOpacity={0.7}
                >
                  <Text style={styles.stepperBtnText}>+</Text>
                </TouchableOpacity>
              </View>

              {/* Quick Bottle Count Presets */}
              <View style={styles.presetRow}>
                {[
                  { label: `2 ${activeCat.unitPlural}`, kg: parseFloat((2 * heuristic.unitWeightKg).toFixed(2)) },
                  { label: `1 kg (${activeCat.unitsPer1Kg})`, kg: 1.0 },
                  { label: `3 kg (${activeCat.unitsPer1Kg * 3})`, kg: 3.0 },
                ].map((p) => (
                  <TouchableOpacity
                    key={p.label}
                    style={[styles.presetBtn, weight === p.kg && styles.presetBtnActive]}
                    onPress={() => setWeight(p.kg)}
                  >
                    <Text
                      style={[
                        styles.presetBtnText,
                        weight === p.kg && styles.presetBtnTextActive,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Material Categories */}
            <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Base Material Category</Text>
            <View style={styles.catList}>
              {CATEGORIES.map((cat) => {
                const isSelected = selectedId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.catCard, isSelected && styles.catCardSelected]}
                    onPress={() => setSelectedId(cat.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.catLeft}>
                      <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.catName, isSelected && styles.catNameSelected]}>
                          {cat.name}
                        </Text>
                        <Text style={styles.catSub}>{cat.sub}</Text>
                      </View>
                    </View>
                    <Text style={styles.catRate}>₦{cat.unitPrice}/kg</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Action Button */}
          <TouchableOpacity
            style={styles.applyBtn}
            onPress={handleApply}
            activeOpacity={0.8}
          >
            <Text style={styles.applyBtnText}>
              {customName.trim() ? `Save "${customName.trim()}" & update` : 'Update item'}
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: '88%',
  },
  handle: {
    width: 44,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentScroll: {
    marginBottom: 14,
  },
  customNameBox: {
    backgroundColor: colors.brandWash,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.brandTint,
    padding: 12,
    marginBottom: 14,
  },
  customNameHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  customNameTitle: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.brandDeep,
  },
  customNameInput: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.ink,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  nameChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 16,
  },
  nameChipActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.action,
  },
  nameChipText: {
    fontSize: 11,
    color: colors.inkMuted,
    fontFamily: fonts.interSemiBold,
  },
  nameChipTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  weightSection: {
    backgroundColor: colors.surfaceSunken,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  stepperValueBox: {
    alignItems: 'center',
  },
  stepperValueText: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  stepperSubtext: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    marginTop: 2,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  presetBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  presetBtnActive: {
    backgroundColor: colors.brandTint,
    borderColor: colors.action,
  },
  presetBtnText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  presetBtnTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  catList: {
    gap: 8,
  },
  catCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  catCardSelected: {
    borderColor: colors.action,
    backgroundColor: colors.brandWash,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.disabled,
    alignItems: 'center',
    justifyContent: 'center',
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
  catName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  catNameSelected: {
    color: colors.brandDeep,
  },
  catSub: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  catRate: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    marginLeft: 8,
  },
  applyBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 999,
    alignItems: 'center',
  },
  applyBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
});
