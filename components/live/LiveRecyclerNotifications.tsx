import React, { useMemo } from 'react';
import { SafeAreaView, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { colors } from '@/theme';
import { useLive, fetchMyPickups, fetchOpenPickups, materialText, naira, RECYCLER_STATUS_LABEL } from '@/utils/pickups';
import { fetchConversations } from '@/utils/chat';
import { fetchMyRecyclerProfile } from '@/utils/recyclers';
import { when } from '@/utils/admin';
import { Card, Empty, Row, Section, ui } from './ui';

/** Recycler updates built from real data: new requests, unread chats, pickup changes. */
export function LiveRecyclerNotifications() {
  const router = useRouter();
  const biz = useLive(fetchMyRecyclerProfile, 120000, true);
  const approved = biz.data?.verification_status === 'approved';
  const open = useLive(fetchOpenPickups, 20000, approved);
  const mine = useLive(fetchMyPickups, 20000, true);
  const chats = useLive(fetchConversations, 20000, true);

  const updates = useMemo(
    () =>
      [...(mine.data || [])]
        .filter((p) => p.status !== 'pending')
        .sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at))
        .slice(0, 15),
    [mine.data]
  );
  const unread = (chats.data || []).filter((c) => c.unread > 0);
  const nothing = !(open.data || []).length && !unread.length && !updates.length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack title="Notifications" rightAction="none" />
      <ScrollView contentContainerStyle={ui.scroll}>
        {!biz.loading && !approved && (
          <Card>
            <Row
              left={
                biz.data?.verification_status === 'rejected'
                  ? 'EcoSmart couldn’t approve you yet'
                  : 'Waiting for EcoSmart approval'
              }
              sub="You'll get requests once you're approved."
              onPress={() => router.push('/recycler/verification' as any)}
              last
            />
          </Card>
        )}

        {(open.data || []).length > 0 && (
          <>
            <Section>New requests</Section>
            <Card>
              {(open.data || []).slice(0, 5).map((p, i, arr) => (
                <Row
                  key={p.id}
                  left={`${p.sent_to_me ? 'Sent to you' : 'New request'} · ${materialText(p)}`}
                  sub={`${p.area} · ${p.pickup_type === 'yard_dropoff' ? 'drop-off' : 'home pickup'} · ${when(p.created_at)}`}
                  right={`~${naira(p.estimated_payout_naira)}`}
                  onPress={() => router.push(`/recycler/pickup?id=${p.id}` as any)}
                  last={i === arr.length - 1}
                />
              ))}
            </Card>
          </>
        )}

        {unread.length > 0 && (
          <>
            <Section>Messages</Section>
            <Card>
              {unread.map((c, i) => (
                <Row
                  key={c.pickup_id}
                  left={`${c.other_party_name} sent ${c.unread === 1 ? 'a message' : `${c.unread} messages`}`}
                  sub={c.last_body || ''}
                  onPress={() => router.push(`/recycler/chat?id=${c.pickup_id}` as any)}
                  last={i === unread.length - 1}
                />
              ))}
            </Card>
          </>
        )}

        {updates.length > 0 && (
          <>
            <Section>Your pickups</Section>
            <Card>
              {updates.map((p, i) => (
                <Row
                  key={p.id}
                  left={
                    p.status === 'completed'
                      ? `${p.other_party_name || 'Household'} accepted ${naira(p.final_payout_naira)}`
                      : p.status === 'disputed'
                      ? `${p.other_party_name || 'Household'} asked EcoSmart to check`
                      : p.status === 'cancelled'
                      ? `${p.request_code} was cancelled`
                      : `${RECYCLER_STATUS_LABEL[p.status]} · ${p.other_party_name || 'Household'}`
                  }
                  sub={`${p.request_code} · ${when(p.updated_at)}`}
                  onPress={() => router.push(`/recycler/pickup?id=${p.id}` as any)}
                  last={i === updates.length - 1}
                />
              ))}
            </Card>
          </>
        )}

        {nothing && approved && (
          <Card>
            <Empty
              icon={<Bell size={24} color={colors.action} />}
              title="You're all caught up"
              text="New requests, messages and pickup updates show here."
            />
          </Card>
        )}
      </ScrollView>
      <RecyclerBottomNavBar activeTab="home" />
    </SafeAreaView>
  );
}

export default LiveRecyclerNotifications;
