import React, { useState } from 'react';
import { LiveChat } from '@/components/chat/LiveChat';
import { isUuid } from '@/utils/pickups';
import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { useLocalSearchParams } from 'expo-router';
import { RecyclerBottomNavBar } from '../../components/common/RecyclerBottomNavBar';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Phone,
  Camera,
  Mic,
  Send,
  Lock,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { colors, fonts } from '@/theme';

import { showToast } from '@/utils/toast';
function RecyclerChatScreen() {
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'stamp1',
      type: 'stamp',
      text: 'Pickup accepted · ₦450 set aside · 10:05',
    },
    {
      id: 'm1',
      sender: 'recycler',
      text: "Good morning. I'm coming at 10, is that okay?",
      time: '10:06',
    },
    {
      id: 'm2',
      sender: 'musa',
      text: "Yes, I'm at home. Blue gate opposite the pharmacy.",
      time: '10:07',
    },
    {
      id: 'stamp2',
      type: 'stamp',
      text: "You're on your way · 10:08",
    },
    {
      id: 'm3',
      sender: 'musa',
      text: "I'm at the blue gate",
      time: '10:12',
    },
  ]);

  const quickReplies = ["I'm outside", '5 minutes away', 'Please come out'];

  const handleSend = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        sender: 'recycler',
        text: text.trim(),
        time: 'Just now',
      },
    ]);
    if (!textToSend) setInputText('');
  };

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
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>Musa A.</Text>
          <Text style={styles.headerSub}>
            PET · ~3 kg · Today 10:00–11:00 · ₦450 set aside
          </Text>
        </View>
        <TouchableOpacity
          style={styles.callIconBtn}
          onPress={() => router.push('/recycler/call' as any)}
        >
          <Phone size={18} color={colors.action} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.chatScroll} showsVerticalScrollIndicator={false}>
          {messages.map((item) => {
            if (item.type === 'stamp') {
              return (
                <View key={item.id} style={styles.stampWrap}>
                  <Text style={styles.stampText}>{item.text}</Text>
                </View>
              );
            }

            const isRecycler = item.sender === 'recycler';
            return (
              <View
                key={item.id}
                style={[
                  styles.msgRow,
                  isRecycler ? styles.msgRowRight : styles.msgRowLeft,
                ]}
              >
                <View
                  style={[
                    styles.msgBubble,
                    isRecycler ? styles.bubbleRecycler : styles.bubbleHousehold,
                  ]}
                >
                  <Text
                    style={[
                      styles.msgText,
                      isRecycler ? styles.msgTextRecycler : styles.msgTextHousehold,
                    ]}
                  >
                    {item.text}
                  </Text>
                  <Text
                    style={[
                      styles.msgTime,
                      isRecycler ? styles.msgTimeRecycler : styles.msgTimeHousehold,
                    ]}
                  >
                    {item.time}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Quick Replies Bar */}
        <View style={styles.quickRepliesContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRepliesScroll}>
            {quickReplies.map((reply, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.quickReplyChip}
                onPress={() => handleSend(reply)}
              >
                <Text style={styles.quickReplyText}>{reply}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Bottom Input Area */}
        <View style={styles.inputContainer}>
          <TouchableOpacity onPress={() => showToast('Sending photos is coming soon.')} style={styles.attachBtn}>
            <Camera size={22} color={colors.inkMuted} />
          </TouchableOpacity>

          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Message Musa"
            placeholderTextColor={colors.disabled}
          />

          <TouchableOpacity
            style={styles.sendBtn}
            onPress={() => handleSend()}
          >
            {inputText.trim() ? (
              <Send size={18} color={colors.onAction} />
            ) : (
              <Mic size={18} color={colors.onAction} />
            )}
          </TouchableOpacity>
        </View>

        {/* Footnote */}
        <View style={styles.footnoteRow}>
          <Lock size={11} color={colors.disabled} />
          <Text style={styles.footnoteText}>
            Calls and messages stay in EcoSmart · numbers are private
          </Text>
        </View>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 6,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 10,
  },
  headerName: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  headerSub: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  callIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatScroll: {
    padding: 16,
    gap: 12,
  },
  stampWrap: {
    alignItems: 'center',
    marginVertical: 6,
  },
  stampText: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    backgroundColor: colors.canvas,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  msgRow: {
    flexDirection: 'row',
  },
  msgRowLeft: {
    justifyContent: 'flex-start',
  },
  msgRowRight: {
    justifyContent: 'flex-end',
  },
  msgBubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  bubbleRecycler: {
    backgroundColor: colors.brandTint,
    borderBottomRightRadius: 4,
  },
  bubbleHousehold: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  msgText: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    lineHeight: 20,
  },
  msgTextRecycler: {
    color: colors.ink,
  },
  msgTextHousehold: {
    color: colors.ink,
  },
  msgTime: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  msgTimeRecycler: {
    color: colors.action,
  },
  msgTimeHousehold: {
    color: colors.disabled,
  },
  quickRepliesContainer: {
    backgroundColor: colors.surface,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.canvas,
  },
  quickRepliesScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  quickReplyChip: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickReplyText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  attachBtn: {
    padding: 6,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.canvas,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footnoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingBottom: 8,
  },
  footnoteText: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
});

/** Real accounts get the live version; demo mode (?demo=1) keeps the designed samples. */
export default function RecyclerChatScreenRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (SHOW_DEMO_TOOLS || !isUuid(id)) return <RecyclerChatScreen />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <LiveChat pickupId={id as string} pickupHref={`/recycler/pickup?id=${id}`} />
      <RecyclerBottomNavBar activeTab="requests" />
    </SafeAreaView>
  );
}
