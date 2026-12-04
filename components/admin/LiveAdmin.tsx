import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { colors, fonts } from '@/theme';
import { useLive } from '@/utils/pickups';
import { showToast } from '@/utils/toast';
import {
  fetchAudit,
  fetchCounts,
  fetchDisputes,
  fetchPickups,
  fetchRates,
  fetchRecyclersToCheck,
  fetchUsers,
  resolveDispute,
  saveRate,
  setRecyclerVerification,
  setUserStatus,
  resetUserPassword,
  fetchResetRequests,
  fetchCashouts,
  decideCashout,
  when,
  type AdminCashout,
  type AdminDispute,
  type AdminPickup,
  type AdminUser,
  type MarketRate,
  type RecyclerToCheck,
} from '@/utils/admin';

/**
 * Admin sections with real Supabase data (shown to signed-in admins outside demo mode).
 * Layout follows Figma A-01…A-09: page title 24, cards 12 radius, tables 40/56 rows, 40px buttons.
 */
export type LiveSection =
  | 'overview'
  | 'verifications'
  | 'disputes'
  | 'pickup_detail'
  | 'users'
  | 'market_rates'
  | 'payments'
  | 'audit_log';

export const LIVE_SECTIONS: string[] = [
  'overview',
  'verifications',
  'disputes',
  'pickup_detail',
  'users',
  'market_rates',
  'payments',
  'audit_log',
];

/** Phones and small tablets: stack panels, drop table headers, wrap row cells. */
export const useNarrow = () => useWindowDimensions().width < 760;

const naira = (n: number | null | undefined) => (n == null ? '—' : '₦' + Math.round(n).toLocaleString('en-NG'));
const STATUS: Record<string, string> = {
  pending: 'Waiting',
  accepted: 'Accepted',
  en_route: 'On the way',
  weighed: 'Weighed',
  completed: 'Done',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
  sent_back: 'Sent back',
  approved: 'Approved',
  rejected: 'Rejected',
  active: 'Active',
  suspended: 'Suspended',
  open: 'Open',
  resolved: 'Decided',
};

type Tone = 'green' | 'amber' | 'red' | 'grey';
const toneOf = (s: string): Tone =>
  ['completed', 'approved', 'active', 'resolved', 'accepted', 'en_route'].includes(s)
    ? 'green'
    : ['disputed', 'suspended', 'rejected', 'cancelled'].includes(s)
    ? 'red'
    : ['pending', 'weighed', 'sent_back', 'open'].includes(s)
    ? 'amber'
    : 'grey';

function Badge({ status, label }: { status: string; label?: string }) {
  const t = toneOf(status);
  return (
    <View style={[st.badge, st[`badge_${t}` as const]]}>
      <Text style={[st.badgeText, st[`badgeText_${t}` as const]]} numberOfLines={1}>
        {label || STATUS[status] || status}
      </Text>
    </View>
  );
}

