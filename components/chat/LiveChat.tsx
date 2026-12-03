import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Phone, Send, Lock, ChevronRight } from 'lucide-react-native';
import { colors, fonts, shadows } from '@/theme';
import { useLive, fetchMyPickups, statusFor, materialText } from '@/utils/pickups';
import { fetchMessages, sendMessage, callAbout, chatTime, type ChatMessage } from '@/utils/chat';
import { showToast } from '@/utils/toast';

const CAN_CHAT = ['accepted', 'en_route', 'weighed', 'disputed'];

interface Props {
  pickupId: string;
  /** Where "View pickup" goes for this side. */
  pickupHref: string;
}

/** Real chat between the household and the recycler on one pickup. */
export function LiveChat({ pickupId, pickupHref }: Props) {
  const router = useRouter();
  const scrollRef = useRef<any>(null);
  const pickups = useLive(fetchMyPickups, 15000, !!pickupId);
  const pickup = pickups.data?.find((p) => p.id === pickupId);
  const msgs = useLive(() => fetchMessages(pickupId), 4000, !!pickupId);
  const [pending, setPending] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const all = [...(msgs.data || []), ...pending.filter((p) => !(msgs.data || []).some((m) => m.id === p.id))];
  const open = !!pickup && CAN_CHAT.includes(pickup.status);
  const isHousehold = pickup?.i_am === 'household';
  const quick = isHousehold
    ? ['I’m home', 'Please call when you arrive', 'Can we change the time?']
    : ['I’m on my way', 'I’m outside', 'Running a bit late'];

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [all.length]);

  const send = async (body?: string) => {
    const b = (body ?? text).trim();
    if (!b || sending) return;
    setSending(true);
    const r = await sendMessage(pickupId, b);
    setSending(false);
    if (!r.ok) return showToast(r.message);
    setPending((prev) => [...prev, r.data]);
    if (!body) setText('');
    msgs.refresh();
  };

  return (
    <>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => (router.canGoBack() ? router.back() : router.push(pickupHref as any))}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {pickup?.other_party_name || (pickups.loading ? 'Loading…' : 'Chat')}
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {pickup ? `${pickup.request_code} · ${statusFor(pickup.status, pickup.i_am)}` : ' '}
            </Text>
          </View>
        </View>
        {open && (
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => callAbout(pickupId)}
            accessibilityLabel="Call"
          >
            <Phone size={18} color={colors.action} />
          </TouchableOpacity>
        )}
      </View>

      {pickup && (
        <TouchableOpacity
          style={styles.pickupStrip}
          onPress={() => router.push(pickupHref as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.pickupStripText} numberOfLines={1}>
            {materialText(pickup)}
            {pickup.scheduled_window ? ` · ${pickup.scheduled_window}` : ''}
          </Text>
          <Text style={styles.pickupStripLink}>View</Text>
          <ChevronRight size={14} color={colors.action} />
        </TouchableOpacity>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.note}>
            <Lock size={12} color={colors.inkMuted} />
            <Text style={styles.noteText}>
              Only you and {pickup?.other_party_name || 'the other person'} see this chat. EcoSmart may
              read it if there's a problem with the pickup.
            </Text>
          </View>

          {msgs.loading && !msgs.data ? (
            <ActivityIndicator color={colors.action} style={{ marginTop: 24 }} />
          ) : all.length === 0 ? (
            <Text style={styles.empty}>
              {open ? 'No messages yet. Say hello!' : 'Chat opens once a recycler accepts.'}
            </Text>
          ) : (
            all.map((m) => (
              <View key={m.id} style={{ marginBottom: 10 }}>
                <View style={m.mine ? styles.bubbleUser : styles.bubblePartner}>
                  <Text style={m.mine ? styles.bubbleUserText : styles.bubblePartnerText}>{m.body}</Text>
                </View>
                <Text style={m.mine ? styles.timeUser : styles.timePartner}>{chatTime(m.created_at)}</Text>
              </View>
            ))
          )}
        </ScrollView>

        {open ? (
          <>
            <ScrollView
              horizontal
              style={{ flexGrow: 0, flexShrink: 0 }}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              keyboardShouldPersistTaps="handled"
            >
              {quick.map((q) => (
                <TouchableOpacity key={q} style={styles.chip} onPress={() => send(q)} activeOpacity={0.7}>
                  <Text style={styles.chipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.inputBar}>
              <TextInput
                style={styles.textInput}
                placeholder="Type a message…"
                placeholderTextColor={colors.disabled}
                value={text}
                onChangeText={setText}
                onSubmitEditing={() => send()}
                maxLength={1000}
                returnKeyType="send"
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
                onPress={() => send()}
                disabled={!text.trim() || sending}
                accessibilityLabel="Send"
              >
                <Send size={18} color={colors.onAction} />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          pickup && (
            <View style={styles.closedBar}>
              <Text style={styles.closedText}>
                {pickup.status === 'completed'
                  ? 'This pickup is finished. The chat is now read-only.'
                  : pickup.status === 'cancelled'
                  ? 'This pickup was cancelled.'
                  : 'Chat opens once a recycler accepts.'}
              </Text>
            </View>
          )
        )}
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontFamily: fonts.interSemiBold, fontSize: 15, lineHeight: 22, color: colors.ink },
  headerSubtitle: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandWash,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.brandWash,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickupStripText: { flex: 1, fontSize: 13, fontFamily: fonts.interMedium, color: colors.ink },
  pickupStripLink: { fontSize: 13, fontFamily: fonts.interSemiBold, color: colors.action },
  scroll: { padding: 16, paddingBottom: 24 },
  note: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteText: { flex: 1, fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, lineHeight: 17 },
  empty: { textAlign: 'center', color: colors.inkMuted, fontFamily: fonts.interRegular, fontSize: 14, marginTop: 24 },
  bubblePartner: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
    maxWidth: '80%',
    ...shadows.card,
  },
  bubblePartnerText: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.ink, lineHeight: 20 },
  timePartner: { fontSize: 11, fontFamily: fonts.interRegular, color: colors.disabled, alignSelf: 'flex-start', marginTop: 4 },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: colors.action,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    padding: 12,
    maxWidth: '80%',
  },
  bubbleUserText: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.onAction, lineHeight: 20 },
  timeUser: { fontSize: 11, fontFamily: fonts.interRegular, color: colors.inkMuted, alignSelf: 'flex-end', marginTop: 4 },
  chips: { gap: 8, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { fontSize: 13, fontFamily: fonts.interMedium, color: colors.ink },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: colors.disabled },
  closedBar: {
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  closedText: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center' },
});

export default LiveChat;
