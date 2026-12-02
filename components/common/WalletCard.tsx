import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Wallet, Lock, Check, ArrowUp } from 'lucide-react-native';
import { colors, fonts, type, radius, shadows } from '@/theme';

export interface WalletStat {
  label: string;
  value: string;
  detail?: string;
  /** "Set aside" / "On hold" money: lock icon + marigold amount (only allowed on brand-deep). */
  held?: boolean;
}

interface Props {
  title?: string;
  verified?: boolean;
  balanceLabel: string;
  balance: string;
  stats: [WalletStat, WalletStat];
  /** Optional white "Cash out" pill inside the card (household Home). */
  actionLabel?: string;
  onAction?: () => void;
  onPress?: () => void;
  style?: ViewStyle;
}

/**
 * Figma: Design system → 04 · Money → "WalletCard" (+ "WalletCard · Household").
 * Deep-green gradient, 5px white border at 40%, two decor circles, raised shadow.
 */
export const WalletCard: React.FC<Props> = ({
  title = 'EcoSmart wallet',
  verified,
  balanceLabel,
  balance,
  stats,
  actionLabel,
  onAction,
  onPress,
  style,
}) => {
  const Container: React.ElementType = onPress ? TouchableOpacity : View;
  return (
    <Container
      style={[styles.card, style]}
      {...(onPress ? { onPress, activeOpacity: 0.9 } : {})}
    >
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          {/* ~120° in Figma: top-left deep green → bottom-right lighter green */}
          <LinearGradient id="walletGradient" x1="0" y1="0.15" x2="1" y2="0.85">
            <Stop offset="0" stopColor="#1A6638" />
            <Stop offset="0.74" stopColor="#308045" />
            <Stop offset="1" stopColor="#308045" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#walletGradient)" />
      </Svg>
      <View style={[styles.decor, styles.decorLarge]} pointerEvents="none" />
      <View style={[styles.decor, styles.decorSmall]} pointerEvents="none" />

      <View style={styles.header}>
        <Wallet size={18} color={colors.onDeep} />
        <Text style={styles.title}>{title}</Text>
        {verified && (
          <View style={styles.verified}>
            <Check size={12} color={colors.onDeep} strokeWidth={3} />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        )}
      </View>

      <View style={styles.balanceBlock}>
        <Text style={styles.balanceLabel}>{balanceLabel}</Text>
        <Text style={styles.balance}>{balance}</Text>
      </View>

      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <View style={styles.statLabelRow}>
              {s.held && <Lock size={14} color="rgba(255,255,255,0.92)" />}
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
            <Text style={[styles.statValue, s.held && { color: colors.accent }]}>{s.value}</Text>
            {!!s.detail && <Text style={styles.statDetail}>{s.detail}</Text>}
          </View>
        ))}
      </View>

      {!!actionLabel && (
        <TouchableOpacity
          style={styles.action}
          onPress={onAction}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <ArrowUp size={18} color={colors.action} />
          <Text style={styles.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    gap: 18,
    paddingTop: 18,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderRadius: radius.sheet,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
    backgroundColor: '#1A6638',
    ...shadows.raised,
  },
  decor: { position: 'absolute', backgroundColor: '#FFFFFF' },
  decorLarge: { width: 180, height: 180, borderRadius: 90, top: -75, right: -27, opacity: 0.1 },
  decorSmall: { width: 120, height: 120, borderRadius: 60, top: 55, right: -27, opacity: 0.07 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...type.overline, color: colors.onDeep, textTransform: 'uppercase', flex: 1 },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  verifiedText: { ...type.caption, color: colors.onDeep },
  balanceBlock: { gap: 2 },
  balanceLabel: { ...type.small, color: 'rgba(255,255,255,0.8)' },
  balance: { ...type.amountXl, color: colors.onDeep },
  stats: { flexDirection: 'row', gap: 10 },
  stat: {
    flex: 1,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  statLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { ...type.bodyStrong, color: 'rgba(255,255,255,0.92)' },
  statValue: { ...type.title2, color: colors.onDeep },
  statDetail: { ...type.small, color: 'rgba(255,255,255,0.85)' },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  actionText: { ...type.button, fontFamily: fonts.interSemiBold, color: colors.action },
});

export default WalletCard;