function Header({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  const n = useNarrow();
  return (
    <View style={[st.header, n && { flexDirection: 'column', alignItems: 'stretch', gap: 12 }]}>
      <View style={n ? undefined : { flex: 1 }}>
        <Text style={st.title}>{title}</Text>
        {!!sub && <Text style={st.sub}>{sub}</Text>}
      </View>
      {right}
    </View>
  );
}

function Btn({
  label,
  onPress,
  kind = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[st.btn, st[`btn_${kind}` as const], disabled && { opacity: 0.5 }]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      <Text style={[st.btnText, st[`btnText_${kind}` as const]]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <View style={[st.card, { padding: 28, alignItems: 'center', gap: 6 }]}>
      <Text style={st.cardTitle}>{title}</Text>
      <Text style={[st.sub, { textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}

function Row({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) {
  return (
    <View style={st.kv}>
      <Text style={st.kvKey}>{k}</Text>
      {typeof v === 'string' || typeof v === 'number' ? (
        <Text style={[st.kvVal, strong && { fontFamily: fonts.interSemiBold }]}>{v}</Text>
      ) : (
        v
      )}
    </View>
  );
}

function Th({ cols }: { cols: [string, number | 'flex'][] }) {
  const n = useNarrow();
  if (n) return null;
  return (
    <View style={st.th}>
      {cols.map(([label, w]) => (
        <Text key={label} style={[st.thText, w === 'flex' ? { flex: 1 } : { width: w }]} numberOfLines={1}>
          {label}
        </Text>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- Overview
function Overview({ name, go }: { name: string; go: (s: string) => void }) {
  const n = useNarrow();
  const c = useLive(fetchCounts, 15000);
  const disputes = useLive(fetchDisputes, 15000);
  const recyclers = useLive(fetchRecyclersToCheck, 15000);
  const d = c.data;
  const kpis: [string, string | number, string, string][] = [
    ['Recyclers to check', d?.pendingRecyclers ?? '…', 'Waiting for approval', 'verifications'],
    ['Open disputes', d?.openDisputes ?? '…', 'Need a decision', 'disputes'],
    ['Pickups in progress', d?.activePickups ?? '…', `${d?.completedToday ?? 0} done today`, 'pickup_detail'],
    ['Accounts', d ? d.households + d.recyclers : '…', d ? `${d.households} households · ${d.recyclers} recyclers` : '', 'users'],
  ];
  const attention = [
    ...(disputes.data || [])
      .filter((x) => x.status === 'open')
      .map((x) => ({ item: `Dispute · ${x.pickup?.request_code || ''}`, who: x.opened_by_name, at: x.created_at, status: 'disputed', to: 'disputes' })),
    ...(recyclers.data || [])
      .filter((r) => r.verification_status === 'pending')
      .map((r) => ({ item: 'Recycler to check', who: r.business_name || r.owner_name, at: r.created_at, status: 'pending', to: 'verifications' })),
  ];
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <View style={st.page}>
      <Header
        title={`${greet}${name ? `, ${name}` : ''}`}
        sub={`${new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'short' })} · Abuja pilot`}
      />
      {c.error && <Text style={st.error}>{c.error}</Text>}
      <View style={st.kpiRow}>
        {kpis.map(([label, value, sub, to]) => (
          <TouchableOpacity key={label} style={[st.kpi, n && { minWidth: 140, padding: 14 }]} onPress={() => go(to)} activeOpacity={0.85}>
            <Text style={st.kpiLabel}>{label}</Text>
            <Text style={st.kpiValue}>{value}</Text>
            <Text style={st.kpiSub}>{sub}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={st.card}>
        <View style={st.cardHead}>
          <Text style={st.cardTitle}>Needs your attention</Text>
          <Text style={st.sub}>{attention.length} items</Text>
        </View>
        {attention.length === 0 ? (
          <Text style={[st.sub, { padding: 20 }]}>Nothing waiting. New disputes and recyclers to check will show here.</Text>
        ) : (
          <>
            <Th cols={[['Item', 'flex'], ['Who', 220], ['When', 130], ['Status', 110]]} />
            {attention.slice(0, 10).map((a, i) => (
              <TouchableOpacity key={i} style={[st.tr, n && st.trN]} onPress={() => go(a.to)}>
                <Text style={[st.td, st.tdStrong, n ? st.full : { flex: 1 }]}>{a.item}</Text>
                <Text style={[st.td, { width: 220 }]} numberOfLines={1}>{a.who}</Text>
                <Text style={[st.td, { width: 130 }]}>{when(a.at)}</Text>
                <View style={{ width: 110 }}><Badge status={a.status} label={a.status === 'disputed' ? 'Frozen' : 'To review'} /></View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Verifications
function Verifications() {
  const n = useNarrow();
  const feed = useLive(fetchRecyclersToCheck, 15000);
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const list = feed.data || [];
  const r: RecyclerToCheck | undefined = list.find((x) => x.user_id === sel) || list[0];
  const act = async (status: 'approved' | 'sent_back' | 'rejected') => {
    if (!r) return;
    if (status !== 'approved' && !note.trim()) return showToast('Write what they need to fix, so they know.');
    setBusy(true);
    const res = await setRecyclerVerification(r.user_id, status, note);
    setBusy(false);
    if (!res.ok) return showToast(res.message);
    showToast(status === 'approved' ? `${r.business_name || 'Recycler'} approved. They can now accept pickups.` : 'Sent back with your note.');
    setNote('');
    setSel(null);
    feed.refresh();
  };
  return (
    <View style={st.page}>
      <Header title="Verifications" sub={`${list.length} waiting · approved recyclers can accept pickups`} />
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      {list.length === 0 && !feed.loading ? (
        <Empty title="No recyclers waiting" text="New recycler sign-ups show here for you to check and approve." />
      ) : (
        <View style={[st.split, n && st.splitN]}>
          <View style={[st.card, { width: n ? '100%' : 300 }]}>
            {list.map((x) => (
              <TouchableOpacity
                key={x.user_id}
                style={[st.listItem, r?.user_id === x.user_id && st.listItemActive]}
                onPress={() => setSel(x.user_id)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={st.tdStrong} numberOfLines={1}>{x.business_name || x.owner_name || 'Recycler'}</Text>
                  <Text style={st.small}>{x.operation_size.replace('_', ' ')} · {(x.covered_areas || []).join(', ')}</Text>
                </View>
                <Badge status={x.verification_status} />
              </TouchableOpacity>
            ))}
          </View>
          {r && (
            <View style={[st.card, { flex: 1, padding: 20, gap: 14 }]}>
              <View>
                <Text style={st.cardTitle}>{r.business_name || r.owner_name}</Text>
                <Text style={st.sub}>Signed up {when(r.created_at)}</Text>
              </View>
              <View>
                <Row k="Owner" v={r.owner_name || '—'} />
                <Row k="Phone" v={r.phone || '—'} />
                <Row k="Yard address" v={r.yard_address || '—'} />
                <Row k="Areas" v={(r.covered_areas || []).join(', ') || '—'} />
                <Row k="Buys" v={(r.materials_bought || []).join(', ') || '—'} />
                <Row k="Minimum pickup" v={`${r.min_pickup_kg} kg`} />
                <Row k="Face check" v={r.face_verified ? 'Done' : 'Not done yet'} />
                <Row k="Licence check" v={r.licence_verified ? 'Done' : 'Not done yet'} />
                {!!r.verification_note && <Row k="Last note" v={r.verification_note} />}
              </View>
              <View style={st.notice}>
                <Text style={st.small}>
                  ID and licence photos aren’t uploaded in the app yet. Call the recycler on the number above to confirm
                  their details before approving.
                </Text>
              </View>
              <View>
                <Text style={st.label}>Note to the recycler (needed to send back)</Text>
                <TextInput
                  style={st.input}
                  placeholder="e.g. Please add your yard address"
                  placeholderTextColor={colors.disabled}
                  value={note}
                  onChangeText={setNote}
                />
              </View>
              <View style={st.btnRow}>
                <Btn label="Approve" onPress={() => act('approved')} disabled={busy} />
                <Btn label="Send back to fix" kind="outline" onPress={() => act('sent_back')} disabled={busy} />
                <Btn label="Reject" kind="danger" onPress={() => act('rejected')} disabled={busy} />
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Disputes
function Disputes() {
  const n = useNarrow();
  const feed = useLive(fetchDisputes, 15000);
  const [sel, setSel] = useState<string | null>(null);
  const [decision, setDecision] = useState<'pay_as_weighed' | 'adjust' | 'cancel'>('adjust');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const list = feed.data || [];
  const open = list.filter((d) => d.status === 'open');
  const d: AdminDispute | undefined = list.find((x) => x.id === sel) || open[0] || list[0];
  const p = d?.pickup;
  const decide = async () => {
    if (!d) return;
    if (!note.trim()) return showToast('Add a reason both sides will see.');
    setBusy(true);
    const res = await resolveDispute(d.id, decision, note, Number(amount.replace(/\D/g, '')));
    setBusy(false);
    if (!res.ok) return showToast(res.message);
    showToast('Decision saved. Both sides can see it.');
    setNote('');
    setAmount('');
    setSel(null);
    feed.refresh();
  };
  return (
    <View style={st.page}>
      <Header title="Disputes" sub={`${open.length} open · the money stays on hold until you decide`} />
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      {list.length === 0 && !feed.loading ? (
        <Empty title="No disputes" text="When a household or recycler reports a problem with a pickup, it shows here." />
      ) : (
        <View style={[st.split, n && st.splitN]}>
          <View style={[st.card, { width: n ? '100%' : 300 }]}>
            {list.map((x) => (
              <TouchableOpacity key={x.id} style={[st.listItem, d?.id === x.id && st.listItemActive]} onPress={() => setSel(x.id)}>
                <View style={{ flex: 1 }}>
                  <Text style={st.tdStrong}>{x.pickup?.request_code || 'Pickup'}</Text>
                  <Text style={st.small} numberOfLines={1}>{x.opened_by_name} · {when(x.created_at)}</Text>
                </View>
                <Badge status={x.status} />
              </TouchableOpacity>
            ))}
          </View>
          {d && p && (
            <View style={{ flex: 1, gap: 16 }}>
              <View style={[st.card, { padding: 20 }]}>
                <Text style={st.cardTitle}>Dispute · {p.request_code}</Text>
                <Text style={[st.sub, { marginBottom: 10 }]}>
                  {p.household_name} (household) and {p.recycler_name} (recycler)
                </Text>
                <Row k="Reported by" v={d.opened_by_name} />
                <Row k="Their reason" v={d.reason} />
                <Row k="Recycler’s offer" v={naira(p.estimated_payout_naira)} />
                <Row k="Weighed" v={p.verified_scale_weight_kg ? `${p.verified_scale_weight_kg} kg` : '—'} />
                <Row k="Amount sent to household" v={naira(p.final_payout_naira)} strong />
                <Row k="Pickup status" v={<Badge status={p.status} />} />
              </View>
              {d.status === 'open' ? (
                <View style={[st.card, { padding: 20, gap: 12 }]}>
                  <Text style={st.cardTitle}>Your decision</Text>
                  {(
                    [
                      ['pay_as_weighed', 'Pay as weighed', `Household gets ${naira(p.final_payout_naira)}`],
                      ['adjust', 'Adjust the amount', `A fair amount, up to the offer of ${naira(p.estimated_payout_naira)}`],
                      ['cancel', 'Cancel the pickup', 'The waste stays with the household'],
                    ] as const
                  ).map(([key, t, s]) => (
                    <TouchableOpacity
                      key={key}
                      style={[st.option, decision === key && st.optionActive]}
                      onPress={() => setDecision(key)}
                    >
                      <View style={[st.radio, decision === key && st.radioOn]} />
                      <View style={{ flex: 1 }}>
                        <Text style={st.tdStrong}>{t}</Text>
                        <Text style={st.small}>{s}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                  {decision === 'adjust' && (
                    <View>
                      <Text style={st.label}>New amount for the household (₦)</Text>
                      <TextInput
                        style={st.input}
                        keyboardType="number-pad"
                        placeholder={String(p.estimated_payout_naira)}
                        placeholderTextColor={colors.disabled}
                        value={amount}
                        onChangeText={setAmount}
                      />
                    </View>
                  )}
                  <View>
                    <Text style={st.label}>Reason · both sides see this</Text>
                    <TextInput
                      style={st.input}
                      placeholder="e.g. Part of the cardboard was wet, fair split at ₦100/kg"
                      placeholderTextColor={colors.disabled}
                      value={note}
                      onChangeText={setNote}
                    />
                  </View>
                  <Text style={st.small}>Saved to the audit log.</Text>
                  <Btn label={busy ? 'Saving…' : 'Confirm decision'} onPress={decide} disabled={busy} />
                </View>
              ) : (
                <View style={[st.card, { padding: 20 }]}>
                  <Text style={st.cardTitle}>Decided</Text>
                  <Row k="Decision" v={d.resolution_type || '—'} />
                  <Row k="Amount" v={naira(d.adjusted_payout_naira)} />
                  <Row k="Reason" v={d.resolution_note || '—'} />
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Pickups (lookup)
function Pickups() {
  const n = useNarrow();
  const [search, setSearch] = useState('');
  const feed = useLive(() => fetchPickups(search), 15000);
  const [sel, setSel] = useState<string | null>(null);
  const list = feed.data || [];
  const p: AdminPickup | undefined = list.find((x) => x.id === sel);
  return (
    <View style={st.page}>
      <Header
        title="Pickups"
        sub="Every pickup request, newest first"
        right={
          <TextInput
            style={[st.input, { width: 260 }]}
            placeholder="Search REQ-…"
            placeholderTextColor={colors.disabled}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => feed.refresh()}
            onBlur={() => feed.refresh()}
          />
        }
      />
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      {list.length === 0 && !feed.loading ? (
        <Empty title="No pickups yet" text="Requests from households show here as soon as they’re sent." />
      ) : (
        <View style={[st.split, n && st.splitN]}>
          <View style={[st.card, { flex: 1 }]}>
            <Th cols={[['Request', 100], ['Household', 'flex'], ['Recycler', 180], ['Amount', 100], ['Status', 110]]} />
            {list.map((x) => (
              <TouchableOpacity key={x.id} style={[st.tr, n && st.trN, sel === x.id && st.listItemActive]} onPress={() => setSel(x.id)}>
                <Text style={[st.td, st.tdStrong, { width: 100 }]}>{x.request_code}</Text>
                <Text style={[st.td, n ? st.full : { flex: 1 }]} numberOfLines={1}>{x.household_name}</Text>
                <Text style={[st.td, { width: 180 }]} numberOfLines={1}>{x.recycler_name}</Text>
                <Text style={[st.td, { width: 100 }]}>{naira(x.final_payout_naira ?? x.estimated_payout_naira)}</Text>
                <View style={{ width: 110 }}><Badge status={x.status} /></View>
              </TouchableOpacity>
            ))}
          </View>
          {p && (
            <View style={[st.card, { width: n ? '100%' : 340, padding: 20 }]}>
              <Text style={st.cardTitle}>Pickup · {p.request_code}</Text>
              <Text style={[st.sub, { marginBottom: 10 }]}>Sent {when(p.created_at)}</Text>
              <Row k="Status" v={<Badge status={p.status} />} />
              <Row k="Household" v={p.household_name} />
              <Row k="Phone" v={p.household_phone || '—'} />
              <Row k="Address" v={p.address || '—'} />
              <Row k="Recycler" v={p.recycler_name} />
              <Row k="Waste" v={`${p.materials?.[0]?.label || 'Recyclables'} · ~${p.estimated_weight_kg} kg`} />
              <Row k="Time" v={p.scheduled_window || '—'} />
              <Row k="Offer" v={naira(p.estimated_payout_naira)} />
              <Row k="Weighed" v={p.verified_scale_weight_kg ? `${p.verified_scale_weight_kg} kg` : '—'} />
              <Row k="Final amount" v={naira(p.final_payout_naira)} strong />
              <Row k="Last update" v={when(p.updated_at)} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- Users
function Users() {
  const n = useNarrow();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'household' | 'recycler' | 'suspended'>('all');
  const feed = useLive(() => fetchUsers(search), 15000);
  const [sel, setSel] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [tempPw, setTempPw] = useState<{ id: string; pw: string } | null>(null);
  const resets = useLive(fetchResetRequests, 20000);
  const all = feed.data || [];
  const resetPw = async () => {
    if (!u) return;
    setBusy(true);
    const r = await resetUserPassword(u.id);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    setTempPw({ id: u.id, pw: r.data.temp_password });
    resets.refresh();
  };
  const list = all.filter((u) =>
    filter === 'all' ? true : filter === 'suspended' ? u.status === 'suspended' : u.role === filter
  );
  const u: AdminUser | undefined = list.find((x) => x.id === sel);
  const toggle = async () => {
    if (!u) return;
    if (u.role === 'admin') return showToast('Admin accounts are managed in Supabase.');
    const next = u.status === 'active' ? 'suspended' : 'active';
    if (next === 'suspended' && !reason.trim()) return showToast('Write why you’re suspending this account.');
    setBusy(true);
    const r = await setUserStatus(u.id, next, reason);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    showToast(next === 'suspended' ? 'Account suspended. They can’t sign in.' : 'Account reactivated.');
    setReason('');
    feed.refresh();
  };
  const tab = (k: typeof filter, label: string, n: number) => (
    <TouchableOpacity key={k} style={[st.chip, filter === k && st.chipActive]} onPress={() => setFilter(k)}>
      <Text style={[st.chipText, filter === k && st.chipTextActive]}>{label} {n}</Text>
    </TouchableOpacity>
  );
  return (
    <View style={st.page}>
      <Header
        title="Users"
        sub="Households and recyclers in the Abuja pilot"
        right={
          <TextInput
            style={[st.input, { width: 260 }]}
            placeholder="Search name or phone"
            placeholderTextColor={colors.disabled}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => feed.refresh()}
            onBlur={() => feed.refresh()}
          />
        }
      />
      <View style={st.btnRow}>
        {tab('all', 'All', all.length)}
        {tab('household', 'Households', all.filter((x) => x.role === 'household').length)}
        {tab('recycler', 'Recyclers', all.filter((x) => x.role === 'recycler').length)}
        {tab('suspended', 'Suspended', all.filter((x) => x.status === 'suspended').length)}
      </View>
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      {(resets.data || []).length > 0 && (
        <View style={[st.card, { padding: 16, marginBottom: 12, gap: 8 }]}>
          <Text style={st.cardTitle}>Forgot password · {(resets.data || []).length} waiting</Text>
          <Text style={st.small}>
            Call each number from the account phone, check it's really them (name, area, a recent pickup), then open the account below and tap Reset password.
          </Text>
          {(resets.data || []).map((r) => {
            const match = all.find((x) => x.phone === r.phone);
            return (
              <TouchableOpacity
                key={r.id}
                style={[st.tr, n && st.trN]}
                onPress={() => {
                  if (match) {
                    setFilter('all');
                    setSel(match.id);
                  } else setSearch(r.phone.replace('+234', '0'));
                }}
              >
                <Text style={[st.td, st.tdStrong, { width: 170 }]}>{r.phone.replace('+234', '0')}</Text>
                <Text style={[st.td, n ? st.full : { flex: 1 }]} numberOfLines={1}>{match?.full_name || 'Open account'}</Text>
                <Text style={[st.td, { width: 140 }]}>{when(r.created_at)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <View style={[st.split, n && st.splitN]}>
        <View style={[st.card, { flex: 1 }]}>
          <Th cols={[['Name', 'flex'], ['Type', 110], ['Phone', 160], ['Joined', 120], ['Status', 110]]} />
          {list.length === 0 ? (
            <Text style={[st.sub, { padding: 20 }]}>No accounts here yet.</Text>
          ) : (
            list.map((x) => (
              <TouchableOpacity key={x.id} style={[st.tr, n && st.trN, sel === x.id && st.listItemActive]} onPress={() => setSel(x.id)}>
                <Text style={[st.td, st.tdStrong, n ? st.full : { flex: 1 }]} numberOfLines={1}>{x.full_name || '—'}</Text>
                <Text style={[st.td, { width: 110, textTransform: 'capitalize' }]}>{x.role}</Text>
                <Text style={[st.td, { width: 160 }]}>{x.phone || x.email || '—'}</Text>
                <Text style={[st.td, { width: 120 }]}>{new Date(x.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</Text>
                <View style={{ width: 110 }}><Badge status={x.status} /></View>
              </TouchableOpacity>
            ))
          )}
        </View>
        {u && (
          <View style={[st.card, { width: n ? '100%' : 340, padding: 20, gap: 12 }]}>
            <View>
              <Text style={st.cardTitle}>{u.full_name || '—'}</Text>
              <Text style={[st.sub, { textTransform: 'capitalize' }]}>{u.role} · joined {when(u.created_at)}</Text>
            </View>
            <View>
              <Row k="Phone" v={u.phone || '—'} />
              <Row k="Email" v={u.email || '—'} />
              <Row k="Area" v={u.area || '—'} />
              <Row k="Status" v={<Badge status={u.status} />} />
              {!!u.suspended_reason && <Row k="Reason" v={u.suspended_reason} />}
            </View>
            {u.role !== 'admin' && (
              <>
                {u.status === 'active' && (
                  <View>
                    <Text style={st.label}>Reason for suspending</Text>
                    <TextInput
                      style={st.input}
                      placeholder="e.g. Asked for payment outside the app"
                      placeholderTextColor={colors.disabled}
                      value={reason}
                      onChangeText={setReason}
                    />
                  </View>
                )}
                <View style={{ gap: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <Text style={st.label}>Forgot their password?</Text>
                  {tempPw?.id === u.id ? (
                    <View style={{ gap: 4 }}>
                      <Text style={st.small}>New temporary password — read it to them on the phone now. It won't be shown again:</Text>
                      <Text selectable style={[st.cardTitle, { fontSize: 22, letterSpacing: 1 }]}>{tempPw.pw}</Text>
                      <Text style={st.small}>They sign in with their phone number and this password.</Text>
                    </View>
                  ) : (
                    <>
                      <Text style={st.small}>Only after you've called them on {u.phone || 'their number'} and checked it's them.</Text>
                      <Btn label={busy ? 'Working…' : 'Reset password'} kind="outline" onPress={resetPw} disabled={busy} />
                    </>
                  )}
                </View>
                <Text style={st.small}>Suspending stops them signing in. Saved to the audit log.</Text>
                <Btn
                  label={busy ? 'Saving…' : u.status === 'active' ? 'Suspend account' : 'Reactivate account'}
                  kind={u.status === 'active' ? 'danger' : 'primary'}
                  onPress={toggle}
                  disabled={busy}
                />
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Market rates
function Rates() {
  const n = useNarrow();
  const feed = useLive(fetchRates, 30000);
  const [sel, setSel] = useState<string | null>(null);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [busy, setBusy] = useState(false);
  const list = feed.data || [];
  const r: MarketRate | undefined = list.find((x) => x.bucket_id === sel);
  const pick = (x: MarketRate) => {
    setSel(x.bucket_id);
    setMin(String(x.min_rate_naira));
    setMax(String(x.max_rate_naira));
  };
  const save = async () => {
    if (!r) return;
    setBusy(true);
    const res = await saveRate(r.bucket_id, Number(min), Number(max));
    setBusy(false);
    if (!res.ok) return showToast(res.message);
    showToast(`${r.material_name}: households now see ₦${min}–₦${max}/kg.`);
    feed.refresh();
  };
  return (
    <View style={st.page}>
      <Header title="Market rates" sub="Guide prices households see. Each recycler still sets their own price." />
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      <View style={[st.split, n && st.splitN]}>
        <View style={[st.card, { flex: 1 }]}>
          <Th cols={[['Material', 'flex'], ['Guide range', 160], ['Average', 110], ['Changed', 140]]} />
          {list.map((x) => (
            <TouchableOpacity key={x.bucket_id} style={[st.tr, n && st.trN, sel === x.bucket_id && st.listItemActive]} onPress={() => pick(x)}>
              <View style={n ? st.full : { flex: 1 }}>
                <Text style={[st.td, st.tdStrong]}>{x.material_name}</Text>
                <Text style={st.small} numberOfLines={1}>{x.local_examples}</Text>
              </View>
              <Text style={[st.td, { width: 160 }]}>₦{x.min_rate_naira}–₦{x.max_rate_naira}</Text>
              <Text style={[st.td, { width: 110 }]}>₦{x.avg_rate_naira}</Text>
              <Text style={[st.td, { width: 140 }]}>{when(x.updated_at)}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {r ? (
          <View style={[st.card, { width: n ? '100%' : 340, padding: 20, gap: 12 }]}>
            <Text style={st.cardTitle}>Edit · {r.material_name}</Text>
            <View style={st.btnRow}>
              <View style={{ flex: 1 }}>
                <Text style={st.label}>Lowest ₦/kg</Text>
                <TextInput style={st.input} keyboardType="number-pad" value={min} onChangeText={setMin} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.label}>Highest ₦/kg</Text>
                <TextInput style={st.input} keyboardType="number-pad" value={max} onChangeText={setMax} />
              </View>
            </View>
            <View style={st.notice}>
              <Text style={st.small}>Households will see</Text>
              <Text style={st.tdStrong}>Recyclers near you pay ₦{min || 0}–₦{max || 0}/kg</Text>
            </View>
            <Text style={st.small}>Saved to the audit log.</Text>
            <Btn label={busy ? 'Saving…' : 'Save new range'} onPress={save} disabled={busy} />
          </View>
        ) : (
          <View style={[st.card, { width: n ? '100%' : 340, padding: 20 }]}>
            <Text style={st.sub}>Pick a material to change its guide range.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Payments (cash-outs)
function Payments() {
  const n = useNarrow();
  const feed = useLive(fetchCashouts, 15000);
  const [sel, setSel] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const list = feed.data || [];
  const c: AdminCashout | undefined = list.find((x) => x.id === sel);
  const waiting = list.filter((x) => x.status === 'pending');
  const decide = async (paid: boolean) => {
    if (!c) return;
    if (!paid && !note.trim()) return showToast('Add a reason the user will see.');
    setBusy(true);
    const r = await decideCashout(c.id, paid, note.trim());
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    showToast(paid ? 'Marked as paid.' : 'Failed. The money is back in their wallet.');
    setNote('');
    setSel(null);
    feed.refresh();
  };
  return (
    <View style={st.page}>
      <Header
        title="Payments"
        sub={`Cash-outs to bank accounts · ${waiting.length} waiting. Test mode: marking paid sends no real money.`}
      />
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      <View style={[st.split, n && st.splitN]}>
        <View style={[st.card, { flex: 1 }]}>
          <Th cols={[['Person', 'flex'], ['Amount', 110], ['Bank', 170], ['Status', 110], ['Asked', 130]]} />
          {list.length === 0 ? (
            <Text style={[st.sub, { padding: 16 }]}>No cash-outs yet.</Text>
          ) : (
            list.map((x) => (
              <TouchableOpacity key={x.id} style={[st.tr, n && st.trN, sel === x.id && st.listItemActive]} onPress={() => setSel(x.id)}>
                <View style={n ? st.full : { flex: 1 }}>
                  <Text style={[st.td, st.tdStrong]}>{x.name}</Text>
                  <Text style={st.small}>{x.role}{x.is_test ? ' · test' : ''}</Text>
                </View>
                <Text style={[st.td, { width: 110 }]}>{naira(x.amount_naira)}</Text>
                <Text style={[st.td, { width: 170 }]} numberOfLines={1}>
                  {x.bank_name ? `${x.bank_name} ····${(x.account_number || '').slice(-4)}` : '—'}
                </Text>
                <View style={{ width: 110 }}>
                  <Badge
                    status={x.status === 'completed' ? 'completed' : x.status === 'failed' ? 'cancelled' : 'pending'}
                    label={x.status === 'completed' ? 'Paid' : x.status === 'failed' ? 'Failed' : 'Waiting'}
                  />
                </View>
                <Text style={[st.td, { width: 130 }]}>{when(x.created_at)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
        {c ? (
          <View style={[st.card, { width: n ? '100%' : 340, padding: 20, gap: 10 }]}>
            <Text style={st.cardTitle}>Cash-out · {naira(c.amount_naira)}</Text>
            <Row k="Person" v={`${c.name} (${c.role})`} />
            <Row k="Phone" v={c.phone || '—'} />
            <Row k="Bank" v={c.bank_name || '—'} />
            <Row k="Account" v={c.account_number || '—'} strong />
            <Row k="Name on account" v={c.account_name || '—'} />
            <Row k="Asked" v={when(c.created_at)} />
            {c.status === 'pending' ? (
              <>
                <View style={st.notice}>
                  <Text style={st.small}>
                    {c.is_test
                      ? 'Test mode: “Mark paid” only updates the app. No real transfer is made.'
                      : 'Send the transfer first, then mark it paid with the transfer reference.'}
                  </Text>
                </View>
                <Text style={st.label}>{c.is_test ? 'Note (optional to pay, needed to fail)' : 'Transfer reference or reason'}</Text>
                <TextInput style={st.input} value={note} onChangeText={setNote} placeholder="e.g. Wrong account name" />
                <View style={st.btnRow}>
                  <Btn label="Fail · return money" kind="danger" onPress={() => decide(false)} disabled={busy} />
                  <Btn label={busy ? 'Saving…' : 'Mark paid'} onPress={() => decide(true)} disabled={busy} />
                </View>
              </>
            ) : (
              <Text style={st.sub}>
                {c.status === 'completed' ? 'Paid' : `Failed · ${c.failure_reason || ''}`}
                {c.decided_at ? ` · ${when(c.decided_at)}` : ''}
              </Text>
            )}
          </View>
        ) : (
          <View style={[st.card, { width: n ? '100%' : 340, padding: 20 }]}>
            <Text style={st.sub}>Pick a cash-out to see the bank details and decide.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- Audit log
function Audit() {
  const n = useNarrow();
  const feed = useLive(fetchAudit, 20000);
  const list = feed.data || [];
  const detail = (d: Record<string, any>) =>
    d.from && d.to
      ? `${d.from} → ${d.to}`
      : d.note || d.reason || d.business || d.name || (d.amount_naira ? naira(d.amount_naira) : '');
  return (
    <View style={st.page}>
      <Header title="Audit log" sub="Every admin action, with who did it and when. Nobody can edit this list." />
      {feed.error && <Text style={st.error}>{feed.error}</Text>}
      <View style={st.card}>
        <Th cols={[['Time', 150], ['Admin', 140], ['Action', 'flex'], ['On', 160], ['Details', 260]]} />
        {list.length === 0 ? (
          <Text style={[st.sub, { padding: 20 }]}>No admin actions yet.</Text>
        ) : (
          list.map((a) => (
            <View key={a.id} style={[st.tr, n && st.trN]}>
              <Text style={[st.td, { width: 150 }]}>{when(a.created_at)}</Text>
              <Text style={[st.td, { width: 140 }]} numberOfLines={1}>{a.actor_name}</Text>
              <Text style={[st.td, st.tdStrong, n ? st.full : { flex: 1 }]} numberOfLines={1}>{a.action}</Text>
              <Text style={[st.td, { width: 160 }]} numberOfLines={1}>{a.target_type} {a.target_type === 'pickup' ? a.target_id : ''}</Text>
              <Text style={[st.td, { width: 260 }]} numberOfLines={1}>{detail(a.details || {})}</Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

/** "Not connected yet" for sections that need wallets or tables we don't have yet. */
export function NotConnected({ title }: { title: string }) {
  const why: Record<string, string> = {
    Approvals: 'Second-admin approvals are for big money decisions. They come with wallets and payouts.',
    'Failed payout': 'Failed payouts show once cash-outs go through a payment provider.',
    Support: 'The support inbox needs its own chat setup. Until then, households and recyclers reach you by phone.',
    Reports: 'Private reports from users need their own form and table. Disputes about pickups are already live.',
    Content: 'Tips and notices are still written in the app code. Editing them here comes later.',
  };
  return (
    <View style={st.page}>
      <Header title={title} />
      <Empty title="Not connected yet" text={why[title] || 'This section isn’t connected to real data yet.'} />
    </View>
  );
}

export default function LiveAdmin({
  section,
  adminName,
  go,
}: {
  section: LiveSection;
  adminName: string;
  go: (s: string) => void;
}) {
  switch (section) {
    case 'overview':
      return <Overview name={adminName} go={go} />;
    case 'verifications':
      return <Verifications />;
    case 'disputes':
      return <Disputes />;
    case 'pickup_detail':
      return <Pickups />;
    case 'users':
      return <Users />;
    case 'market_rates':
      return <Rates />;
    case 'payments':
      return <Payments />;
    case 'audit_log':
      return <Audit />;
  }
}

const st = StyleSheet.create({
  page: { gap: 24 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 24, flexWrap: 'wrap' },
  title: { fontFamily: fonts.manropeBold, fontSize: 24, lineHeight: 32, color: colors.ink },
  sub: { fontFamily: fonts.interRegular, fontSize: 14, lineHeight: 20, color: colors.inkMuted },
  small: { fontFamily: fonts.interRegular, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  error: { fontFamily: fonts.interMedium, fontSize: 14, color: colors.errorText },
  kpiRow: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  kpi: {
    flex: 1,
    minWidth: 180,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 6,
  },
  kpiLabel: { fontFamily: fonts.interMedium, fontSize: 13, color: colors.inkMuted },
  kpiValue: { fontFamily: fonts.manropeBold, fontSize: 28, lineHeight: 34, color: colors.ink },
  kpiSub: { fontFamily: fonts.interRegular, fontSize: 13, color: colors.inkMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  cardTitle: { fontFamily: fonts.interSemiBold, fontSize: 16, lineHeight: 22, color: colors.ink },
  split: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  splitN: { flexDirection: 'column', alignItems: 'stretch' },
  trN: { flexWrap: 'wrap', columnGap: 14, rowGap: 4, paddingHorizontal: 14, paddingVertical: 12, alignItems: 'flex-start' },
  full: { width: '100%' },
  th: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    height: 40,
    paddingHorizontal: 20,
    backgroundColor: colors.surfaceSunken,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  thText: { fontFamily: fonts.interMedium, fontSize: 12, color: colors.inkMuted },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    minHeight: 56,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  td: { fontFamily: fonts.interRegular, fontSize: 14, color: colors.ink },
  tdStrong: { fontFamily: fonts.interMedium, fontSize: 14, color: colors.ink },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  listItemActive: { backgroundColor: colors.brandWash, borderLeftWidth: 3, borderLeftColor: colors.action },
  kv: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  kvKey: { fontFamily: fonts.interRegular, fontSize: 14, color: colors.inkMuted },
  kvVal: { fontFamily: fonts.interRegular, fontSize: 14, color: colors.ink, textAlign: 'right', flexShrink: 1 },
  notice: { backgroundColor: colors.surfaceSunken, borderRadius: 8, padding: 12, gap: 4 },
  label: { fontFamily: fonts.interMedium, fontSize: 13, color: colors.ink, marginBottom: 6 },
  input: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    paddingHorizontal: 12,
    fontFamily: fonts.interRegular,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  btnRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  btn: { height: 40, borderRadius: 8, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btn_primary: { backgroundColor: colors.action },
  btn_outline: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  btn_danger: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.errorText },
  btnText: { fontFamily: fonts.interSemiBold, fontSize: 14 },
  btnText_primary: { color: colors.onAction },
  btnText_outline: { color: colors.ink },
  btnText_danger: { color: colors.errorText },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: { borderColor: colors.action, backgroundColor: colors.brandWash },
  radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.border },
  radioOn: { borderColor: colors.action, backgroundColor: colors.action },
  chip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.brandTint, borderColor: colors.brandTint },
  chipText: { fontFamily: fonts.interMedium, fontSize: 13, color: colors.inkMuted },
  chipTextActive: { color: colors.action, fontFamily: fonts.interSemiBold },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, flexShrink: 0 },
  badge_green: { backgroundColor: colors.brandTint },
  badge_amber: { backgroundColor: colors.pendingBg },
  badge_red: { backgroundColor: colors.errorBg },
  badge_grey: { backgroundColor: colors.surfaceSunken },
  badgeText: {
    fontFamily: fonts.interSemiBold,
    fontSize: 12,
    lineHeight: 16,
    ...(Platform.OS === 'web' ? ({ whiteSpace: 'nowrap' } as any) : null),
  },
  badgeText_green: { color: colors.action },
  badgeText_amber: { color: colors.pendingText },
  badgeText_red: { color: colors.errorText },
  badgeText_grey: { color: colors.inkMuted },
});
