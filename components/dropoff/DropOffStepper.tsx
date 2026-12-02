import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, fonts } from '@/theme';

export type DropOffStage = 'accepted' | 'on_my_way' | 'at_yard' | 'paid';

interface Props {
  currentStage: DropOffStage;
}

const STAGES: { key: DropOffStage; label: string }[] = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_my_way', label: 'On my way' },
  { key: 'at_yard', label: 'At the yard' },
  { key: 'paid', label: 'Paid' },
];

export const DropOffStepper: React.FC<Props> = ({ currentStage }) => {
  const currentIndex = STAGES.findIndex((s) => s.key === currentStage);

  return (
    <View style={styles.container}>
      <View style={styles.stepperRow}>
        {STAGES.map((stage, index) => {
          const isCompleted = index < currentIndex;
          const isActive = index === currentIndex;

          return (
            <React.Fragment key={stage.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.circle,
                    isCompleted && styles.circleCompleted,
                    isActive && styles.circleActive,
                  ]}
                >
                  {isCompleted ? (
                    <Check size={12} color={colors.onAction} strokeWidth={3} />
                  ) : (
                    <Text
                      style={[
                        styles.circleNumber,
                        isActive && styles.circleNumberActive,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>

                <Text
                  style={[
                    styles.stageLabel,
                    isCompleted && styles.stageLabelCompleted,
                    isActive && styles.stageLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {stage.label}
                </Text>
              </View>

              {index < STAGES.length - 1 && (
                <View
                  style={[
                    styles.connectingLine,
                    index < currentIndex && styles.connectingLineCompleted,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    zIndex: 2,
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  circleActive: {
    backgroundColor: colors.action,
    borderWidth: 2,
    borderColor: '#C7E4B2',
  },
  circleCompleted: {
    backgroundColor: colors.action,
  },
  circleNumber: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  circleNumberActive: {
    color: colors.onAction,
  },
  stageLabel: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.disabled,
  },
  stageLabelActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  stageLabelCompleted: {
    color: colors.ink,
    fontFamily: fonts.interSemiBold,
  },
  connectingLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
    marginHorizontal: 4,
    marginBottom: 16,
  },
  connectingLineCompleted: {
    backgroundColor: colors.action,
  },
});
