import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Wallet } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { BottomNavBar } from '@/components/common/BottomNavBar';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { WalletCard } from '@/components/common/WalletCard';
import { colors, fonts } from '@/theme';
import { useLive, naira } from '@/utils/pickups';
import { when } from '@/utils/admin';
import { showToast } from '@/utils/toast';
import {
  BANKS,
  addTestMoney,
  fetchWallet,
  requestCashout,
  saveBankDetails,
  txLabel,
} from '@/utils/wallet';
import { Button, Card, Empty, Note, Row, Section, Title, ui } from './ui';

type Panel = null | 'cashout' | 'bank' | 'topup';

/**
 * Wallet with escrow.
 * Recycler: money they add → held when they accept a pickup → paid to the household when the
 * household accepts the weighed amount (leftover comes back), or returned if it's cancelled.
 * Household: money held for them shows as "On the way"; paid sales land in Available and can be cashed out.
 */
export function LiveWallet({ role }: { role: 'household' | 'recycler' }) {
  const router = useRouter();
  const feed = useLive(fetchWallet, 15000, true);
  const isHH = role === 'household';
  const [panel, setPanel] = useState<Panel>(null);
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState('');
  const [acct, setAcct] = useState('');
  const [acctName, setAcctName] = useState('');
  const [busy, setBusy] = useState(false);

  const w = feed.data?.wallet || null;
  const txs = feed.data?.txs || [];
  const test = (feed.data?.mode || 'test') === 'test';
  const hasBank = !!(w?.bank_name && w?.account_number && w?.account_name);

  useEffect(() => {
    if (!w) return;
    setBank(w.bank_name || '');
    setAcct(w.account_number || '');
    setAcctName(w.account_name || '');
  }, [w?.bank_name, w?.account_number, w?.account_name]);

  const pendingCashouts = useMemo(
    () => txs.filter((t) => t.tx_type === 'cashout' && t.status === 'pending'),
    [txs]
  );

  const open = (p: Panel) => {
    setAmount('');
    setPanel(panel === p ? null : p);
  };

  const doTopup = async () => {
    const n = Number(amount.replace(/\D/g, ''));
    if (!n) return showToast('Enter an amount.');
    setBusy(true);
    const r = await addTestMoney(n);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    showToast(`Added ${naira(n)} test money.`);
    setPanel(null);
    feed.refresh();
  };

  const doCashout = async () => {
    const n = Number(amount.replace(/\D/g, ''));
    if (!n) return showToast('Enter an amount.');
    setBusy(true);
    const r = await requestCashout(n);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    showToast(
      test
        ? `Cash-out of ${naira(n)} requested. In test mode EcoSmart marks it paid; no real transfer is made.`
        : `Cash-out of ${naira(n)} requested.`
    );
    setPanel(null);
    feed.refresh();
  };

  const doBank = async () => {
    setBusy(true);
    const r = await saveBankDetails(bank, acct, acctName);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    showToast('Bank details saved.');
    setPanel(null);
    feed.refresh();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      {isHH ? (
        <AppHeader showBack title="My wallet" rightAction="bell" />
      ) : (
        <AppHeader
          showWave
          rightAction="bell"
          onPressBell={() => router.push('/recycler/notifications' as any)}
        />
      )}
      <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
        {!isHH && (
          <Title sub="Money you add pays households safely: it's held when you accept and released when they accept the weight.">
            Wallet
          </Title>
        )}

        {test && (
          <View style={styles.testBanner}>
            <Text style={styles.testTitle}>Test mode · no real money</Text>
            <Text style={styles.testText}>
              EcoSmart is still connecting a licensed payment partner. Balances here are for trying the app; nothing
              is sent to a bank yet.
            </Text>
          </View>
        )}

        {feed.error && <Note>{feed.error}</Note>}

        <WalletCard
          title={isHH ? 'My wallet' : 'Recycler wallet'}
          balanceLabel="Available"
          balance={naira(w?.balance_naira ?? 0)}
          stats={
            isHH
              ? [
                  {
                    label: 'On the way',
                    value: naira(w?.pending_naira ?? 0),
                    detail: 'Held by recyclers for you',
                    held: true,
                  },
                  { label: 'Earned', value: naira(w?.total_earned_naira ?? 0), detail: 'All time' },
                ]
              : [
                  {
                    label: 'Held',
                    value: naira(w?.pending_naira ?? 0),
                    detail: 'For accepted pickups',
                    held: true,
                  },
                  {
                    label: 'Paid out',
                    value: naira(
                      txs.filter((t) => t.tx_type === 'escrow_release').reduce((n, t) => n + t.amount_naira, 0)
                    ),
                    detail: 'To households',
                  },
                ]
          }
          style={{ marginBottom: 12 }}
        />

        <View style={styles.actions}>
          {!isHH && (
            <Button
              label={test ? 'Add test money' : 'Add money'}
              onPress={() => (test ? open('topup') : showToast('Adding money comes with the payment partner.'))}
              style={{ flex: 1 }}
            />
          )}
          <Button
            label="Cash out"
            kind={isHH ? 'primary' : 'outline'}
            onPress={() => (hasBank ? open('cashout') : open('bank'))}
            style={{ flex: 1 }}
          />
        </View>

        {panel === 'topup' && (
          <Card style={styles.panel}>
            <Text style={styles.panelTitle}>Add test money</Text>
            <Text style={styles.label}>Amount (₦)</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder="e.g. 20000"
              value={amount}
              onChangeText={setAmount}
            />
            <View style={styles.chips}>
              {[5000, 20000, 50000].map((n) => (
                <TouchableOpacity key={n} style={styles.chip} onPress={() => setAmount(String(n))}>
                  <Text style={styles.chipText}>{naira(n)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Button label={busy ? 'Adding…' : 'Add'} onPress={doTopup} disabled={busy} />
          </Card>
        )}

        {panel === 'cashout' && (
          <Card style={styles.panel}>
            <Text style={styles.panelTitle}>Cash out</Text>
            <Text style={styles.small}>
              To {w?.bank_name} ····{(w?.account_number || '').slice(-4)} · {w?.account_name}
            </Text>
            <Text style={styles.label}>Amount (₦) · up to {naira(w?.balance_naira ?? 0)}</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder="At least ₦500"
              value={amount}
              onChangeText={setAmount}
            />
            <TouchableOpacity onPress={() => setAmount(String(w?.balance_naira ?? 0))}>
              <Text style={styles.link}>Use everything</Text>
            </TouchableOpacity>
            <Button label={busy ? 'Sending…' : 'Cash out'} onPress={doCashout} disabled={busy} />
            <TouchableOpacity onPress={() => setPanel('bank')}>
              <Text style={[styles.link, { textAlign: 'center' }]}>Change bank details</Text>
            </TouchableOpacity>
          </Card>
        )}

        {panel === 'bank' && (
          <Card style={styles.panel}>
            <Text style={styles.panelTitle}>Where should we send your money?</Text>
            <Text style={styles.label}>Bank</Text>
            <View style={styles.chips}>
              {BANKS.map((b) => (
                <TouchableOpacity
                  key={b}
                  style={[styles.chip, bank === b && styles.chipOn]}
                  onPress={() => setBank(b)}
                >
                  <Text style={[styles.chipText, bank === b && styles.chipTextOn]}>{b}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Account number</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="10 digits"
              value={acct}
              onChangeText={(t) => setAcct(t.replace(/\D/g, ''))}
            />
            <Text style={styles.label}>Name on the account</Text>
            <TextInput style={styles.input} placeholder="As your bank shows it" value={acctName} onChangeText={setAcctName} />
            <Button label={busy ? 'Saving…' : 'Save bank details'} onPress={doBank} disabled={busy} />
          </Card>
        )}

        {pendingCashouts.length > 0 && (
          <Note>
            {`${pendingCashouts.length} cash-out${pendingCashouts.length > 1 ? 's' : ''} being processed. `}
            {test ? 'In test mode an EcoSmart admin marks it paid; no real transfer is made.' : 'It usually arrives within a day.'}
          </Note>
        )}

        <Section>History</Section>
        {txs.length === 0 ? (
          <Card>
            <Empty
              icon={<Wallet size={24} color={colors.action} />}
              title="Nothing yet"
              text={
                isHH
                  ? 'When a recycler accepts your request, the money is held for you. It lands here when you accept the weighed amount.'
                  : 'Add money, then accept a pickup. The estimate is held until the household accepts the weight.'
              }
            />
          </Card>
        ) : (
          <Card>
            {txs.map((t, i) => {
              const l = txLabel(t, isHH);
              const amt = Math.abs(t.amount_naira);
              return (
                <Row
                  key={t.id}
                  left={l.title}
                  sub={`${l.sub} · ${when(t.created_at)}`}
                  right={`${l.sign}${naira(amt)}`}
                  rightStyle={{
                    color:
                      t.status === 'failed' ? colors.inkMuted : l.sign === '+' ? colors.action : colors.ink,
                    textDecorationLine: t.status === 'failed' ? 'line-through' : 'none',
                  }}
                  onPress={
                    t.pickup_id
                      ? () =>
                          router.push(
                            (isHH ? `/pickup/${t.pickup_id}` : `/recycler/pickup?id=${t.pickup_id}`) as any
                          )
                      : undefined
                  }
                  last={i === txs.length - 1}
                />
              );
            })}
          </Card>
        )}
      </ScrollView>
      {isHH ? <BottomNavBar activeTab="home" /> : <RecyclerBottomNavBar activeTab="wallet" />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  testBanner: {
    backgroundColor: '#FFF6E0',
    borderColor: '#F2D48A',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  testTitle: { fontFamily: fonts.interSemiBold, fontSize: 14, color: '#7A5300', marginBottom: 2 },
  testText: { fontFamily: fonts.interRegular, fontSize: 13, color: '#7A5300', lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  panel: { padding: 16, gap: 8, marginBottom: 12 },
  panelTitle: { fontFamily: fonts.interSemiBold, fontSize: 16, color: colors.ink },
  label: { fontFamily: fonts.interMedium, fontSize: 13, color: colors.inkMuted, marginTop: 4 },
  small: { fontFamily: fonts.interRegular, fontSize: 13, color: colors.inkMuted },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontFamily: fonts.interRegular,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.brandWash, borderColor: colors.action },
  chipText: { fontFamily: fonts.interMedium, fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.action },
  link: { fontFamily: fonts.interSemiBold, fontSize: 14, color: colors.action, paddingVertical: 6 },
});

export default LiveWallet;
