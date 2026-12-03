import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageSquare, Lock } from 'lucide-react-native';
import { colors, fonts } from '@/theme';
import { useLive, STATUS_LABEL, type PickupStatus } from '@/utils/pickups';
import { fetchConversations, chatTime } from '@/utils/chat';

interface Props {
  /** Build the chat link for a pickup. */
  chatHref: (pickupId: string) => string;
  emptyText: string;
}

/** List of real chats, one per pickup, newest first. */
export function LiveInbox({ chatHref, emptyText }: Props) {
  const router = useRouter();
  const { data, loading, error } = useLive(fetchConversations, 8000, true);

  if (loading && !data) return <ActivityIndicator color={colors.action} style={{ marginTop: 32 }} />;

  if (!data || data.length === 0) {
    return (
      <View style={styles.empty}>
        <View style={styles.emptyIcon}>
          <MessageSquare size={24} color={colors.action} />
        </View>
        <Text style={styles.emptyTitle}>No chats yet</Text>
        <Text style={styles.emptyText}>{error || emptyText}</Text>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.note}>
        <Lock size={12} color={colors.inkMuted} />
        <Text style={styles.noteText}>One chat per pickup. Only the two of you see it.</Text>
      </View>
      <View style={styles.card}>
        {data.map((c, i) => {
          const initials = c.other_party_name
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
          return (
            <TouchableOpacity
              key={c.pickup_id}
              style={[styles.row, i === data.length - 1 && { borderBottomWidth: 0 }]}
              onPress={() => router.push(chatHref(c.pickup_id) as any)}
              activeOpacity={0.75}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials || '?'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.topRow}>
                  <Text style={[styles.name, c.unread > 0 && { fontFamily: fonts.interBold }]} numberOfLines={1}>
                    {c.other_party_name}
                  </Text>
                  <Text style={styles.time}>{chatTime(c.last_at)}</Text>
                </View>
                <View style={styles.topRow}>
                  <Text
                    style={[styles.preview, c.unread > 0 && { color: colors.ink, fontFamily: fonts.interSemiBold }]}
                    numberOfLines={1}
                  >
                    {c.last_body ? `${c.last_mine ? 'You: ' : ''}${c.last_body}` : 'No messages yet'}
                  </Text>
                  {c.unread > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{c.unread}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.status}>
                  {c.request_code} · {STATUS_LABEL[c.status as PickupStatus] || c.status}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  noteText: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.action },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  time: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted },
  preview: { flex: 1, fontSize: 13.5, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, fontFamily: fonts.interSemiBold, color: colors.onAction },
  status: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.disabled, marginTop: 4 },
  empty: { alignItems: 'center', padding: 32 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 17, fontFamily: fonts.interSemiBold, color: colors.ink, marginBottom: 6 },
  emptyText: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', lineHeight: 20 },
});

export default LiveInbox;
