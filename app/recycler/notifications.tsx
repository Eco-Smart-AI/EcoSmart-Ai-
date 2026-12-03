import React from 'react';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { LiveRecyclerNotifications } from '@/components/live/LiveRecyclerNotifications';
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
  Package,
  MessageSquare,
  Wallet,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

function RecyclerNotificationsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        showWave={false}
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Sub-Header below green wave */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.push('/recycler/home' as any)}
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* TODAY */}
        <Text style={styles.sectionHeader}>TODAY</Text>

        {/* Item 1: New request from Musa A. */}
        <TouchableOpacity
          style={styles.notifCard}
          onPress={() => router.push('/recycler/pickup' as any)}
        >
          <View style={[styles.notifIconWrap, { backgroundColor: colors.brandTint }]}>
            <Package size={20} color={colors.action} />
          </View>
          <View style={styles.notifInfo}>
            <View style={styles.notifTitleRow}>
              <Text style={styles.notifTitle}>New request from Musa A.</Text>
              <View style={styles.greenUnreadDot} />
            </View>
            <Text style={styles.notifBody}>PET · ~3 kg · Kubwa · 1.2 km</Text>
            <Text style={styles.notifTime}>5 min ago</Text>
          </View>
        </TouchableOpacity>

        {/* Item 2: Musa A. sent a message */}
        <TouchableOpacity
          style={styles.notifCard}
          onPress={() => router.push('/recycler/chat' as any)}
        >
          <View style={[styles.notifIconWrap, { backgroundColor: '#F3E8FF' }]}>
            <MessageSquare size={20} color="#9333EA" />
          </View>
          <View style={styles.notifInfo}>
            <View style={styles.notifTitleRow}>
              <Text style={styles.notifTitle}>Musa A. sent a message</Text>
              <View style={styles.greenUnreadDot} />
            </View>
            <Text style={styles.notifBody}>"I'm at the blue gate"</Text>
            <Text style={styles.notifTime}>10:12</Text>
          </View>
        </TouchableOpacity>

        {/* Item 3: ₦66 returned to your wallet */}
        <TouchableOpacity
          style={styles.notifCard}
          onPress={() => router.push('/recycler/pickup' as any)}
        >
          <View style={[styles.notifIconWrap, { backgroundColor: colors.pendingBg }]}>
            <Wallet size={20} color={colors.pendingText} />
          </View>
          <View style={styles.notifInfo}>
            <Text style={styles.notifTitle}>₦66 returned to your wallet</Text>
            <Text style={styles.notifBody}>Unused money from Amaka O.'s pickup</Text>
            <Text style={styles.notifTime}>9:40</Text>
          </View>
        </TouchableOpacity>

        {/* EARLIER */}
        <Text style={[styles.sectionHeader, { marginTop: 24 }]}>EARLIER</Text>

        {/* Item 4: You're verified */}
        <View style={styles.notifCard}>
          <View style={[styles.notifIconWrap, { backgroundColor: colors.brandTint }]}>
            <ShieldCheck size={20} color={colors.action} />
          </View>
          <View style={styles.notifInfo}>
            <Text style={styles.notifTitle}>You're verified</Text>
            <Text style={styles.notifBody}>You can now accept pickups</Text>
            <Text style={styles.notifTime}>Mon</Text>
          </View>
        </View>

        {/* Item 5: Amaka O. rated you 5 stars */}
        <View style={styles.notifCard}>
          <View style={[styles.notifIconWrap, { backgroundColor: colors.pendingBg }]}>
            <Star size={20} color={colors.rating} fill={colors.rating} />
          </View>
          <View style={styles.notifInfo}>
            <Text style={styles.notifTitle}>Amaka O. rated you 5 stars</Text>
            <Text style={styles.notifBody}>"Quick and fair"</Text>
            <Text style={styles.notifTime}>Mon</Text>
          </View>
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
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 48,
    paddingLeft: 4,
    paddingRight: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  sectionHeader: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
    ...shadows.card,
  },
  notifIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifInfo: {
    flex: 1,
    marginLeft: 12,
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  greenUnreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.action,
  },
  notifBody: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    marginTop: 2,
  },
  notifTime: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    marginTop: 4,
  },
});

/** Real accounts get the live version; demo mode (?demo=1) keeps the designed samples. */
export default function RecyclerNotificationsScreenRoute() {
  return SHOW_DEMO_TOOLS ? <RecyclerNotificationsScreen /> : <LiveRecyclerNotifications />;
}
