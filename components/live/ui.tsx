import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, fonts } from '@/theme';

/** Small shared pieces for the real-account screens, in the app's existing style. */

export const Title = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <View style={{ marginBottom: 16 }}>
    <Text style={ui.title}>{children}</Text>
    {!!sub && <Text style={ui.sub}>{sub}</Text>}
  </View>
);

export const Section = ({ children }: { children: React.ReactNode }) => (
  <Text style={ui.section}>{children}</Text>
);

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[ui.card, style]}>{children}</View>
);

export const Row = ({
  left,
  sub,
  right,
  rightStyle,
  onPress,
  last,
}: {
  left: string;
  sub?: string;
  right?: string;
  rightStyle?: TextStyle;
  onPress?: () => void;
  last?: boolean;
}) => {
  const body = (
    <View style={[ui.row, last && { borderBottomWidth: 0 }]}>
      <View style={{ flex: 1 }}>
        <Text style={ui.rowTitle} numberOfLines={2}>
          {left}
        </Text>
        {!!sub && <Text style={ui.rowSub}>{sub}</Text>}
      </View>
      {!!right && <Text style={[ui.rowRight, rightStyle]}>{right}</Text>}
      {onPress && <Text style={ui.chevron}>›</Text>}
    </View>
  );
  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
      {body}
    </TouchableOpacity>
  ) : (
    body
  );
};

export const Button = ({
  label,
  onPress,
  disabled,
  kind = 'primary',
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  kind?: 'primary' | 'outline';
  style?: ViewStyle;
}) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.85}
    style={[kind === 'primary' ? ui.btn : ui.btnOutline, disabled && { opacity: 0.5 }, style]}
  >
    <Text style={kind === 'primary' ? ui.btnText : ui.btnOutlineText}>{label}</Text>
  </TouchableOpacity>
);

export const Empty = ({ title, text, icon }: { title: string; text: string; icon?: React.ReactNode }) => (
  <View style={ui.empty}>
    {icon && <View style={ui.emptyIcon}>{icon}</View>}
    <Text style={ui.emptyTitle}>{title}</Text>
    <Text style={ui.emptyText}>{text}</Text>
  </View>
);

export const Note = ({ children }: { children: React.ReactNode }) => (
  <View style={ui.note}>
    <Text style={ui.noteText}>{children}</Text>
  </View>
);

export const ui = StyleSheet.create({
  title: { fontSize: 24, fontFamily: fonts.manropeBold, color: colors.ink },
  sub: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 4, lineHeight: 20 },
  section: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    letterSpacing: 0.6,
    marginTop: 18,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 52,
  },
  rowTitle: { fontSize: 15, fontFamily: fonts.interMedium, color: colors.ink },
  rowSub: { fontSize: 12.5, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  rowRight: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  chevron: { fontSize: 20, color: colors.disabled, marginLeft: 2 },
  btn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  btnText: { fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.onAction },
  btnOutline: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    backgroundColor: colors.surface,
  },
  btnOutlineText: { fontSize: 16, fontFamily: fonts.interSemiBold, color: colors.action },
  empty: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 17, fontFamily: fonts.interSemiBold, color: colors.ink, marginBottom: 6, textAlign: 'center' },
  emptyText: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', lineHeight: 20 },
  note: {
    backgroundColor: colors.brandWash,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  noteText: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.ink, lineHeight: 19 },
  scroll: { padding: 16, paddingBottom: 140 },
});
