import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import { AlertTriangle, X, Check, MessageSquare, PhoneCall, Scale } from 'lucide-react-native';
import { colors, fonts } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmitIssue: (issue: string) => void;
}

export const DisputeSheet: React.FC<Props> = ({
  visible,
  onClose,
  onSubmitIssue,
}) => {
  const [selectedIssue, setSelectedIssue] = useState<string>('');

  const ISSUES = [
    'The scale reading does not match my bottles',
    'Driver offered a lower rate than agreed',
    'Driver did not bring an electronic scale',
    'Driver requested cash payment outside EcoSmart',
    'Other issue',
  ];

  const handleSend = () => {
    if (!selectedIssue) return;
    onSubmitIssue(selectedIssue);
    onClose();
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
            <View style={styles.iconWithTitle}>
              <View style={styles.iconCircle}>
                <AlertTriangle size={18} color={colors.pendingText} />
              </View>
              <Text style={styles.title}>Something's wrong</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.inkMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.desc}>
            Tell us what happened. Your money is protected in EcoSmart Escrow until you are satisfied.
          </Text>

          {/* Options */}
          <View style={styles.optionsList}>
            {ISSUES.map((issue) => {
              const isSelected = selectedIssue === issue;
              return (
                <TouchableOpacity
                  key={issue}
                  style={[styles.issueItem, isSelected && styles.issueItemActive]}
                  onPress={() => setSelectedIssue(issue)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && styles.radioCircleActive,
                    ]}
                  >
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                  <Text
                    style={[
                      styles.issueText,
                      isSelected && styles.issueTextActive,
                    ]}
                  >
                    {issue}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, !selectedIssue && styles.submitBtnDisabled]}
            onPress={handleSend}
            disabled={!selectedIssue}
            activeOpacity={0.85}
          >
            <Text style={styles.submitBtnText}>Submit report</Text>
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
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  closeBtn: {
    padding: 6,
  },
  desc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
    marginBottom: 20,
  },
  issueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  issueItemActive: {
    borderColor: colors.action,
    backgroundColor: colors.brandWash,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: colors.action,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.action,
  },
  issueText: {
    fontSize: 13,
    color: colors.neutralText,
    flex: 1,
    fontFamily: fonts.interMedium,
  },
  issueTextActive: {
    color: colors.ink,
    fontFamily: fonts.interSemiBold,
  },
  submitBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: colors.disabled,
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
});
