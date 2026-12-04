import React, { useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Send } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { BottomNavBar } from '@/components/common/BottomNavBar';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';
import { supabase } from '@/lib/supabase';
import { MATERIALS, useMarketRates, type MarketRates } from '@/utils/materials';

interface Msg {
  role: 'me' | 'mina';
  text: string;
}

/** Built-in answers, used when the AI isn't connected or doesn't answer. */
function builtIn(q: string, role: 'household' | 'recycler', market: MarketRates): string {
  const s = q.toLowerCase();
  const mat = MATERIALS.find(
    (m) => s.includes(m.id) || s.includes(m.title.toLowerCase().split(' ')[0]) || m.sub.toLowerCase().split(/[ ,]+/).some((w) => w.length > 3 && s.includes(w))
  );
  if (/price|pay|worth|how much|₦|naira|rate/.test(s) && mat && market[mat.id]) {
    const r = market[mat.id];
    return `${mat.title}: about ₦${r.min}–₦${r.max} per kg in Abuja. Each recycler sets their own price — check "Who's buying" for live prices. The final amount is weighed in front of you.`;
  }
  if (/what can|recycl|accept|buy|take/.test(s) && !/how do i get paid/.test(s)) {
    return `EcoSmart recyclers buy: ${MATERIALS.map((m) => m.title).join(', ')}. Keep each type separate, clean and dry — recyclers pay more for sorted waste.`;
  }
  if (/paid|payment|money|cash|transfer|wallet/.test(s)) {
    return role === 'household'
      ? 'When a recycler accepts your request, the estimate is held for you from their wallet. They weigh your waste in front of you and the amount shows on your phone. Tap Accept and the money goes into your EcoSmart wallet, then you can cash out to your bank. If the amount looks wrong, tap "Something\'s wrong" and EcoSmart will check.'
      : 'Add money to your wallet first. When you accept a pickup, the estimate is held from it. Weigh the waste in front of the household and enter the weight; when they tap Accept, the held money pays them and anything unused comes back to you.';
  }
  if (/clean|wash|sort|prepare|ready|store/.test(s)) {
    return 'Empty and rinse bottles and cans, flatten cartons, and keep each type in its own bag. Store it dry and out of the rain. Clean, sorted waste gets a better price.';
  }
  if (/verif|approve|licen|nin/.test(s)) {
    return 'Recyclers: go to Profile → Verification and documents. Add your NIN, a selfie, your licence (if you have one) and your payout account. EcoSmart usually checks within 24 hours.';
  }
  if (/drop|yard/.test(s)) {
    return 'With a drop-off, you take your waste to the recycler\'s yard. Open a recycler, tap "I\'ll drop it at their yard", and tap "I\'m on my way" when you leave.';
  }
  if (/cancel/.test(s)) {
    return 'You can cancel a request before it\'s weighed. Open it under Requests and tap Cancel. If something already went wrong, use Report a problem in Profile.';
  }
  return role === 'household'
    ? 'I can help with what to recycle, prices, getting your waste ready and how payment works. For a problem with a pickup, go to Profile → Report a problem.'
    : 'I can help with prices, requests, weighing, payments and verification. For a problem with a pickup, go to Profile → Report a problem.';
}

/** Ask Mina: EcoSmart's helper for households and recyclers. */
export function LiveMina({ role }: { role: 'household' | 'recycler' }) {
  const { i18n } = useTranslation();
  const market = useMarketRates();
  const scrollRef = useRef<any>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [thinking, setThinking] = useState(false);
  const [aiOff, setAiOff] = useState(false);

  const starters =
    role === 'household'
      ? ['What can I recycle?', 'How much is PET per kg?', 'How do I get paid?', 'How do I get my waste ready?']
      : ['How do I get verified?', 'What should I pay for cans?', 'How does payment work?', 'How do drop-offs work?'];

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [msgs.length, thinking]);

  const ask = async (q?: string) => {
    const question = (q ?? text).trim();
    if (!question || thinking) return;
    const next: Msg[] = [...msgs, { role: 'me', text: question }];
    setMsgs(next);
    setText('');
    setThinking(true);
    let reply = '';
    if (!aiOff) {
      const { data, error } = await supabase.functions.invoke('mina', {
        body: { messages: next.slice(-10), language: i18n.language },
      });
      if (!error && data?.reply) reply = data.reply;
      else if (data?.reason === 'not_configured') setAiOff(true);
    }
    if (!reply) reply = builtIn(question, role, market);
    setMsgs((m) => [...m, { role: 'mina', text: reply }]);
    setThinking(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title="Ask Mina" rightAction="none" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hello}>
            <Image source={require('../../assets/images/mina-avatar.png')} style={styles.avatar} />
            <Text style={styles.helloTitle}>Hi, I'm Mina 🌿</Text>
            <Text style={styles.helloText}>
              Ask me about recycling, prices, getting your waste ready or how EcoSmart works.
            </Text>
          </View>

          {msgs.length === 0 && (
            <View style={styles.starters}>
              {starters.map((s) => (
                <TouchableOpacity key={s} style={styles.starter} onPress={() => ask(s)} activeOpacity={0.75}>
                  <Text style={styles.starterText}>{s}</Text>
                  <Text style={styles.chev}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {msgs.map((m, i) => (
            <View key={i} style={m.role === 'me' ? styles.me : styles.mina}>
              <Text style={m.role === 'me' ? styles.meText : styles.minaText}>{m.text}</Text>
            </View>
          ))}
          {thinking && (
            <View style={styles.mina}>
              <Text style={[styles.minaText, { color: colors.inkMuted }]}>Mina is typing…</Text>
            </View>
          )}

          <Text style={styles.disclaimer}>
            Mina is AI and can make mistakes. Don't share your NIN, bank details or address here. For money
            problems, use Report a problem.
          </Text>
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Ask Mina…"
            placeholderTextColor={colors.disabled}
            onSubmitEditing={() => ask()}
            returnKeyType="send"
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.send, (!text.trim() || thinking) && { backgroundColor: colors.disabled }]}
            disabled={!text.trim() || thinking}
            onPress={() => ask()}
            accessibilityLabel="Send"
          >
            <Send size={18} color={colors.onAction} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      {role === 'household' ? <BottomNavBar activeTab="home" /> : <RecyclerBottomNavBar activeTab="home" />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 24 },
  hello: { alignItems: 'center', marginBottom: 16 },
  avatar: { width: 64, height: 64, borderRadius: 32, marginBottom: 10 },
  helloTitle: { fontSize: 20, fontFamily: fonts.manropeBold, color: colors.ink },
  helloText: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', marginTop: 4, lineHeight: 20 },
  starters: { gap: 8, marginBottom: 12 },
  starter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  starterText: { flex: 1, fontSize: 15, fontFamily: fonts.interMedium, color: colors.ink },
  chev: { fontSize: 20, color: colors.disabled },
  me: {
    alignSelf: 'flex-end',
    backgroundColor: colors.action,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    padding: 12,
    maxWidth: '82%',
    marginBottom: 10,
  },
  meText: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.onAction, lineHeight: 20 },
  mina: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
    maxWidth: '86%',
    marginBottom: 10,
    ...shadows.card,
  },
  minaText: { fontSize: 15, fontFamily: fonts.interRegular, color: colors.ink, lineHeight: 21 },
  disclaimer: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', marginTop: 14, lineHeight: 17 },
  inputBar: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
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
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default LiveMina;
