import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
} from 'react-native';
import { Check, Minus, Plus } from 'lucide-react-native';
import { colors, fonts } from '@/theme';
import { MATERIALS, useMarketRates, itemsForKg } from '@/utils/materials';

interface Props {
  visible: boolean;
  materialId: string;
  kg: number;
  onClose: () => void;
  onDone: (materialId: string, kg: number) => void;
  title?: string;
  doneLabel?: string;
}

/** "What are you recycling?" — pick one material and roughly how much. */
export const MaterialPickerSheet: React.FC<Props> = ({
  visible,
  materialId,
  kg,
  onClose,
  onDone,
  title = 'What are you recycling?',
  doneLabel = 'Done',
}) => {
  const market = useMarketRates();
  const [picked, setPicked] = useState(materialId);
  const [weight, setWeight] = useState(String(kg));

  useEffect(() => {
    if (visible) {
      setPicked(materialId);
      setWeight(String(kg));
    }
  }, [visible, materialId, kg]);

  const kgNum = Math.max(0, Number(weight.replace(',', '.')) || 0);
  const step = (d: number) => setWeight(String(Math.max(0.5, Math.round((kgNum + d) * 2) / 2)));
  const r = market[picked];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>Pick the main material. You can add notes for the recycler later.</Text>

          <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={styles.grid}>
            {MATERIALS.map((m) => {
              const active = m.id === picked;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.tile, active && styles.tileActive]}
                  onPress={() => setPicked(m.id)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  {active && (
                    <View style={styles.badge}>
                      <Check size={10} color={colors.onAction} strokeWidth={3} />
                    </View>
                  )}
                  <Text style={[styles.tileTitle, active && styles.tileTitleActive]}>{m.title}</Text>
                  <Text style={styles.tileSub} numberOfLines={2}>
                    {m.sub}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>About how much?</Text>
          <View style={styles.weightRow}>
            <TouchableOpacity style={styles.stepBtn} onPress={() => step(-0.5)} accessibilityLabel="Less">
              <Minus size={18} color={colors.ink} />
            </TouchableOpacity>
            <View style={styles.weightBox}>
              <TextInput
                style={styles.weightInput}
                value={weight}
                onChangeText={(t) => setWeight(t.replace(/[^0-9.,]/g, ''))}
                keyboardType="decimal-pad"
              />
              <Text style={styles.kg}>kg</Text>
            </View>
            <TouchableOpacity style={styles.stepBtn} onPress={() => step(0.5)} accessibilityLabel="More">
              <Plus size={18} color={colors.ink} />
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>
            {kgNum > 0 && itemsForKg(picked, kgNum) ? `${kgNum} kg is ${itemsForKg(picked, kgNum)}.\n` : ''}
            {'A guess is fine — the recycler weighs it in front of you.'}
            {r ? `\nMarket price: ₦${r.min}–₦${r.max} per kg.` : ''}
          </Text>

          <TouchableOpacity
            style={[styles.done, kgNum <= 0 && { opacity: 0.5 }]}
            disabled={kgNum <= 0}
            onPress={() => onDone(picked, Math.round(kgNum * 10) / 10)}
            activeOpacity={0.85}
          >
            <Text style={styles.doneText}>{doneLabel}</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  handle: {
    width: 44,
    height: 5,
    backgroundColor: colors.border,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontFamily: fonts.manropeBold, color: colors.ink, marginBottom: 4 },
  sub: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 4 },
  tile: {
    width: '31.5%',
    minHeight: 72,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
    backgroundColor: colors.surface,
  },
  tileActive: { borderColor: colors.action, borderWidth: 2, padding: 9, backgroundColor: colors.brandWash },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: { fontSize: 13, fontFamily: fonts.interSemiBold, color: colors.ink, marginBottom: 2, paddingRight: 14 },
  tileTitleActive: { color: colors.action },
  tileSub: { fontSize: 11, fontFamily: fonts.interRegular, color: colors.inkMuted, lineHeight: 14 },
  label: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.ink, marginTop: 16, marginBottom: 8 },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weightBox: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  weightInput: { flex: 1, fontSize: 18, fontFamily: fonts.interSemiBold, color: colors.ink, minWidth: 0 },
  kg: { fontSize: 15, fontFamily: fonts.interMedium, color: colors.inkMuted },
  hint: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 8, lineHeight: 17 },
  done: {
    marginTop: 18,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.onAction },
});
