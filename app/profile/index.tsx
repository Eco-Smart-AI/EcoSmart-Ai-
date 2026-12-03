import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Wallet,
  Landmark,
  MapPin,
  Bell,
  Globe,
  HelpCircle,
  ShieldAlert,
  LogOut,
  Check,
  Lock,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { colors, fonts, shadows } from '@/theme';
import { MinaFab } from '@/components/common/MinaFab';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { useProfile, signOut, updateMyProfile } from '@/utils/auth';
import { useLive, fetchMyPickups, naira, STATUS_LABEL, materialText } from '@/utils/pickups';
import { ABUJA_AREAS, setSelection } from '@/utils/materials';
import { showToast } from '@/utils/toast';
import { when } from '@/utils/admin';
type ProfileDemoMode =
  | '12.2_profile'
  | 'my_details'
  | '5.10_notifications'
  | '6.10_notif_empty'
  | '5.11_language'
  | '6.18_session_expired';

export default function ProfileScreen() {
  const { profile } = useProfile();
  const live = !SHOW_DEMO_TOOLS;
  const displayName = profile?.full_name?.trim() || (live ? 'My account' : 'Musa Abdullahi');
  const initials = displayName.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('');
  const router = useRouter();
  const { i18n } = useTranslation();

  // /profile?view=notifications (bell icon) or ?view=language opens that page directly.
  const { view } = useLocalSearchParams<{ view?: string }>();
  const [mode, setMode] = useState<ProfileDemoMode>(
    view === 'notifications' ? '5.10_notifications' : view === 'language' ? '5.11_language' : '12.2_profile'
  );
  // Opened straight from the bell on another screen: back returns there.
  const leaveSubPage = () => {
    if (view && router.canGoBack()) router.back();
    else setMode('12.2_profile');
  };
  const [selectedLang, setSelectedLang] = useState<string>(i18n.language || 'en');

  // ---------- Real account ----------
  const mine = useLive(fetchMyPickups, 30000, live);
  const earned = useMemo(
    () =>
      (mine.data || [])
        .filter((p) => p.status === 'completed')
        .reduce((n, p) => n + (p.final_payout_naira || 0), 0),
    [mine.data]
  );
  const updates = useMemo(
    () =>
      [...(mine.data || [])]
        .sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at))
        .slice(0, 15),
    [mine.data]
  );
  const [nameDraft, setNameDraft] = useState('');
  const [areaDraft, setAreaDraft] = useState('');
  const [addressDraft, setAddressDraft] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  useEffect(() => {
    if (mode === 'my_details') {
      setNameDraft(profile?.full_name || '');
      setAreaDraft(profile?.area || '');
      setAddressDraft(profile?.address || '');
    }
  }, [mode, profile]);
  const saveDetails = async () => {
    if (nameDraft.trim().length < 2) return showToast('Enter your name.');
    setSavingDetails(true);
    const r = await updateMyProfile({
      full_name: nameDraft.trim(),
      area: areaDraft || null,
      address: addressDraft.trim() || null,
    } as any);
    setSavingDetails(false);
    if (!r.ok) return showToast(r.message);
    if (areaDraft) setSelection({ area: areaDraft });
    showToast('Saved.');
    // Reload the page data so the new name shows everywhere.
    if (typeof window !== 'undefined') window.location.replace('/profile');
  };

  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'pcm', label: 'Pidgin' },
    { code: 'ha', label: 'Hausa' },
    { code: 'yo', label: 'Yoruba' },
    { code: 'ig', label: 'Igbo' },
  ];

  const handleSaveLanguage = () => {
    i18n.changeLanguage(selectedLang);
    setMode('12.2_profile');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        // Wave only on the main page of this tab; inner pages get the plain header.
        showWave={mode === '12.2_profile'}
        showBack={false}
        rightAction="bell"
        onPressBell={() => setMode('5.10_notifications')}
      />

      {/* Demo Switcher for Profile, Notifications, Language, Session Expired */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoScroll}
          >
            {(
              [
                { key: '12.2_profile', label: '12.2 Profile' },
                { key: '5.10_notifications', label: '5.10 Notifications' },
                { key: '6.10_notif_empty', label: '6.10 Notif Empty' },
                { key: '5.11_language', label: '5.11 Language' },
                { key: '6.18_session_expired', label: '6.18 Session Expired' },
              ] as const
            ).map((item) => {
              const active = mode === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.demoPill, active && styles.demoPillActive]}
                  onPress={() => setMode(item.key)}
                >
                  <Text style={[styles.demoPillText, active && styles.demoPillTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ===================================================== */}
        {/* 12.2 Generator Profile                                */}
        {/* ===================================================== */}
        {mode === '12.2_profile' && (
          <View>
            <Text style={styles.pageTitle}>Profile</Text>

            {/* User Card */}
            <View style={styles.userCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>{initials}</Text>
              </View>
              <View>
                <Text style={styles.userName}>{displayName}</Text>
                <Text style={styles.userMeta}>
                  Household · {profile?.area || (live ? 'Abuja' : 'Kubwa')}
                  {profile?.area || !live ? ', Abuja' : ''}
                </Text>
                {live && !!profile?.phone && (
                  <Text style={styles.userMeta}>{profile.phone.replace(/^\+?234/, '0')}</Text>
                )}
              </View>
            </View>

            {/* MONEY Section */}
            <Text style={styles.sectionHeader}>MONEY</Text>
            <View style={styles.menuCard}>
              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => router.push('/wallet')}
              >
                <Wallet size={18} color={colors.action} />
                <Text style={styles.menuLabel}>{live ? 'My earnings' : 'Wallet'}</Text>
                <Text style={styles.menuValue}>{live ? naira(earned) : '₦1,624'}</Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              {!live && (
                <>
              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => router.push('/wallet')}
              >
                <Landmark size={18} color={colors.action} />
                <Text style={styles.menuLabel}>Payout account</Text>
                <Text style={styles.menuValue}>OPay •••• 4421</Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
                </>
              )}
            </View>

            {/* APP Section */}
            <Text style={styles.sectionHeader}>APP</Text>
            <View style={styles.menuCard}>
              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => (live ? setMode('my_details') : router.push('/recyclers'))}
              >
                <MapPin size={18} color={colors.inkMuted} />
                <Text style={styles.menuLabel}>{live ? 'My details and address' : 'Saved addresses'}</Text>
                <Text style={styles.menuValue} numberOfLines={1}>
                  {live ? (profile?.address ? 'Saved' : 'Add') : 'Home'}
                </Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => setMode('5.10_notifications')}
              >
                <Bell size={18} color={colors.inkMuted} />
                <Text style={styles.menuLabel}>Notifications</Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => setMode('5.11_language')}
              >
                <Globe size={18} color={colors.inkMuted} />
                <Text style={styles.menuLabel}>Language</Text>
                <Text style={styles.menuValue}>
                  {LANGUAGES.find((l) => l.code === selectedLang)?.label || 'English'}
                </Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => router.push('/reports' as any)}
              >
                <HelpCircle size={18} color={colors.inkMuted} />
                <Text style={styles.menuLabel}>Help and support</Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.menuDivider} />

              <TouchableOpacity
                style={styles.menuRow}
                onPress={() => router.push('/reports' as any)}
              >
                <ShieldAlert size={18} color={colors.inkMuted} />
                <Text style={styles.menuLabel}>My reports</Text>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Log Out Button */}
            <TouchableOpacity
              style={styles.logoutCard}
              onPress={async () => {
                await signOut();
                setMode('6.18_session_expired');
              }}
            >
              <LogOut size={18} color={colors.errorText} />
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ===================================================== */}
        {/* 5.10 Notifications                                    */}
        {/* ===================================================== */}
        {mode === '5.10_notifications' && (
          <View>
            <View style={styles.topBackRow}>
              <TouchableOpacity
                style={styles.backBtnRow}
                onPress={leaveSubPage}
              >
                <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
                <Text style={styles.backTitle}>Notifications</Text>
              </TouchableOpacity>
              {!live && (
                <TouchableOpacity onPress={() => setMode('6.10_notif_empty')}>
                  <Text style={styles.markReadGreen}>Mark all read</Text>
                </TouchableOpacity>
              )}
            </View>

            {live ? (
              updates.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIconCircle}>
                    <Bell size={24} color={colors.action} />
                  </View>
                  <Text style={styles.emptyTitle}>No updates yet</Text>
                  <Text style={styles.emptyDesc}>
                    When you request a pickup, every step shows here.
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.sectionHeader}>YOUR PICKUPS</Text>
                  <View style={styles.notifGroupCard}>
                    {updates.map((p, idx) => (
                      <React.Fragment key={p.id}>
                        {idx > 0 && <View style={styles.menuDivider} />}
                        <TouchableOpacity
                          style={styles.notifRow}
                          onPress={() =>
                            router.push(
                              (p.status === 'completed'
                                ? `/pickup/receipt?id=${p.id}`
                                : `/pickup/${p.id}`) as any
                            )
                          }
                        >
                          <View style={p.status === 'completed' ? styles.notifIconGreen : styles.notifIconAmber}>
                            {p.status === 'completed' ? (
                              <Check size={14} color={colors.action} strokeWidth={2.6} />
                            ) : (
                              <Bell size={14} color={colors.pendingText} />
                            )}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.notifTitle}>
                              {p.status === 'completed'
                                ? `${naira(p.final_payout_naira)} from ${p.other_party_name || 'your recycler'}`
                                : `${STATUS_LABEL[p.status]} · ${materialText(p)}`}
                            </Text>
                            <Text style={styles.notifTime}>
                              {p.request_code} · {when(p.updated_at)}
                            </Text>
                          </View>
                          <Text style={styles.chevron}>›</Text>
                        </TouchableOpacity>
                      </React.Fragment>
                    ))}
                  </View>
                </>
              )
            ) : (
            <>
            <Text style={styles.sectionHeader}>NEW</Text>
            <View style={styles.notifGroupCard}>
              {[
                {
                  title: 'Dispute solved: ₦384 paid to you',
                  time: 'Today, 14:30',
                  route: '/wallet',
                },
                {
                  title: 'A buyer wants your PET at ₦120/kg',
                  time: 'Today, 11:15',
                  route: '/wanted',
                },
                {
                  title: 'Kubwa Green Hub reviewed you',
                  time: 'Yesterday',
                  route: '/pickup/receipt',
                },
              ].map((n, idx) => (
                <React.Fragment key={n.title}>
                  {idx > 0 && <View style={styles.menuDivider} />}
                  <TouchableOpacity
                    style={styles.notifRow}
                    onPress={() => router.push(n.route as any)}
                  >
                    <View style={styles.notifIconGreen}>
                      <Check size={14} color={colors.action} strokeWidth={2.6} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifTitle}>{n.title}</Text>
                      <Text style={styles.notifTime}>{n.time}</Text>
                    </View>
                    <View style={styles.unreadGreenDot} />
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>

            <Text style={styles.sectionHeader}>EARLIER</Text>
            <View style={styles.notifGroupCard}>
              {[
                { title: '₦384 added to your wallet', time: 'Sat, 14:15' },
                { title: 'Check the final amount: ₦384', time: 'Sat, 14:06' },
                { title: 'Kubwa Green Hub has arrived', time: 'Sat, 13:58' },
                { title: 'Kubwa Green Hub is on the way', time: 'Sat, 13:35' },
                { title: 'New pickup time: Sat, 2–3pm', time: 'Sat, 10:11' },
                { title: 'Pickup accepted · ₦450 set aside', time: 'Sat, 09:41' },
                { title: 'Your request to Bwari Renew expired', time: 'Fri, 18:00' },
              ].map((n, idx) => (
                <React.Fragment key={n.title}>
                  {idx > 0 && <View style={styles.menuDivider} />}
                  <TouchableOpacity
                    style={styles.notifRow}
                    onPress={() => router.push('/pickup/REQ-001')}
                  >
                    <View style={styles.notifIconAmber}>
                      <Bell size={14} color={colors.pendingText} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifTitle}>{n.title}</Text>
                      <Text style={styles.notifTime}>{n.time}</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
            </>
            )}
          </View>
        )}

        {/* ===================================================== */}
        {/* My details (live accounts)                            */}
        {/* ===================================================== */}
        {mode === 'my_details' && (
          <View>
            <TouchableOpacity style={[styles.backBtnRow, { marginBottom: 14 }]} onPress={leaveSubPage}>
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
              <Text style={styles.backTitle}>My details</Text>
            </TouchableOpacity>

            <Text style={styles.sectionHeader}>YOUR NAME</Text>
            <TextInput
              style={styles.detailInput}
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder="Full name"
              placeholderTextColor={colors.disabled}
            />

            <Text style={styles.sectionHeader}>YOUR AREA</Text>
            <View style={styles.areaWrap}>
              {ABUJA_AREAS.map((a) => {
                const on = areaDraft === a;
                return (
                  <TouchableOpacity
                    key={a}
                    style={[styles.areaChip, on && styles.areaChipOn]}
                    onPress={() => setAreaDraft(on ? '' : a)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.areaChipText, on && styles.areaChipTextOn]}>{a}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionHeader}>PICKUP ADDRESS</Text>
            <TextInput
              style={styles.detailInput}
              value={addressDraft}
              onChangeText={setAddressDraft}
              placeholder="House number, street, area"
              placeholderTextColor={colors.disabled}
            />
            <Text style={styles.detailHint}>
              Only shown to a recycler after they accept your request.
            </Text>

            {!!profile?.phone && (
              <>
                <Text style={styles.sectionHeader}>PHONE NUMBER</Text>
                <Text style={styles.detailHint}>
                  {profile.phone.replace(/^\+?234/, '0')} · you sign in with this number
                </Text>
              </>
            )}

            <TouchableOpacity
              style={[styles.primaryGreenBtn, { marginTop: 20 }, savingDetails && { opacity: 0.6 }]}
              onPress={saveDetails}
              disabled={savingDetails}
            >
              <Text style={styles.primaryGreenBtnText}>{savingDetails ? 'Saving…' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ===================================================== */}
        {/* 6.10 Notifications · Empty                            */}
        {/* ===================================================== */}
        {mode === '6.10_notif_empty' && (
          <View>
            <TouchableOpacity
              style={[styles.backBtnRow, { marginBottom: 14 }]}
              onPress={leaveSubPage}
            >
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
              <Text style={styles.backTitle}>Notifications</Text>
            </TouchableOpacity>

            <Text style={styles.pageTitle}>Notifications</Text>
            <Text style={styles.pageSubtitle}>
              Updates from your recycling activity.
            </Text>

            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Bell size={24} color={colors.action} />
              </View>
              <Text style={styles.emptyTitle}>You're all caught up</Text>
              <Text style={styles.emptyDesc}>
                New request updates, messages and payment notifications will appear here.
              </Text>
              <TouchableOpacity
                style={[styles.primaryGreenBtn, { width: '100%' }]}
                onPress={() => router.push('/home')}
              >
                <Text style={styles.primaryGreenBtnText}>Back to home</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ===================================================== */}
        {/* 5.11 Language                                         */}
        {/* ===================================================== */}
        {mode === '5.11_language' && (
          <View>
            <TouchableOpacity
              style={[styles.backBtnRow, { marginBottom: 14 }]}
              onPress={() => setMode('12.2_profile')}
            >
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
              <Text style={styles.backTitle}>Language</Text>
            </TouchableOpacity>

            <Text style={styles.pageTitle}>Language</Text>
            <Text style={styles.pageSubtitle}>
              Choose the language you prefer to use in EcoSmart.
            </Text>

            <View style={styles.langListCard}>
              {LANGUAGES.map((lang) => {
                const selected = selectedLang === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[
                      styles.langOptionRow,
                      selected && styles.langOptionRowSelected,
                    ]}
                    onPress={() => setSelectedLang(lang.code)}
                  >
                    <Text
                      style={[
                        styles.langOptionLabel,
                        selected && styles.langOptionLabelSelected,
                      ]}
                    >
                      {lang.label}
                    </Text>
                    <View
                      style={[
                        styles.radioOuter,
                        selected && styles.radioOuterSelected,
                      ]}
                    >
                      {selected && <View style={styles.radioInner} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.langHintBox}>
              <Text style={styles.langHintTitle}>
                {LANGUAGES.find((l) => l.code === selectedLang)?.label || 'English'} is currently selected
              </Text>
              <Text style={styles.langHintSub}>
                Choose one language, then save your preference.
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryGreenBtn, { marginTop: 18 }]}
              onPress={handleSaveLanguage}
            >
              <Text style={styles.primaryGreenBtnText}>Save language</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ===================================================== */}
        {/* 6.18 Account · Session expired                        */}
        {/* ===================================================== */}
        {mode === '6.18_session_expired' && (
          <View>
            <TouchableOpacity
              style={[styles.backBtnRow, { marginBottom: 18 }]}
              onPress={() => setMode('12.2_profile')}
            >
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
              <Text style={styles.backTitle}>Account</Text>
            </TouchableOpacity>

            <View style={styles.sessionCard}>
              <View style={styles.emptyIconCircle}>
                <Lock size={22} color={colors.action} />
              </View>
              <Text style={styles.emptyTitle}>You've been signed out</Text>
              <Text style={styles.emptyDesc}>
                To keep your money safe, please sign in again.
              </Text>

              <View style={styles.handoverSafeBanner}>
                <View style={styles.handoverSafeRow}>
                  <Check size={14} color={colors.action} strokeWidth={2.8} />
                  <Text style={styles.handoverSafeTitle}>
                    In the middle of a handover?
                  </Text>
                </View>
                <Text style={styles.handoverSafeSub}>
                  Your code still works. It's also in your SMS.
                </Text>
              </View>
            </View>

            <View style={{ marginTop: 190 }}>
              <TouchableOpacity
                style={styles.primaryGreenBtn}
                onPress={() => router.push('/sign-in')}
              >
                <Text style={styles.primaryGreenBtnText}>Sign in again</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <MinaFab />
      <BottomNavBar activeTab="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  detailInput: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  detailHint: {
    fontSize: 12.5,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 6,
  },
  areaWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  areaChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  areaChipOn: { borderColor: colors.action, backgroundColor: colors.brandWash },
  areaChipText: { fontSize: 13, fontFamily: fonts.interMedium, color: colors.ink },
  areaChipTextOn: { color: colors.action, fontFamily: fonts.interSemiBold },
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    backgroundColor: colors.brandTint,
    borderBottomWidth: 1,
    borderBottomColor: '#C7E4B2',
  },
  demoScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#C7E4B2',
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },
  pageTitle: {
    fontSize: 28,
    lineHeight: 34,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 13.5,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginBottom: 14,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
    ...shadows.card,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.action,
  },
  userName: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  userMeta: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 4,
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  menuValue: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  chevron: {
    fontSize: 18,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...shadows.card,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },

  /* Notifications */
  topBackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backTitle: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  markReadGreen: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  notifGroupCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 16,
    ...shadows.card,
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  notifIconGreen: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifIconAmber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTitle: {
    fontSize: 13.5,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  notifTime: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  unreadGreenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.action,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    ...shadows.card,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  primaryGreenBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryGreenBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },

  /* 5.11 Language */
  langListCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    marginBottom: 14,
    ...shadows.card,
  },
  langOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 12,
  },
  langOptionRowSelected: {
    backgroundColor: colors.brandTint,
  },
  langOptionLabel: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  langOptionLabelSelected: {
    fontFamily: fonts.interSemiBold,
    color: colors.brandDeep,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: colors.action,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.action,
  },
  langHintBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langHintTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  langHintSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },

  /* 6.18 Session Expired */
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    ...shadows.card,
  },
  handoverSafeBanner: {
    backgroundColor: colors.brandTint,
    borderRadius: 16,
    padding: 14,
    width: '100%',
  },
  handoverSafeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  handoverSafeTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.brandDeep,
  },
  handoverSafeSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    marginTop: 2,
    marginLeft: 20,
  },
});
