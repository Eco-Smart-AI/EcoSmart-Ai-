import { Linking, Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';
import type { Result } from '@/utils/pickups';
import { showToast } from '@/utils/toast';

export interface ChatMessage {
  id: string;
  body: string;
  created_at: string;
  mine: boolean;
}

export interface Conversation {
  pickup_id: string;
  request_code: string;
  status: string;
  pickup_type: string;
  i_am: 'household' | 'recycler';
  other_party_name: string;
  last_body: string | null;
  last_at: string;
  last_mine: boolean | null;
  unread: number;
}

function chatError(e: any): string {
  const m = String(e?.message || '');
  // Our own database messages are already written for people.
  if (/Chat opens|Type a message|too long|Slow down|own pickups|own chats|sign in/i.test(m)) return m;
  return friendlyError(e);
}

/** Messages on one pickup (also marks the other person's messages as read). */
export async function fetchMessages(pickupId: string): Promise<Result<ChatMessage[]>> {
  const { data, error } = await supabase.rpc('pickup_messages', { p_pickup_id: pickupId });
  if (error) return { ok: false, message: chatError(error) };
  return { ok: true, data: (data || []) as ChatMessage[] };
}

export async function sendMessage(pickupId: string, body: string): Promise<Result<ChatMessage>> {
  const { data, error } = await supabase.rpc('send_message', { p_pickup_id: pickupId, p_body: body });
  if (error) return { ok: false, message: chatError(error) };
  const row = ((data || []) as ChatMessage[])[0];
  if (!row) return { ok: false, message: 'Message not sent. Try again.' };
  return { ok: true, data: row };
}

export async function fetchConversations(): Promise<Result<Conversation[]>> {
  const { data, error } = await supabase.rpc('my_conversations');
  if (error) return { ok: false, message: chatError(error) };
  return { ok: true, data: (data || []) as Conversation[] };
}

/** Phone the other person on a pickup (only while it's in progress). */
export async function callAbout(pickupId: string) {
  const { data, error } = await supabase.rpc('pickup_contact', { p_pickup_id: pickupId });
  if (error) return showToast(friendlyError(error));
  const phone = typeof data === 'string' ? data.replace(/[^\d+]/g, '') : '';
  if (!phone) return showToast('Calling is open while a pickup is in progress.');
  const dial = phone.startsWith('+') ? phone : phone.startsWith('234') ? `+${phone}` : phone;
  const url = `tel:${dial}`;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.href = url;
  } else {
    Linking.openURL(url);
  }
}

export const chatTime = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return t;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `Yesterday ${t}`;
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ` ${t}`;
};
