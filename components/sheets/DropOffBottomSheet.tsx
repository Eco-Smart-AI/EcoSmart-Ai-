import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { MapPin, Package, X, Check, Clock, Calendar } from 'lucide-react-native';
import { Recycler } from '../../types/recycler';
import { colors, fonts } from '@/theme';

interface Props {
  visible: boolean;
  recycler: Recycler;
  onClose: () => void;
  onSubmit: (data: { day: string; timeSlot: string }) => void;
  weightKg?: number;
}

export const DropOffBottomSheet: React.FC<Props> = ({
  visible,
  recycler,
  onClose,
  onSubmit,
  weightKg = 3,
}) => {
  const [selectedDay, setSelectedDay] = useState<'today' | 'tomorrow' | 'pick_day'>('today');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<'morning' | 'afternoon' | 'evening'>('morning');
  const [submitted, setSubmitted] = useState(false);

  const estimatedPay = Math.round(recycler.rates.pet * weightKg);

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
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>Drop off at {recycler.name}</Text>
              <Text style={styles.sheetSub}>
                Tell them when you're coming. They accept, then you take your bottles to the yard.
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.inkMuted} />
            </TouchableOpacity>
          </View>

          {/* Recycler summary box */}
          <View style={styles.yardInfoCard}>
            <View style={styles.yardInfoRow}>
              <Package size={16} color={colors.action} />
              <Text style={styles.itemBold}>PET bottles · ~{weightKg} kg</Text>
              <Text style={styles.itemPayout}>
                ₦{recycler.rates.pet}/kg · about ₦{estimatedPay}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.yardInfoRow}>
              <MapPin size={16} color={colors.inkMuted} />
              <View style={{ flex: 1 }}>
                <Text style={styles.yardAddress}>{recycler.address}</Text>
                <Text style={styles.yardHours}>
                  Mon – Sat 6am – 6pm · {recycler.distanceKm} km away
                </Text>
              </View>
            </View>
          </View>

          {/* When will you come? */}
          <Text style={styles.sectionLabel}>When will you come?</Text>
          <View style={styles.optionsRow}>
            {(['today', 'tomorrow', 'pick_day'] as const).map((day) => {
              const label =
                day === 'today'
                  ? 'Today'
                  : day === 'tomorrow'
                  ? 'Tomorrow'
                  : 'Pick a day';
              const isSelected = selectedDay === day;
              return (
                <TouchableOpacity
                  key={day}
                  style={[styles.dayBtn, isSelected && styles.dayBtnActive]}
                  onPress={() => setSelectedDay(day)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayBtnText,
                      isSelected && styles.dayBtnTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* What time? */}
          <Text style={styles.sectionLabel}>What time?</Text>
          <View style={styles.optionsRow}>
            {(['morning', 'afternoon', 'evening'] as const).map((slot) => {
              const label =
                slot === 'morning'
                  ? 'Morning'
                  : slot === 'afternoon'
                  ? 'Afternoon'
                  : 'Evening';
              const isSelected = selectedTimeSlot === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  style={[styles.slotBtn, isSelected && styles.slotBtnActive]}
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

          {/* Payout guarantee note */}
          <View style={styles.guaranteeBox}>
            <Clock size={13} color={colors.action} />
            <Text style={styles.guaranteeText}>
              When they accept, they set aside about ₦{estimatedPay} for you. You're paid at the yard after they weigh it and you give your code.
            </Text>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.actionBtn, submitted && styles.actionBtnSuccess]}
            onPress={handleSubmit}
            disabled={submitted}
            activeOpacity={0.85}
          >
            {submitted ? (
              <View style={styles.btnRow}>
                <Check size={18} color={colors.onAction} strokeWidth={3} />
                <Text style={styles.actionBtnText}>Drop-off request booked!</Text>
              </View>
            ) : (
              <Text style={styles.actionBtnText}>Send drop-off request</Text>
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
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  sheetSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  closeBtn: {
    padding: 4,
  },
  yardInfoCard: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  yardInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemBold: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  itemPayout: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    marginLeft: 'auto',
  },
  yardAddress: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  yardHours: {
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
  dayBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  dayBtnActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  dayBtnText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  dayBtnTextActive: {
    color: colors.onAction,
  },
  slotBtn: {
    flex: 1,
    paddingVertical: 10,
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
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  slotBtnTextActive: {
    color: colors.onAction,
  },
  guaranteeBox: {
    backgroundColor: colors.brandWash,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.brandTint,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 18,
  },
  guaranteeText: {
    fontSize: 11.5,
    fontFamily: fonts.interRegular,
    color: colors.action,
    flex: 1,
    lineHeight: 16,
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
