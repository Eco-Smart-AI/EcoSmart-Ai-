import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { BottomNavBar } from '@/components/common/BottomNavBar';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { colors, fonts } from '@/theme';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';
import { useLive, fetchMyPickups, materialText, naira, type Result } from '@/utils/pickups';
import { when } from '@/utils/admin';
import { showToast } from '@/utils/toast';
import { Button, Card, Empty, Note, Row, Section, Title, ui } from './ui';

const REASONS = [
  { id: 'weight', label: 'Wrong weight or price' },
  { id: 'payment', label: 'Payment problem' },
  { id: 'no_show', label: "Didn't show up" },
  { id: 'unsafe', label: 'Rude or unsafe' },
  { id: 'other', label: 'Something else' },
];

interface MyReport {
  id: string;
  pickup_id: string;
  reason: string;
  status: string;
  resolution_type: string | null;
  resolution_note: string | null;
  adjusted_payout_naira: number | null;
  created_at: string;
}

async function fetchMyReports(): Promise<Result<MyReport[]>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in.' };
  const { data, error } = await supabase
    .from('disputes')
    .select('id, pickup_id, reason, status, resolution_type, resolution_note, adjusted_payout_naira, created_at')
    .eq('opened_by', u.user.id)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: (data || []) as MyReport[] };
}

/** Report a problem with a pickup (goes to EcoSmart admin), and see your past reports. */
export function LiveReports({ role }: { role: 'household' | 'recycler' }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ pickup?: string }>();
  const mine = useLive(fetchMyPickups, 60000, true);
  const reports = useLive(fetchMyReports, 30000, true);
  const [pickupId, setPickupId] = useState<string>(typeof params.pickup === 'string' ? params.pickup : '');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [showForm, setShowForm] = useState(!!params.pickup);

  const choosable = useMemo(
    () => (mine.data || []).filter((p) => p.status !== 'pending').slice(0, 10),
    [mine.data]
  );
  const codeOf = (id: string) => (mine.data || []).find((p) => p.id === id)?.request_code || 'Pickup';

  const send = async () => {
    if (!pickupId) return showToast('Pick the pickup this is about.');
    if (!reason) return showToast('Pick what went wrong.');
    if (details.trim().length < 10) return showToast('Tell us a little more (at least a sentence).');
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return showToast('Please sign in again.');
    setSending(true);
    const label = REASONS.find((r) => r.id === reason)?.label || reason;
    const { error } = await supabase
      .from('disputes')
      .insert({ pickup_id: pickupId, opened_by: u.user.id, reason: `${label}: ${details.trim()}` });
    setSending(false);
    if (error) return showToast(friendlyError(error));
    showToast('Sent. EcoSmart will look into it and reply here.');
    setShowForm(false);
    setReason('');
    setDetails('');
    reports.refresh();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title="Report a problem" rightAction="none" />
      <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
        <Title sub="Only you and EcoSmart see your report.">Help and reports</Title>

        {!showForm ? (
          <Button label="Report a problem with a pickup" onPress={() => setShowForm(true)} />
        ) : (
          <Card style={{ padding: 14 }}>
            <Text style={styles.label}>Which pickup?</Text>
            {choosable.length === 0 ? (
              <Text style={styles.muted}>
                You can report a problem once a recycler has accepted one of your requests.
              </Text>
            ) : (
              <View style={styles.chips}>
                {choosable.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.chip, pickupId === p.id && styles.chipOn]}
                    onPress={() => setPickupId(p.id)}
                  >
                    <Text style={[styles.chipText, pickupId === p.id && styles.chipTextOn]}>
                      {p.request_code} · {p.other_party_name || ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.label, { marginTop: 14 }]}>What went wrong?</Text>
            <View style={styles.chips}>
              {REASONS.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.chip, reason === r.id && styles.chipOn]}
                  onPress={() => setReason(r.id)}
                >
                  <Text style={[styles.chipText, reason === r.id && styles.chipTextOn]}>{r.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Tell us what happened</Text>
            <TextInput
              style={styles.input}
              value={details}
              onChangeText={setDetails}
              multiline
              maxLength={800}
              placeholder="What happened, and what would make it right?"
              placeholderTextColor={colors.disabled}
            />
            <Button label={sending ? 'Sending…' : 'Send report'} onPress={send} disabled={sending} />
            <Button kind="outline" label="Cancel" onPress={() => setShowForm(false)} />
          </Card>
        )}

        {reason === 'unsafe' && (
          <Note>If you are in danger right now, call 112 first.</Note>
        )}

        <Section>My reports</Section>
        {(reports.data || []).length === 0 ? (
          <Card>
            <Empty
              icon={<ShieldAlert size={24} color={colors.action} />}
              title="No reports"
              text="If something goes wrong with a pickup, report it here and EcoSmart will check."
            />
          </Card>
        ) : (
          <Card>
            {(reports.data || []).map((r, i, arr) => (
              <Row
                key={r.id}
                left={`${codeOf(r.pickup_id)} · ${r.reason}`}
                sub={
                  r.status === 'open'
                    ? `Sent ${when(r.created_at)} · EcoSmart is checking`
                    : `Decided · ${r.resolution_note || ''}${
                        r.adjusted_payout_naira != null ? ` · ${naira(r.adjusted_payout_naira)}` : ''
                      }`
                }
                right={r.status === 'open' ? 'Open' : 'Closed'}
                rightStyle={{ color: r.status === 'open' ? colors.pendingText : colors.action, fontSize: 13 }}
                onPress={() =>
                  router.push(
                    (role === 'household' ? `/pickup/${r.pickup_id}` : `/recycler/pickup?id=${r.pickup_id}`) as any
                  )
                }
                last={i === arr.length - 1}
              />
            ))}
          </Card>
        )}
      </ScrollView>
      {role === 'household' ? <BottomNavBar activeTab="profile" /> : <RecyclerBottomNavBar activeTab="profile" />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.ink, marginBottom: 8 },
  muted: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { borderColor: colors.action, backgroundColor: colors.brandWash },
  chipText: { fontSize: 13, fontFamily: fonts.interMedium, color: colors.ink },
  chipTextOn: { color: colors.action, fontFamily: fonts.interSemiBold },
  input: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    textAlignVertical: 'top',
  },
});

export default LiveReports;
