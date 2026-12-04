import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { colors, fonts } from '@/theme';

export interface PasswordCheck {
  ok: boolean; // meets the minimum (8+, a letter, a number)
  score: 0 | 1 | 2 | 3;
  label: 'Too short' | 'Weak' | 'Okay' | 'Strong';
}

/** Rules: at least 8 characters, a letter and a number. Longer or with a symbol = stronger. */
export function checkPassword(pw: string): PasswordCheck {
  const len8 = pw.length >= 8;
  const letter = /[A-Za-z]/.test(pw);
  const number = /\d/.test(pw);
  const extra = pw.length >= 12 || /[^A-Za-z0-9]/.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw));
  const common = /^(password|12345678|123456789|qwerty|abc12345|ecosmart)/i.test(pw);
  if (!pw) return { ok: false, score: 0, label: 'Too short' };
  if (!len8) return { ok: false, score: 0, label: 'Too short' };
  if (!letter || !number || common) return { ok: false, score: 1, label: 'Weak' };
  return extra ? { ok: true, score: 3, label: 'Strong' } : { ok: true, score: 2, label: 'Okay' };
}

/** Meter and checklist shown under the password field. */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) {
    return <Text style={styles.hint}>At least 8 characters, with letters and numbers. e.g. Kubwa2026!</Text>;
  }
  const c = checkPassword(password);
  const tone = c.score >= 3 ? colors.action : c.score === 2 ? '#B7791F' : colors.errorText;
  const rules: [string, boolean][] = [
    ['8 or more characters', password.length >= 8],
    ['A letter', /[A-Za-z]/.test(password)],
    ['A number', /\d/.test(password)],
  ];
  return (
    <View style={{ marginTop: 8 }} accessibilityLabel={`Password strength: ${c.label}`}>
      <View style={styles.barRow}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: c.score >= i ? tone : colors.border }]} />
        ))}
        <Text style={[styles.label, { color: tone }]}>{c.label}</Text>
      </View>
      <View style={styles.rules}>
        {rules.map(([t, ok]) => (
          <View key={t} style={styles.rule}>
            {ok ? <Check size={13} color={colors.action} strokeWidth={3} /> : <X size={13} color={colors.disabled} strokeWidth={3} />}
            <Text style={[styles.ruleText, ok && { color: colors.ink }]}>{t}</Text>
          </View>
        ))}
      </View>
      {c.ok && c.score < 3 && <Text style={styles.hint}>Tip: add a symbol like ! or make it longer to make it stronger.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 12.5, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  label: { fontSize: 12.5, fontFamily: fonts.interSemiBold, marginLeft: 6, minWidth: 62, textAlign: 'right' },
  rules: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ruleText: { fontSize: 12.5, fontFamily: fonts.interRegular, color: colors.inkMuted },
});
