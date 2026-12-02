import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { Sparkles, MapPin, Package, X, Check, Clock } from 'lucide-react-native';
import { colors, fonts } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: { day: string; timeSlot: string }) => void;
  weightKg?: number;
  itemType?: string;
  address?: string;
}

export const AutoMatchBottomSheet: React.FC<Props> = ({
  visible,
  onClose,
  onSubmit,
  weightKg = 3,
  itemType = 'PET bottles',
  address = '12 Byazhin Road, Kubwa',
}) => {
  const [selectedDay, setSelectedDay] = useState<'today' | 'tomorrow'>('today');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onSubmit({ day: selectedDay, timeSlot: selectedTimeSlot });
      onClose();
    }, 1200);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          {/* Header Drag Handle */}
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <View style={styles.iconWithTitle}>
              <View style={styles.sparkleIconBox}>
                <Sparkles size={18} color={colors.action} />
              </View>
              <Text style={styles.sheetTitle}>Let EcoSmart match me</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.inkMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sheetDesc}>
            We send your request to nearby recyclers who pick up about {weightKg} kg. The first one to accept takes it.
          </Text>

          {/* Details Pill Box */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Package size={16} color={colors.action} />
              <Text style={styles.summaryTextBold}>
                {itemType} · ~{weightKg} kg
              </Text>
              <Text style={styles.summaryTag}>From your scan</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <MapPin size={16} color={colors.inkMuted} />
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTextBold}>Home · {address}</Text>
                <Text style={styles.summarySub}>
                  Landmark: opposite the pharmacy, blue gate
                </Text>
              </View>
            </View>
          </View>

          {/* When can they come? */}
          <Text style={styles.sectionLabel}>When can they come?</Text>
          <View style={styles.optionsRow}>
            <TouchableOpacity
              style={[
                styles.optionBtn,
                selectedDay === 'today' && styles.optionBtnActive,
              ]}
              onPress={() => setSelectedDay('today')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.optionBtnText,
                  selectedDay === 'today' && styles.optionBtnTextActive,
                ]}
              >
                Today
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionBtn,
                selectedDay === 'tomorrow' && styles.optionBtnActive,
              ]}
              onPress={() => setSelectedDay('tomorrow')}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.optionBtnText,
                  selectedDay === 'tomorrow' && styles.optionBtnTextActive,
                ]}
              >
                Tomorrow
              </Text>
            </TouchableOpacity>
          </View>

          {/* What time? */}
          <Text style={styles.sectionLabel}>What time?</Text>
          <View style={styles.optionsRow}>
            {(['morning', 'afternoon', 'evening'] as const).map((slot) => {
              const label =
                slot === 'morning'
                  ? 'Morning (8am-12pm)'
                  : slot === 'afternoon'
                  ? 'Afternoon (12-4pm)'
                  : 'Evening (4-6pm)';
              const isSelected = selectedTimeSlot === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  style={[
                    styles.slotBtn,
                    isSelected && styles.slotBtnActive,
                  ]}
                  onPress={() => setSelectedTimeSlot(slot)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.slotBtnText,
                      isSelected && styles.slotBtnTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.footnoteRow}>
            <Clock size={13} color={colors.inkMuted} />
            <Text style={styles.footnoteText}>
              Pickup only. We'll notify you who accepts, their rate and when they're coming.
            </Text>
          </View>

          {/* Send Match Request Button */}
          <TouchableOpacity
            style={[styles.actionBtn, submitted && styles.actionBtnSuccess]}
            onPress={handleSubmit}
            disabled={submitted}
            activeOpacity={0.85}
          >
            {submitted ? (
              <View style={styles.btnRow}>
                <Check size={18} color={colors.onAction} strokeWidth={3} />
                <Text style={styles.actionBtnText}>Broadcast sent to 4 recyclers!</Text>
              </View>
            ) : (
              <Text style={styles.actionBtnText}>Send match request</Text>
            )}
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    maxHeight: '90%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconWithTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  closeBtn: {
    padding: 6,
  },
  sheetDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  summaryTextBold: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  summaryTag: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.action,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 'auto',
  },
  summarySub: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 10,
  },
  sectionLabel: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 8,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  optionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  optionBtnActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  optionBtnText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  optionBtnTextActive: {
    color: colors.onAction,
  },
  slotBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  slotBtnActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  slotBtnText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    textAlign: 'center',
  },
  slotBtnTextActive: {
    color: colors.onAction,
  },
  footnoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 18,
  },
  footnoteText: {
    fontSize: 11.5,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
    lineHeight: 15,
  },
  actionBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnSuccess: {
    backgroundColor: colors.action,
  },
  actionBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
