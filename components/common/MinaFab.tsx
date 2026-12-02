import React from 'react';
import { TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/theme';

interface Props {
  onPress?: () => void;
}

/** Figma: Design system → 05 · Mina → "Mina / Floating button" (60px, white, 2px green ring). */
export const MinaFab: React.FC<Props> = ({ onPress }) => {
  const router = useRouter();
  return (
    <TouchableOpacity
      style={styles.fab}
      onPress={onPress ?? (() => router.push('/mina' as any))}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Ask Mina"
    >
      <Image
        source={require('../../assets/images/mina-avatar.png')}
        style={styles.avatar}
        resizeMode="cover"
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 88,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F1729',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 60,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
});

export default MinaFab;
