import React from 'react';
import { SafeAreaView, ScrollView, Text, View, StyleSheet } from 'react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { colors, fonts } from '@/theme';

export interface LegalSection {
  h: string;
  p: string[];
}

/** Simple readable page for Privacy and Terms. */
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title={title} rightAction="none" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.updated}>{updated}</Text>
        <Text style={styles.p}>{intro}</Text>
        {sections.map((s) => (
          <View key={s.h} style={{ marginTop: 18 }}>
            <Text style={styles.h}>{s.h}</Text>
            {s.p.map((t, i) => (
              <Text key={i} style={styles.p}>
                {t}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 60, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 26, fontFamily: fonts.manropeBold, color: colors.ink },
  updated: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 4, marginBottom: 12 },
  h: { fontSize: 17, fontFamily: fonts.interSemiBold, color: colors.ink, marginBottom: 6 },
  p: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.ink, lineHeight: 22, marginBottom: 8 },
});
