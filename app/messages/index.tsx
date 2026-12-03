import React, { useState } from 'react';
import { LiveInbox } from '@/components/chat/LiveInbox';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, ChevronRight, MessageSquare } from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
interface MessageThread {
  id: string;
  name: string;
  avatarInitials: string;
  avatarBg: string;
  time: string;
  lastMessage: string;
  tag: string;
  tagType: 'pickup' | 'question' | 'done';
  unread?: boolean;
}

const THREADS: MessageThread[] = [
  {
    id: 'kubwa-green-hub',
    name: 'Kubwa Green Hub',
    avatarInitials: 'KG',
    avatarBg: colors.brandTint,
    time: '10:06',
    lastMessage: 'Good morning! Our van is delayed. Can we come at 2pm?',
    tag: 'Pickup · Accepted',
    tagType: 'pickup',
    unread: true,
  },
  {
    id: 'bwari-renew',
    name: 'Bwari Renew',
    avatarInitials: 'BR',
    avatarBg: '#EFF6FF',
    time: 'Yesterday',
    lastMessage: 'Yes, we buy PET. ₦150/kg today.',
    tag: 'Question',
    tagType: 'question',
  },
  {
    id: 'dutse-circular',
    name: 'Dutse Circular',
    avatarInitials: 'DC',
    avatarBg: colors.border,
    time: 'Mon',
    lastMessage: 'Thanks! Your ₦300 is in your wallet.',
    tag: 'Done',
    tagType: 'done',
  },
];

function MessagesScreen() {
  const router = useRouter();
  const [isEmptyMode, setIsEmptyMode] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader showBack title="Messages" rightAction="bell" />

      {/* Top Demo State Switcher */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <Text style={styles.demoTitle}>Messages State:</Text>
          <TouchableOpacity
            style={[styles.demoPill, !isEmptyMode && styles.demoPillActive]}
            onPress={() => setIsEmptyMode(false)}
          >
            <Text style={[styles.demoPillText, !isEmptyMode && styles.demoPillTextActive]}>
              Threads ({THREADS.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.demoPill, isEmptyMode && styles.demoPillActive]}
            onPress={() => setIsEmptyMode(true)}
          >
            <Text style={[styles.demoPillText, isEmptyMode && styles.demoPillTextActive]}>
              State · Messages · Empty
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Title & Privacy Subtitle */}
        <View style={styles.titleSection}>
          <Text style={styles.screenTitle}>Messages</Text>
          <Text style={styles.screenSubtitle}>
            Your private chats with recyclers. Numbers stay hidden.
          </Text>
        </View>

        {/* Privacy Note Banner */}
        <View style={styles.privacyBanner}>
          <ShieldCheck size={18} color={colors.action} />
          <Text style={styles.privacyText}>
            EcoSmart masks your personal phone number on all calls and messages.
          </Text>
        </View>

        {!isEmptyMode ? (
          /* Chat Thread List */
          <View style={styles.threadList}>
            {THREADS.map((thread) => {
              return (
                <TouchableOpacity
                  key={thread.id}
                  style={[styles.threadCard, thread.unread && styles.threadCardUnread]}
                  onPress={() => router.push(`/chat/${thread.id}`)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.avatar, { backgroundColor: thread.avatarBg }]}>
                    <Text style={styles.avatarText}>{thread.avatarInitials}</Text>
                    {thread.unread && <View style={styles.unreadDot} />}
                  </View>

                  <View style={styles.threadBody}>
                    <View style={styles.threadHeader}>
                      <Text style={styles.threadName}>{thread.name}</Text>
                      <Text style={styles.threadTime}>{thread.time}</Text>
                    </View>

                    <Text
                      style={[styles.lastMessage, thread.unread && styles.lastMessageUnread]}
                      numberOfLines={1}
                    >
                      {thread.lastMessage}
                    </Text>

                    <View style={styles.tagRow}>
                      <View
                        style={[
                          styles.tagPill,
                          thread.tagType === 'pickup' && styles.tagPickup,
                          thread.tagType === 'question' && styles.tagQuestion,
                          thread.tagType === 'done' && styles.tagDone,
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagText,
                            thread.tagType === 'pickup' && styles.tagTextPickup,
                            thread.tagType === 'question' && styles.tagTextQuestion,
                            thread.tagType === 'done' && styles.tagTextDone,
                          ]}
                        >
                          {thread.tag}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <ChevronRight size={18} color={colors.disabled} />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          /* ===================================================== */
          /* Household · State · Messages · Empty                  */
          /* ===================================================== */
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <MessageSquare size={30} color={colors.action} />
            </View>
            <Text style={styles.emptyTitle}>No messages yet</Text>
            <Text style={styles.emptyDesc}>
              When you ask a recycler a question or book a pickup, your private chats will appear here.
            </Text>
            <TouchableOpacity
              style={styles.findRecyclerBtn}
              onPress={() => router.push('/recyclers' as any)}
              activeOpacity={0.85}
            >
              <Text style={styles.findRecyclerBtnText}>Find a recycler</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <BottomNavBar activeTab="messages" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 6,
  },
  demoTitle: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginRight: 4,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  titleSection: {
    marginBottom: 14,
  },
  screenTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 4,
  },
  screenSubtitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 20,
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.brandTint,
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#C7E4B2',
  },
  privacyText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interMedium,
    flex: 1,
  },
  threadList: {
    gap: 10,
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  threadCardUnread: {
    borderColor: '#C7E4B2',
    backgroundColor: colors.surfaceSunken,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    position: 'relative',
  },
  avatarText: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.action,
  },
  unreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.action,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  threadBody: {
    flex: 1,
    marginRight: 8,
  },
  threadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  threadName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  threadTime: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  lastMessage: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 6,
  },
  lastMessageUnread: {
    color: colors.ink,
    fontFamily: fonts.interSemiBold,
  },
  tagRow: {
    flexDirection: 'row',
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  tagPickup: {
    backgroundColor: colors.brandTint,
  },
  tagQuestion: {
    backgroundColor: '#EFF6FF',
  },
  tagDone: {
    backgroundColor: colors.border,
  },
  tagText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
  },
  tagTextPickup: {
    color: colors.action,
  },
  tagTextQuestion: {
    color: colors.focus,
  },
  tagTextDone: {
    color: colors.inkMuted,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginTop: 8,
    ...shadows.card,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13.5,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  findRecyclerBtn: {
    backgroundColor: colors.action,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 24,
    width: '100%',
    alignItems: 'center',
  },
  findRecyclerBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
});

/** Real accounts get the live version; demo mode (?demo=1) keeps the designed samples. */
export default function MessagesScreenRoute() {
  if (SHOW_DEMO_TOOLS) return <MessagesScreen />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title="Messages" rightAction="bell" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Text style={{ fontSize: 24, fontFamily: fonts.manropeBold, color: colors.ink, marginBottom: 4 }}>
          Messages
        </Text>
        <Text style={{ fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, marginBottom: 16 }}>
          Chat with your recycler about each pickup.
        </Text>
        <LiveInbox
          chatHref={(pid) => `/chat/${pid}`}
          emptyText="When a recycler accepts your request, you can chat with them here."
        />
      </ScrollView>
      <BottomNavBar activeTab="requests" />
    </SafeAreaView>
  );
}
