import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, fonts } from '@/theme';

export type PickupStage = 'accepted' | 'on_the_way' | 'arrived' | 'agreed' | 'paid';

interface Props {
  currentStage: PickupStage;
}

const STAGES: { key: PickupStage; label: string }[] = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'on_the_way', label: 'On the way' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'agreed', label: 'Agreed' },
  { key: 'paid', label: 'Paid' },
];

export const PickupStepper: React.FC<Props> = ({ currentStage }) => {
  const currentIndex = STAGES.findIndex((s) => s.key === currentStage);

  return (
    <View style={styles.container}>
      <View style={styles.stepperRow}>
        {STAGES.map((stage, index) => {
          const isCompleted = index < currentIndex;
          const isActive = index === currentIndex;

          return (
            <React.Fragment key={stage.key}>
              {/* Step indicator circle / pill */}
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

              {/* Connector line between steps */}
              {index < STAGES.length - 1 && (
                <View
                  style={[
                    styles.line,
                    index < currentIndex && styles.lineCompleted,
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
    paddingHorizontal: 8,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 46,
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  circleActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  circleCompleted: {
    backgroundColor: colors.action,
    borderColor: colors.action,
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
    textAlign: 'center',
  },
  stageLabelActive: {
    color: colors.ink,
    fontFamily: fonts.interSemiBold,
  },
  stageLabelCompleted: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
    marginTop: -14,
    marginHorizontal: 2,
  },
  lineCompleted: {
    backgroundColor: colors.action,
  },
});
