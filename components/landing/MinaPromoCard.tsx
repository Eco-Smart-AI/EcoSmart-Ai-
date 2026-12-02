import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, type, radius } from '@/theme';

interface Props {
  onPressMina?: () => void;
}

export const MinaPromoCard: React.FC<Props> = ({ onPressMina }) => {
  const { t } = useTranslation();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPressMina}
      activeOpacity={0.85}
    >
      {/* 3D Mina Avatar */}
      <View style={styles.avatarWrapper}>
        <Image
          source={require('../../assets/images/mina-avatar.png')}
          style={styles.avatarImage}
          resizeMode="cover"
        />
      </View>

      {/* Description */}
      <View style={styles.content}>
        <Text style={styles.tag}>{t('landing.mina.tag')}</Text>
        <Text style={styles.title}>{t('landing.mina.title')}</Text>
        <Text style={styles.desc}>{t('landing.mina.desc')}</Text>
      </View>
    </TouchableOpacity>
  );
};

// Figma: S-01 → "Ask Mina" card (tint, radius 20, image 120×112).
const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 28,
    backgroundColor: colors.brandTint,
    borderRadius: 20,
  },
  avatarWrapper: {
    width: 120,
    height: 112,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    gap: 6,
  },
  tag: {
    ...type.caption,
    color: colors.brandDeep,
  },
  title: {
    ...type.title3,
    color: colors.ink,
  },
  desc: {
    ...type.small,
    color: colors.inkMuted,
  },
});
