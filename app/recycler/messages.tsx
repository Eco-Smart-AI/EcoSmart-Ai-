import React from 'react';
import { LiveInbox } from '@/components/chat/LiveInbox';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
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
  Search,
  MessageSquare,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

function RecyclerMessagesScreen() {
  const router = useRouter();

  const conversations = [
    {
      id: 'musa-a',
      name: 'Musa A.',
      initials: 'MA',
      avatarBg: colors.brandTint,
      avatarColor: colors.action,
      lastMessage: "I'm at the blue gate",
      time: '10:12',
      badge: 2,
      subtitle: 'Pickup today',
    },
    {
      id: 'halima-b',
      name: 'Halima B.',
      initials: 'HB',
      avatarBg: '#FCE7F3',
      avatarColor: '#BE185D',
      lastMessage: 'Okay, see you tomorrow',
      time: 'Yesterday',
      subtitle: 'Pickup tomorrow',
    },
    {
      id: 'amaka-o',
      name: 'Amaka O.',
      initials: 'AO',
      avatarBg: '#E0F2FE',
      avatarColor: '#0369A1',
      lastMessage: 'Thank you!',
      time: 'Mon',
      subtitle: 'Completed',
    },
  ];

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
          onPress={() => router.push('/recycler/requests' as any)}
          style={styles.backBtn}
        >
          <ArrowLeft size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {conversations.map((conv) => (
          <TouchableOpacity
            key={conv.id}
            style={styles.convCard}
            onPress={() => router.push('/recycler/chat' as any)}
            activeOpacity={0.7}
          >
            <View style={[styles.avatarCircle, { backgroundColor: conv.avatarBg }]}>
              <Text style={[styles.avatarText, { color: conv.avatarColor }]}>{conv.initials}</Text>
            </View>

            <View style={styles.convInfo}>
              <View style={styles.convTopRow}>
                <Text style={styles.convName}>{conv.name}</Text>
                <Text style={styles.convTime}>{conv.time}</Text>
              </View>

              <View style={styles.convBottomRow}>
                <Text style={styles.convLastMsg} numberOfLines={1}>
                  {conv.lastMessage}
                </Text>
                {conv.badge ? (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadBadgeText}>{conv.badge}</Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.convSubtitle}>{conv.subtitle}</Text>
            </View>
          </TouchableOpacity>
        ))}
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
    gap: 12,
    paddingBottom: 100,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    ...shadows.card,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  convInfo: {
    flex: 1,
    marginLeft: 12,
  },
  convTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  convName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  convTime: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  convBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  convLastMsg: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.neutralText,
    flex: 1,
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  unreadBadgeText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  convSubtitle: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    marginTop: 4,
  },
});

/** Real accounts get the live version; demo mode (?demo=1) keeps the designed samples. */
export default function RecyclerMessagesScreenRoute() {
  if (SHOW_DEMO_TOOLS) return <RecyclerMessagesScreen />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showWave={false} showBack title="Messages" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <LiveInbox
          chatHref={(pid) => `/recycler/chat?id=${pid}`}
          emptyText="When you accept a request, you can chat with the household here."
        />
      </ScrollView>
      <RecyclerBottomNavBar activeTab="requests" />
    </SafeAreaView>
  );
}
