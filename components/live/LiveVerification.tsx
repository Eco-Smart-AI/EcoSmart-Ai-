import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, CheckCircle2, Clock, AlertCircle, Lock, ShieldCheck } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { RecyclerBottomNavBar } from '@/components/common/RecyclerBottomNavBar';
import { colors, fonts } from '@/theme';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';
import { useLive, type Result } from '@/utils/pickups';
import { fetchMyRecyclerProfile } from '@/utils/recyclers';
import { pickPhoto, uploadVerificationPhoto, type PickedPhoto } from '@/utils/photo';
import { showToast } from '@/utils/toast';
import { Button, Card, Note, Title, ui } from './ui';

type Step = 'status' | 'start' | 'nin' | 'selfie' | 'licence' | 'cac' | 'payout' | 'review';

interface Saved {
  nin: string | null;
  selfie_path: string | null;
  has_licence: boolean;
  licence_issuer: string | null;
  licence_number: string | null;
  licence_expiry: string | null;
  licence_path: string | null;
  cac_type: 'BN' | 'RC' | null;
  cac_number: string | null;
  cac_path: string | null;
  payout_provider: string | null;
  payout_account_number: string | null;
  payout_account_name: string | null;
  submitted_at: string | null;
}

async function fetchMine(): Promise<Result<Saved | null>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in.' };
  const { data, error } = await supabase
    .from('recycler_verifications')
    .select('*')
    .eq('user_id', u.user.id)
    .maybeSingle();
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: (data as Saved) || null };
}

async function save(p: Record<string, unknown>, submit = false): Promise<Result<true>> {
  const { error } = await supabase.rpc('save_verification', { p, p_submit: submit });
  if (error) {
    const m = String(error.message || '');
    return { ok: false, message: /Add your|Take your|Upload problem|Only recycler/.test(m) ? m : friendlyError(error) };
  }
  return { ok: true, data: true };
}

const ISSUERS = ['AEPB', 'Area council', 'Association', 'Other'];
const PROVIDERS = ['Bank', 'OPay', 'PalmPay', 'Moniepoint', 'Business bank'];
const STEPS: Step[] = ['nin', 'selfie', 'licence', 'cac', 'payout'];

