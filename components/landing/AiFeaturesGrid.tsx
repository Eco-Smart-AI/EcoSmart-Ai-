import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Scan, Sparkles, Banknote, MapPin, Calendar, MessageSquare } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

export const AiFeaturesGrid: React.FC = () => {
  const { t } = useTranslation();

  const features = [
    { key: 'wasteId', label: t('landing.aiFeatures.wasteId'), icon: <Scan size={16} color={colors.action} /> },
    { key: 'materialType', label: t('landing.aiFeatures.materialType'), icon: <Sparkles size={16} color={colors.action} /> },
    { key: 'valueEstimate', label: t('landing.aiFeatures.valueEstimate'), icon: <Banknote size={16} color={colors.action} /> },
    { key: 'recyclerMatch', label: t('landing.aiFeatures.recyclerMatch'), icon: <MapPin size={16} color={colors.action} /> },
    { key: 'pickupScheduling', label: t('landing.aiFeatures.pickupScheduling'), icon: <Calendar size={16} color={colors.action} /> },
    { key: 'aiAssistant', label: t('landing.aiFeatures.aiAssistant'), icon: <MessageSquare size={16} color={colors.action} /> },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>{t('landing.aiFeatures.title')}</Text>
      <View style={styles.grid}>
        {features.map((item) => (
          <View key={item.key} style={styles.chip}>
            <View style={styles.iconBox}>{item.icon}</View>
            <Text style={styles.label}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// Figma: S-01 → "Powered by AI" (2 columns, gap 12).
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 28,
    gap: 12,
  },
  sectionTitle: {
    ...type.title2,
    color: colors.ink,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  chip: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: radius.tile,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...type.bodyStrong,
    color: colors.ink,
    flex: 1,
  },
});
