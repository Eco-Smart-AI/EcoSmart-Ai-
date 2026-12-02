import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Clock,
  Info,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts } from '@/theme';

export default function RecyclerDropOffsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Sub-Header below green wave */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push('/recycler/requests' as any)}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Drop-offs today</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.mainTitle}>2 people are coming</Text>
        <Text style={styles.mainSub}>Weigh in front of them, then send the amount.</Text>

        {/* Person 1: Musa A. */}
        <View style={styles.dropOffCard}>
          <View style={styles.personHeaderRow}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>MA</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.personName}>Musa A.</Text>
              <Text style={styles.wasteDetail}>PET bottles · ~3 kg</Text>
            </View>
          </View>

          <View style={styles.timeTagRow}>
            <Clock size={14} color={colors.pendingText} />
            <Text style={styles.timeTagText}>On the way · about 2:30pm</Text>
          </View>

          <TouchableOpacity
            style={styles.primaryWeighBtn}
            onPress={() => router.push('/recycler/pickup' as any)}
          >
            <Text style={styles.primaryWeighBtnText}>They're here · weigh now</Text>
          </TouchableOpacity>
        </View>

        {/* Person 2: Amaka O. */}
        <View style={styles.dropOffCard}>
          <View style={styles.personHeaderRow}>
            <View style={[styles.avatarCircle, { backgroundColor: '#E0F2FE' }]}>
              <Text style={[styles.avatarText, { color: '#0369A1' }]}>AO</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.personName}>Amaka O.</Text>
              <Text style={styles.wasteDetail}>Cardboard · ~6 kg</Text>
            </View>
          </View>

          <View style={styles.timeTagRow}>
            <Clock size={14} color={colors.inkMuted} />
            <Text style={[styles.timeTagText, { color: colors.inkMuted }]}>Coming this afternoon</Text>
          </View>

          <TouchableOpacity
            style={styles.outlineHereBtn}
            onPress={() => router.push('/recycler/pickup' as any)}
          >
            <Text style={styles.outlineHereBtnText}>They're here</Text>
          </TouchableOpacity>
        </View>

        {/* Footer tip */}
        <View style={styles.footerNoteRow}>
          <Info size={14} color={colors.inkMuted} />
          <Text style={styles.footerNoteText}>
            Money for each drop-off is already set aside from your wallet.
          </Text>
        </View>
      </ScrollView>

      {/* Recycler 5-tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Requests" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceSunken,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginLeft: 12,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  mainTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  mainSub: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  dropOffCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
  },
  personHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  personName: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  wasteDetail: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  timeTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  timeTagText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.pendingText,
  },
  primaryWeighBtn: {
    backgroundColor: colors.action,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryWeighBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  outlineHereBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  outlineHereBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  footerNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  footerNoteText: {
    fontSize: 12,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
  },
});
