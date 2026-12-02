import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Home, Recycle, ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

interface Props {
  onSelectRole: (role: 'household' | 'recycler') => void;
}

export const AudienceCards: React.FC<Props> = ({ onSelectRole }) => {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>{t('landing.audience.title')}</Text>

      {/* For Households Card */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => onSelectRole('household')}
        activeOpacity={0.75}
      >
        <View style={styles.iconBoxGreenLight}>
          <Home size={22} color={colors.action} />
        </View>
        <View style={styles.content}>
          <Text style={styles.title}>{t('landing.audience.householdsTitle')}</Text>
          <Text style={styles.sub}>{t('landing.audience.householdsSub')}</Text>
        </View>
        <ChevronRight size={20} color={colors.inkMuted} />
      </TouchableOpacity>

      {/* For Recyclers Card */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => onSelectRole('recycler')}
        activeOpacity={0.75}
      >
        <View style={styles.iconBoxGreenDark}>
          <Recycle size={22} color={colors.onAction} />
        </View>
        <View style={styles.content}>
          <Text style={styles.title}>{t('landing.audience.recyclersTitle')}</Text>
          <Text style={styles.sub}>{t('landing.audience.recyclersSub')}</Text>
        </View>
        <ChevronRight size={20} color={colors.inkMuted} />
      </TouchableOpacity>
    </View>
  );
};

// Figma: S-01 → "Built for everyone".
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 16,
  },
  sectionTitle: {
    ...type.title2,
    color: colors.ink,
    textAlign: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
  },
  iconBoxGreenLight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxGreenDark: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...type.bodyStrong,
    color: colors.ink,
  },
  sub: {
    ...type.small,
    color: colors.inkMuted,
  },
});