/** Real recycler verification: details and photos saved privately for EcoSmart to check. */
export function LiveVerification() {
  const router = useRouter();
  const biz = useLive(fetchMyRecyclerProfile, 30000, true);
  const mine = useLive(fetchMine, 600000, true);
  const [step, setStep] = useState<Step>('status');
  const [busy, setBusy] = useState(false);

  const [nin, setNin] = useState('');
  const [selfie, setSelfie] = useState<PickedPhoto | null>(null);
  const [hasLicence, setHasLicence] = useState(true);
  const [issuer, setIssuer] = useState('AEPB');
  const [licenceNum, setLicenceNum] = useState('');
  const [expiry, setExpiry] = useState('');
  const [licencePhoto, setLicencePhoto] = useState<PickedPhoto | null>(null);
  const [isCac, setIsCac] = useState(false);
  const [cacType, setCacType] = useState<'BN' | 'RC'>('BN');
  const [cacNum, setCacNum] = useState('');
  const [cacPhoto, setCacPhoto] = useState<PickedPhoto | null>(null);
  const [provider, setProvider] = useState('OPay');
  const [account, setAccount] = useState('');
  const [accountName, setAccountName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const saved = mine.data;
  const status = biz.data?.verification_status || 'pending';

  useEffect(() => {
    if (!saved || loadedOnce) return;
    setLoadedOnce(true);
    if (saved.nin) setNin(saved.nin);
    setHasLicence(saved.has_licence || !saved.submitted_at);
    if (saved.licence_issuer) setIssuer(saved.licence_issuer);
    if (saved.licence_number) setLicenceNum(saved.licence_number);
    if (saved.licence_expiry) setExpiry(saved.licence_expiry);
    if (saved.cac_number) {
      setIsCac(true);
      setCacNum(saved.cac_number);
      if (saved.cac_type) setCacType(saved.cac_type);
    }
    if (saved.payout_provider) setProvider(saved.payout_provider);
    if (saved.payout_account_number) setAccount(saved.payout_account_number);
    if (saved.payout_account_name) setAccountName(saved.payout_account_name);
  }, [saved, loadedOnce]);

  const ninDigits = nin.replace(/\D/g, '');
  const stepNo = STEPS.indexOf(step) + 1;

  const go = async (next: Step, patch?: Record<string, unknown>) => {
    if (patch) {
      setBusy(true);
      const r = await save(patch);
      setBusy(false);
      if (!r.ok) return showToast(r.message);
      mine.refresh();
    }
    setStep(next);
  };

  const uploadThen = async (name: string, photo: PickedPhoto | null, key: string, keep: string | null) => {
    if (!photo) return keep ? { ok: true as const, path: keep } : { ok: true as const, path: null };
    const up = await uploadVerificationPhoto(name, photo);
    if (!up.ok) {
      showToast(up.message);
      return { ok: false as const, path: null };
    }
    return { ok: true as const, path: up.data };
  };

  const submit = async () => {
    if (!agreed) return showToast('Tick the box to confirm your details are true.');
    setBusy(true);
    const r = await save({}, true);
    setBusy(false);
    if (!r.ok) return showToast(r.message);
    mine.refresh();
    biz.refresh();
    showToast('Sent. EcoSmart will check your details.');
    setStep('status');
  };

  const PhotoBox = ({
    photo,
    savedPath,
    label,
    onPick,
  }: {
    photo: PickedPhoto | null;
    savedPath: string | null | undefined;
    label: string;
    onPick: () => void;
  }) => (
    <TouchableOpacity style={styles.photoBox} onPress={onPick} activeOpacity={0.8}>
      {photo?.previewUrl ? (
        <Image source={{ uri: photo.previewUrl }} style={styles.photoPreview} resizeMode="cover" />
      ) : (
        <View style={styles.photoEmpty}>
          {savedPath || photo ? (
            <CheckCircle2 size={26} color={colors.action} />
          ) : (
            <Camera size={26} color={colors.action} />
          )}
          <Text style={styles.photoText}>
            {savedPath || photo ? `${label} added · tap to change` : label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const header = (
    <AppHeader
      showBack
      title="Get verified"
      rightAction="bell"
      onPressBell={() => router.push('/recycler/notifications' as any)}
    />
  );

  if (mine.loading && !mine.data && biz.loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
        {header}
        <ActivityIndicator color={colors.action} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      {header}
      <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
        {step !== 'status' && step !== 'start' && step !== 'review' && (
          <View style={styles.progress}>
            {STEPS.map((s, i) => (
              <View key={s} style={[styles.progressBar, i < stepNo && styles.progressOn]} />
            ))}
          </View>
        )}

        {/* ---------- Status ---------- */}
        {step === 'status' && (
          <>
            {status === 'approved' ? (
              <Card style={styles.statusCard}>
                <View style={[styles.statusIcon, { backgroundColor: colors.brandWash }]}>
                  <ShieldCheck size={26} color={colors.action} />
                </View>
                <Text style={styles.statusTitle}>You're verified</Text>
                <Text style={styles.statusText}>Households can find you and send you requests.</Text>
                <Button label="Go to requests" onPress={() => router.push('/recycler/requests' as any)} />
              </Card>
            ) : saved?.submitted_at && status === 'pending' ? (
              <Card style={styles.statusCard}>
                <View style={[styles.statusIcon, { backgroundColor: colors.pendingBg || '#FEF3C7' }]}>
                  <Clock size={26} color={colors.pendingText} />
                </View>
                <Text style={styles.statusTitle}>We're checking your details</Text>
                <Text style={styles.statusText}>
                  Usually within 24 hours. You can set up your prices while you wait.
                </Text>
                <Button label="Set up my prices" onPress={() => router.push('/recycler/listings' as any)} />
                <Button kind="outline" label="Change my details" onPress={() => setStep('nin')} />
              </Card>
            ) : status === 'rejected' ? (
              <Card style={styles.statusCard}>
                <View style={[styles.statusIcon, { backgroundColor: '#FEE2E2' }]}>
                  <AlertCircle size={26} color={colors.errorText} />
                </View>
                <Text style={styles.statusTitle}>Something needs fixing</Text>
                <Text style={styles.statusText}>
                  {biz.data?.verification_note || 'EcoSmart needs you to update your details.'}
                </Text>
                <Button label="Fix and send again" onPress={() => setStep('nin')} />
              </Card>
            ) : status === 'suspended' ? (
              <Card style={styles.statusCard}>
                <Text style={styles.statusTitle}>Your account is paused</Text>
                <Text style={styles.statusText}>
                  {biz.data?.verification_note || 'Contact EcoSmart to find out more.'}
                </Text>
                <Button label="Contact EcoSmart" onPress={() => router.push('/reports' as any)} />
              </Card>
            ) : (
              <>
                <Title sub="EcoSmart checks every recycler before households can find them. Have these ready — we save as you go.">
                  Before you start
                </Title>
                <Card>
                  {[
                    ['Your NIN', "11 digits. Dial *346# if you don't know it."],
                    ['Your face', 'For a quick selfie'],
                    ['Your licence or permit (if you have one)', 'AEPB, area council or association ID'],
                    ['An account for payouts', 'Bank, OPay, PalmPay or Moniepoint'],
                  ].map(([t, s], i) => (
                    <View key={t} style={[styles.listRow, i === 3 && { borderBottomWidth: 0 }]}>
                      <Text style={styles.listTitle}>{t}</Text>
                      <Text style={styles.listSub}>{s}</Text>
                    </View>
                  ))}
                </Card>
                <View style={styles.privacy}>
                  <Lock size={14} color={colors.action} />
                  <Text style={styles.privacyText}>
                    Your NIN, selfie and documents are only seen by EcoSmart. Households never see them.
                  </Text>
                </View>
                <Button label={saved ? 'Continue' : 'Start'} onPress={() => setStep('nin')} />
              </>
            )}
          </>
        )}

        {/* ---------- NIN ---------- */}
        {step === 'nin' && (
          <>
            <Text style={styles.stepNo}>Step 1 of 5</Text>
            <Title sub="Your 11-digit National Identification Number.">Enter your NIN</Title>
            <TextInput
              style={styles.input}
              value={nin}
              onChangeText={(t) => setNin(t.replace(/[^\d ]/g, '').slice(0, 14))}
              placeholder="e.g. 1234 567 8901"
              placeholderTextColor={colors.disabled}
              keyboardType="numeric"
            />
            <Text style={styles.hint}>Don't know it? Dial *346# from the phone linked to your NIN.</Text>
            <Button
              label={busy ? 'Saving…' : 'Continue'}
              disabled={busy}
              onPress={() =>
                ninDigits.length === 11 ? go('selfie', { nin: ninDigits }) : showToast('Your NIN has 11 digits.')
              }
            />
          </>
        )}

        {/* ---------- Selfie ---------- */}
        {step === 'selfie' && (
          <>
            <Text style={styles.stepNo}>Step 2 of 5</Text>
            <Title sub="So EcoSmart can match you with your NIN.">Take a selfie</Title>
            <PhotoBox
              photo={selfie}
              savedPath={saved?.selfie_path}
              label="Take selfie"
              onPick={async () => {
                const p = await pickPhoto({ camera: 'user' });
                if (p) setSelfie(p);
              }}
            />
            <Note>Good light, no cap or dark glasses, look straight at the camera.</Note>
            <Button
              label={busy ? 'Uploading…' : 'Continue'}
              disabled={busy}
              onPress={async () => {
                if (!selfie && !saved?.selfie_path) return showToast('Take your selfie first.');
                setBusy(true);
                const up = await uploadThen('selfie', selfie, 'selfie_path', saved?.selfie_path || null);
                setBusy(false);
                if (!up.ok) return;
                go('licence', up.path ? { selfie_path: up.path } : undefined);
              }}
            />
            <Button kind="outline" label="Back" onPress={() => setStep('nin')} />
          </>
        )}

        {/* ---------- Licence ---------- */}
        {step === 'licence' && (
          <>
            <Text style={styles.stepNo}>Step 3 of 5</Text>
            <Title sub="Households trust licensed recyclers more.">Do you have a licence or permit?</Title>
            <View style={styles.chips}>
              {[
                [true, 'Yes, I have one'],
                [false, 'Not yet'],
              ].map(([v, l]) => (
                <TouchableOpacity
                  key={String(v)}
                  style={[styles.chip, hasLicence === v && styles.chipOn]}
                  onPress={() => setHasLicence(v as boolean)}
                >
                  <Text style={[styles.chipText, hasLicence === v && styles.chipTextOn]}>{l as string}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {hasLicence ? (
              <>
                <Text style={styles.label}>Who issued it?</Text>
                <View style={styles.chips}>
                  {ISSUERS.map((x) => (
                    <TouchableOpacity key={x} style={[styles.chip, issuer === x && styles.chipOn]} onPress={() => setIssuer(x)}>
                      <Text style={[styles.chipText, issuer === x && styles.chipTextOn]}>{x}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>Licence or permit number</Text>
                <TextInput style={styles.input} value={licenceNum} onChangeText={setLicenceNum} placeholder="e.g. AEPB/RC/2025/0412" placeholderTextColor={colors.disabled} />
                <Text style={styles.label}>Expiry date (if it has one)</Text>
                <TextInput style={styles.input} value={expiry} onChangeText={setExpiry} placeholder="e.g. 31/12/2026" placeholderTextColor={colors.disabled} />
                <Text style={styles.label}>Photo of it</Text>
                <PhotoBox
                  photo={licencePhoto}
                  savedPath={saved?.licence_path}
                  label="Add photo"
                  onPick={async () => {
                    const p = await pickPhoto({ camera: 'environment', allowPdf: true });
                    if (p) setLicencePhoto(p);
                  }}
                />
              </>
            ) : (
              <Note>
                That's fine — you can still send your details. To get one: ask your recyclers' association for an ID card or letter, or apply at your area council or AEPB office.
              </Note>
            )}
            <Button
              label={busy ? 'Uploading…' : 'Continue'}
              disabled={busy}
              onPress={async () => {
                if (hasLicence && !licencePhoto && !saved?.licence_path) return showToast('Add a photo of your licence.');
                setBusy(true);
                const up = hasLicence
                  ? await uploadThen('licence', licencePhoto, 'licence_path', saved?.licence_path || null)
                  : { ok: true as const, path: null };
                setBusy(false);
                if (!up.ok) return;
                go('cac', {
                  has_licence: hasLicence,
                  ...(hasLicence
                    ? { licence_issuer: issuer, licence_number: licenceNum, licence_expiry: expiry, ...(up.path ? { licence_path: up.path } : {}) }
                    : {}),
                });
              }}
            />
            <Button kind="outline" label="Back" onPress={() => setStep('selfie')} />
          </>
        )}

        {/* ---------- CAC ---------- */}
        {step === 'cac' && (
          <>
            <Text style={styles.stepNo}>Step 4 of 5</Text>
            <Title sub="Registered businesses get a badge. Skip if you're a collector.">Is your business registered with CAC?</Title>
            <View style={styles.chips}>
              {[
                [false, "No, I'm a collector"],
                [true, 'Yes, registered'],
              ].map(([v, l]) => (
                <TouchableOpacity key={String(v)} style={[styles.chip, isCac === v && styles.chipOn]} onPress={() => setIsCac(v as boolean)}>
                  <Text style={[styles.chipText, isCac === v && styles.chipTextOn]}>{l as string}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {isCac && (
              <>
                <Text style={styles.label}>Registration type</Text>
                <View style={styles.chips}>
                  {(['BN', 'RC'] as const).map((t) => (
                    <TouchableOpacity key={t} style={[styles.chip, cacType === t && styles.chipOn]} onPress={() => setCacType(t)}>
                      <Text style={[styles.chipText, cacType === t && styles.chipTextOn]}>
                        {t === 'BN' ? 'Business name (BN)' : 'Company (RC)'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>CAC number</Text>
                <TextInput style={styles.input} value={cacNum} onChangeText={setCacNum} placeholder="e.g. BN 3456789" placeholderTextColor={colors.disabled} />
                <Text style={styles.label}>Photo of your certificate</Text>
                <PhotoBox
                  photo={cacPhoto}
                  savedPath={saved?.cac_path}
                  label="Add photo"
                  onPick={async () => {
                    const p = await pickPhoto({ camera: 'environment', allowPdf: true });
                    if (p) setCacPhoto(p);
                  }}
                />
              </>
            )}
            <Button
              label={busy ? 'Uploading…' : 'Continue'}
              disabled={busy}
              onPress={async () => {
                if (!isCac) return go('payout');
                if (cacNum.trim().length < 4) return showToast('Add your CAC number.');
                setBusy(true);
                const up = await uploadThen('cac', cacPhoto, 'cac_path', saved?.cac_path || null);
                setBusy(false);
                if (!up.ok) return;
                go('payout', { cac_type: cacType, cac_number: cacNum, ...(up.path ? { cac_path: up.path } : {}) });
              }}
            />
            <Button kind="outline" label="Back" onPress={() => setStep('licence')} />
          </>
        )}

        {/* ---------- Payout ---------- */}
        {step === 'payout' && (
          <>
            <Text style={styles.stepNo}>Step 5 of 5</Text>
            <Title sub="For when payments inside the app start. The name must match your NIN or CAC.">Your payout account</Title>
            <Text style={styles.label}>Account type</Text>
            <View style={styles.chips}>
              {PROVIDERS.map((x) => (
                <TouchableOpacity key={x} style={[styles.chip, provider === x && styles.chipOn]} onPress={() => setProvider(x)}>
                  <Text style={[styles.chipText, provider === x && styles.chipTextOn]}>{x}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.label}>Account number</Text>
            <TextInput
              style={styles.input}
              value={account}
              onChangeText={(t) => setAccount(t.replace(/\D/g, '').slice(0, 10))}
              placeholder="10 digits"
              placeholderTextColor={colors.disabled}
              keyboardType="numeric"
            />
            <Text style={styles.label}>Account name</Text>
            <TextInput style={styles.input} value={accountName} onChangeText={setAccountName} placeholder="As it shows in your bank app" placeholderTextColor={colors.disabled} />
            <Button
              label={busy ? 'Saving…' : 'Continue'}
              disabled={busy}
              onPress={() => {
                if (account.length !== 10) return showToast('Account numbers have 10 digits.');
                if (accountName.trim().length < 3) return showToast('Add the account name.');
                go('review', { payout_provider: provider, payout_account_number: account, payout_account_name: accountName });
              }}
            />
            <Button kind="outline" label="Back" onPress={() => setStep('cac')} />
          </>
        )}

        {/* ---------- Review ---------- */}
        {step === 'review' && (
          <>
            <Title sub="Check everything, then send it to EcoSmart.">Check and submit</Title>
            <Card>
              {[
                ['NIN', `ending ${(saved?.nin || ninDigits).slice(-4)}`, 'nin'],
                ['Selfie', saved?.selfie_path ? 'Added' : 'Missing', 'selfie'],
                [
                  'Licence or permit',
                  saved?.has_licence ? `${saved.licence_issuer || ''} ${saved.licence_number || ''}`.trim() || 'Added' : 'Not yet',
                  'licence',
                ],
                ['CAC', saved?.cac_number ? `${saved.cac_type} ${saved.cac_number}` : 'Not registered', 'cac'],
                ['Payout account', saved?.payout_account_number ? `${saved.payout_provider} · ending ${saved.payout_account_number.slice(-4)}` : 'Missing', 'payout'],
              ].map(([t, s, st], i) => (
                <View key={t} style={[styles.listRow, styles.rowFlex, i === 4 && { borderBottomWidth: 0 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle}>{t}</Text>
                    <Text style={styles.listSub}>{s}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setStep(st as Step)}>
                    <Text style={styles.edit}>Edit</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </Card>
            <TouchableOpacity style={styles.agreeRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
              <View style={[styles.box, agreed && styles.boxOn]}>{agreed && <Text style={styles.tick}>✓</Text>}</View>
              <Text style={styles.agreeText}>I confirm these details are mine and true.</Text>
            </TouchableOpacity>
            <Button label={busy ? 'Sending…' : 'Submit for review'} disabled={busy} onPress={submit} />
          </>
        )}
      </ScrollView>
      <RecyclerBottomNavBar activeTab="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  progressBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  progressOn: { backgroundColor: colors.action },
  stepNo: { fontSize: 12.5, fontFamily: fonts.interSemiBold, color: colors.action, marginBottom: 4 },
  label: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.ink, marginTop: 14, marginBottom: 8 },
  hint: { fontSize: 12.5, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 6 },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { borderColor: colors.action, backgroundColor: colors.brandWash },
  chipText: { fontSize: 14, fontFamily: fonts.interMedium, color: colors.ink },
  chipTextOn: { color: colors.action, fontFamily: fonts.interSemiBold },
  photoBox: {
    height: 190,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.action,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  photoPreview: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  photoText: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.action },
  privacy: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 14 },
  privacyText: { flex: 1, fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, lineHeight: 18 },
  listRow: { paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowFlex: { flexDirection: 'row', alignItems: 'center' },
  listTitle: { fontSize: 15, fontFamily: fonts.interSemiBold, color: colors.ink },
  listSub: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 2 },
  edit: { fontSize: 14, fontFamily: fonts.interSemiBold, color: colors.action },
  agreeRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 16 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.action, borderColor: colors.action },
  tick: { color: colors.onAction, fontFamily: fonts.interBold, fontSize: 14 },
  agreeText: { flex: 1, fontSize: 14, fontFamily: fonts.interRegular, color: colors.ink },
  statusCard: { padding: 20, alignItems: 'stretch' },
  statusIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  statusTitle: { fontSize: 20, fontFamily: fonts.manropeBold, color: colors.ink, textAlign: 'center' },
  statusText: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
});

export default LiveVerification;
