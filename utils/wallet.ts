import { supabase } from '@/lib/supabase';
import type { Result } from './pickups';

/**
 * Wallet with escrow. While payments_mode is 'test' no real money moves:
 * recyclers add test money and an admin marks cash-outs as paid.
 */
export type WalletRow = {
  user_id: string;
  balance_naira: number;
  pending_naira: number;
  total_earned_naira: number;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
};

export type WalletTx = {
  id: string;
  pickup_id: string | null;
  tx_type:
    | 'pickup_earning'
    | 'cashout'
    | 'dispute_adjustment'
    | 'refund'
    | 'topup'
    | 'escrow_hold'
    | 'escrow_release'
    | 'escrow_refund';
  amount_naira: number;
  status: 'pending' | 'completed' | 'failed';
  is_test: boolean;
  note: string | null;
  failure_reason: string | null;
  created_at: string;
};

export type WalletData = { wallet: WalletRow | null; txs: WalletTx[]; mode: 'test' | 'live' };

const clean = (m: string) => m.replace(/^.*?ERROR:\s*/i, '').trim();

export async function fetchWallet(): Promise<Result<WalletData>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in to see your wallet.' };
  const [w, t, m] = await Promise.all([
    supabase.from('wallets').select('*').eq('user_id', u.user.id).maybeSingle(),
    supabase
      .from('wallet_transactions')
      .select('id, pickup_id, tx_type, amount_naira, status, is_test, note, failure_reason, created_at')
      .eq('user_id', u.user.id)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase.rpc('payments_mode'),
  ]);
  if (w.error) return { ok: false, message: 'Couldn’t load your wallet. Check your connection.' };
  return {
    ok: true,
    data: {
      wallet: (w.data as WalletRow) || null,
      txs: ((t.data as WalletTx[]) || []),
      mode: m.data === 'live' ? 'live' : 'test',
    },
  };
}

export async function addTestMoney(amount: number): Promise<Result<number>> {
  const { data, error } = await supabase.rpc('add_test_money', { p_amount: Math.round(amount) });
  if (error) return { ok: false, message: clean(error.message) };
  return { ok: true, data: data as number };
}

export async function requestCashout(amount: number): Promise<Result<string>> {
  const { data, error } = await supabase.rpc('request_cashout', { p_amount: Math.round(amount) });
  if (error) return { ok: false, message: clean(error.message) };
  return { ok: true, data: data as string };
}

export async function saveBankDetails(bank: string, accountNumber: string, accountName: string): Promise<Result<true>> {
  const num = accountNumber.replace(/\D/g, '');
  if (!bank.trim()) return { ok: false, message: 'Choose your bank.' };
  if (num.length !== 10) return { ok: false, message: 'Account numbers have 10 digits.' };
  if (accountName.trim().length < 3) return { ok: false, message: 'Enter the name on the account.' };
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in again.' };
  const { error } = await supabase
    .from('wallets')
    .update({ bank_name: bank.trim(), account_number: num, account_name: accountName.trim() })
    .eq('user_id', u.user.id);
  if (error) return { ok: false, message: 'Couldn’t save your bank details. Try again.' };
  return { ok: true, data: true };
}

export const BANKS = [
  'OPay',
  'Moniepoint',
  'PalmPay',
  'Kuda',
  'Access Bank',
  'First Bank',
  'GTBank',
  'UBA',
  'Zenith Bank',
  'Fidelity Bank',
  'FCMB',
  'Union Bank',
  'Sterling Bank',
  'Wema Bank',
  'Polaris Bank',
  'Stanbic IBTC',
  'Ecobank',
  'Keystone Bank',
  'Jaiz Bank',
  'Other',
];

/** How a transaction reads in the history list, and whether money came in (+) or went out (−). */
export function txLabel(t: WalletTx, isHousehold: boolean): { title: string; sign: '+' | '−' | ''; sub: string } {
  const note = t.note || '';
  switch (t.tx_type) {
    case 'topup':
      return { title: 'Money added', sign: '+', sub: t.is_test ? 'Test money' : note };
    case 'escrow_hold':
      return { title: 'Held for a pickup', sign: '−', sub: note.replace('Held for ', '') + ' · kept safe until the sale is done' };
    case 'escrow_release':
      return { title: 'Paid to household', sign: '', sub: note.replace('Paid for ', '') + ' · from the held money' };
    case 'escrow_refund':
      return { title: 'Hold returned', sign: '+', sub: note };
    case 'pickup_earning':
      return { title: 'Sale paid', sign: '+', sub: note.replace('Sale ', '') };
    case 'cashout':
      return {
        title: 'Cash-out',
        sign: '−',
        sub:
          t.status === 'pending'
            ? `${note} · being sent`
            : t.status === 'failed'
            ? `Didn’t go through, money returned${t.failure_reason ? ` · ${t.failure_reason}` : ''}`
            : `${note} · sent`,
      };
    case 'dispute_adjustment':
      return { title: 'EcoSmart decision', sign: t.amount_naira < 0 ? '−' : '+', sub: note };
    default:
      return { title: isHousehold ? 'Refund' : 'Refund', sign: '+', sub: note };
  }
}
