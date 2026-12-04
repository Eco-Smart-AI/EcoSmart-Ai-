import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Camera,
  CameraOff,
  Zap,
  Target,
  Sun,
  Square,
  Tag,
  Check,
  Lock,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { colors, fonts } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { MaterialPickerSheet } from '../../components/sheets/MaterialPickerSheet';
import { getSelection, setSelection, materialById, useMarketRates, itemsForKg } from '@/utils/materials';
import { pickPhoto, type PickedPhoto } from '@/utils/photo';
import { supabase } from '@/lib/supabase';

type ScanDemoStep = 'permission' | 'aiming' | 'locked' | 'analyzing';

/** Turn the photo into base64 for the scan function. */
function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

interface ScanResult {
  material: string;
  confidence: 'high' | 'medium' | 'low';
  kg: number;
  count: number;
  label: string;
  tip: string;
  tips?: string[];
  note?: string;
}

/** Ask the scan function what's in the photo. r = null means pick from the list instead. */
async function recognise(
  photo: PickedPhoto
): Promise<{ r: ScanResult | null; scanId: string | null; note?: string }> {
  try {
    const image = await toBase64(photo.blob);
    // Don't keep people waiting: after 45 s, let them pick from the list instead.
    const timeout = new Promise<{ data: any; error: any }>((resolve) =>
      setTimeout(() => resolve({ data: null, error: new Error('timeout') }), 45_000)
    );
    const { data, error } = await Promise.race([
      supabase.functions.invoke('scan', { body: { image, mime: photo.type || 'image/jpeg' } }),
      timeout,
    ]);
    const scanId = (data && typeof data.scan_id === 'string' && data.scan_id) || null;
    if (error || !data || data.fallback || !data.material || data.material === 'unknown')
      return { r: null, scanId, note: (data && typeof data.note === 'string' && data.note) || undefined };
    return { r: data as ScanResult, scanId };
  } catch {
    return { r: null, scanId: null };
  }
}

export default function ScanScreen() {
  const router = useRouter();

  // Demo step switcher matching Content.png, Content-1.png, and Content-2.png
  const live = !SHOW_DEMO_TOOLS;
  const [step, setStep] = useState<ScanDemoStep>('aiming');
  const [flashOn, setFlashOn] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [identifying, setIdentifying] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scanId, setScanId] = useState<string | null>(null);
  const [unsure, setUnsure] = useState(false);
  const [notRecyclable, setNotRecyclable] = useState('');
  const market = useMarketRates();
  const sel = getSelection();
  const [pickMaterial, setPickMaterial] = useState(sel.materialId);
  const [pickKg, setPickKg] = useState(sel.kg);

  const takeOrUpload = async (useCamera: boolean) => {
    const p = await pickPhoto(useCamera ? { camera: 'environment' } : {});
    if (!p) return;
    setPhoto(p.previewUrl);
    setResult(null);
    setScanId(null);
    setUnsure(false);
    setNotRecyclable('');
    setIdentifying(true);
    const { r, scanId: id, note } = await recognise(p);
    setIdentifying(false);
    setScanId(id);
    if (r) {
      setResult(r);
      setPickMaterial(r.material);
      setPickKg(r.kg > 0 ? Math.max(0.5, r.kg) : sel.kg);
    } else if (note) {
      // Gemini saw something it can't be sold here (food, nappies…): explain instead of the list.
      setNotRecyclable(note);
    } else {
      setUnsure(true);
      setPickerVisible(true);
    }
  };

  const findRecyclers = (materialId: string, kg: number) => {
    // Record what the household says it really is (teaches us where Scan is wrong).
    if (scanId) {
      supabase.rpc('confirm_scan', { p_scan_id: scanId, p_material: materialId, p_kg: kg }).then(() => {});
    }
    setSelection({ materialId, kg, scanId });
    router.push({ pathname: '/recyclers', params: { material: materialId, kg: String(kg) } } as any);
  };

  // Simulated detection: after a moment of aiming, the item is "in frame" and
  // Take photo turns on (so the button never looks stuck for real users).
  useEffect(() => {
    if (live || step !== 'aiming') return;
    const t = setTimeout(() => setStep('locked'), 2500);
    return () => clearTimeout(t);
  }, [step]);

  const handleCapture = () => {
    if (step === 'aiming') {
      // Toggle to locked if user presses
      setStep('locked');
      return;
    }
    setStep('analyzing');
    setTimeout(() => {
      router.push('/scan/result');
    }, 1000);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader showBack title="Scan" rightAction="bell" />

      {/* Demo Switcher */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <Text style={styles.demoTitle}>Scan Design:</Text>
          <TouchableOpacity
            style={[styles.demoPill, step === 'permission' && styles.demoPillActive]}
            onPress={() => setStep('permission')}
          >
            <Text style={[styles.demoPillText, step === 'permission' && styles.demoPillTextActive]}>
              Content (Permission)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.demoPill, step === 'aiming' && styles.demoPillActive]}
            onPress={() => setStep('aiming')}
          >
            <Text style={[styles.demoPillText, step === 'aiming' && styles.demoPillTextActive]}>
              Content-1 (Aim)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.demoPill, step === 'locked' && styles.demoPillActive]}
            onPress={() => setStep('locked')}
          >
            <Text style={[styles.demoPillText, step === 'locked' && styles.demoPillTextActive]}>
              Content-2 (Locked)
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {live ? (
          <>
            <View style={styles.titleSection}>
              <Text style={styles.mainTitle}>What are you recycling?</Text>
              <Text style={styles.subTitle}>
                Take a photo and we'll tell you what it is, about how much, and who buys it.
              </Text>
            </View>

            <View style={[styles.cameraCard, !photo && styles.readyCard]}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.cameraBackdropImage} resizeMode="cover" />
              ) : (
                // Ready to scan: tap anywhere to open the camera.
                <TouchableOpacity
                  style={styles.readyTap}
                  onPress={() => takeOrUpload(true)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Take a photo"
                >
                  <View style={[styles.cornerBracket, styles.cornerTL, styles.readyCorner, styles.readyTop]} />
                  <View style={[styles.cornerBracket, styles.cornerTR, styles.readyCorner, styles.readyTop]} />
                  <View style={[styles.cornerBracket, styles.cornerBL, styles.readyCorner, styles.readyBottom]} />
                  <View style={[styles.cornerBracket, styles.cornerBR, styles.readyCorner, styles.readyBottom]} />
                  <View style={styles.readyIcon}>
                    <Camera size={30} color={colors.onAction} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.readyTitle}>Ready to scan</Text>
                  <Text style={styles.readySub}>Tap here to take a photo of one type of waste</Text>
                  <Text style={styles.readyHint}>Bottles · cans · cartons · paper · glass · metal</Text>
                </TouchableOpacity>
              )}
              {photo && !identifying && (result || unsure) && (
                <View style={styles.lockedPillWrap}>
                  <View style={styles.lockedPill}>
                    <Check size={14} color={colors.onAction} strokeWidth={3} />
                    <Text style={styles.lockedPillText}>
                      {result ? 'Identified' : 'Photo taken · pick what it is'}
                    </Text>
                  </View>
                </View>
              )}
              {identifying && (
                <View style={styles.analyzingOverlay}>
                  <ActivityIndicator size="large" color="#4ADE80" />
                  <Text style={styles.analyzingText}>Identifying waste…</Text>
                </View>
              )}
            </View>

            {!!notRecyclable && !identifying && (
              <View style={styles.resultCard}>
                <Text style={styles.resultSmall}>Not something recyclers buy</Text>
                <Text style={styles.resultMeta}>{notRecyclable}</Text>
                <Text style={styles.resultTip}>
                  💡 Try a photo of plastic bottles, cans, cartons, paper, glass, metal, electronics or old clothes.
                </Text>
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={styles.uploadBtn}
                    onPress={() => {
                      setNotRecyclable('');
                      setPickerVisible(true);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.uploadBtnText}>Pick it myself</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {result && !identifying && (
              <View style={styles.resultCard}>
                <Text style={styles.resultSmall}>
                  {result.confidence === 'high' ? 'Looks like' : 'We think this is'}
                </Text>
                <Text style={styles.resultTitle}>{materialById(result.material).title}</Text>
                <Text style={styles.resultMeta}>
                  {result.label ? `${result.label} · ` : ''}
                  {result.kg > 0 ? `about ${result.kg} kg` : 'weight not clear'}
                  {result.count ? ` (${result.count} items)` : ''}
                </Text>
                {!!market[result.material] && (() => {
                  const r = market[result.material];
                  const kg = result.kg > 0 ? result.kg : pickKg;
                  const lo = Math.round(kg * r.min);
                  const hi = Math.round(kg * r.max);
                  return (
                    <View style={styles.valueBox}>
                      <Text style={styles.valueLabel}>Estimated value · about {kg} kg</Text>
                      <Text style={styles.valueAmount}>
                        ₦{lo.toLocaleString('en-NG')}–₦{hi.toLocaleString('en-NG')}
                      </Text>
                      <Text style={styles.valueSub}>
                        {`Recyclers in Abuja pay ₦${r.min}–₦${r.max} per kg. The final amount is the weight on their scale.`}
                      </Text>
                      {kg < 2 ? (
                        <Text style={styles.valueSub}>
                          {`Small amount for now. Keep collecting: most recyclers prefer a few kg per pickup.${
                            itemsForKg(result.material, 3) ? ` 3 kg is ${itemsForKg(result.material, 3)}.` : ''
                          }`}
                        </Text>
                      ) : itemsForKg(result.material, kg) ? (
                        <Text style={styles.valueSub}>{`${kg} kg is ${itemsForKg(result.material, kg)}.`}</Text>
                      ) : null}
                    </View>
                  );
                })()}
                {(result.tips && result.tips.length ? result.tips : result.tip ? [result.tip] : []).length > 0 && (
                  <View style={styles.tipsBox}>
                    <Text style={styles.tipsTitle}>Recycling tips</Text>
                    {(result.tips && result.tips.length ? result.tips : [result.tip]).map((t, i) => (
                      <Text key={i} style={styles.resultTip}>
                        💡 {t}
                      </Text>
                    ))}
                  </View>
                )}
                {result.confidence !== 'high' && (
                  <Text style={styles.resultTip}>Not sure? Tap “Not right” to change it.</Text>
                )}
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={styles.uploadBtn} onPress={() => setPickerVisible(true)} activeOpacity={0.75}>
                    <Text style={styles.uploadBtnText}>Not right</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.primaryActionBtn}
                    onPress={() => findRecyclers(pickMaterial, pickKg)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.primaryActionBtnText}>Find recyclers</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.uploadBtn}
                onPress={() => takeOrUpload(false)}
                activeOpacity={0.75}
              >
                <Text style={styles.uploadBtnText}>Upload photo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={() => takeOrUpload(true)}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryActionBtnText}>{photo ? 'Take another' : 'Take photo'}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setPickerVisible(true)}
              activeOpacity={0.7}
              style={{ alignItems: 'center', paddingVertical: 14 }}
            >
              <Text style={[styles.uploadBtnText, { color: colors.action }]}>
                {photo ? 'Pick what it is →' : 'No camera? Choose from a list →'}
              </Text>
            </TouchableOpacity>

            <View style={styles.privacyRow}>
              <Lock size={13} color={colors.inkMuted} />
              <Text style={styles.privacyText}>
                Your photo is kept privately to check and improve Scan. Only you and EcoSmart can see it.
              </Text>
            </View>
          </>
        ) : (
        <>
        {/* Screen Header Titles */}
        <View style={styles.titleSection}>
          <Text style={styles.mainTitle}>Scan your waste</Text>
          <Text style={styles.subTitle}>
            {step === 'permission'
              ? 'First, let EcoSmart use your camera.'
              : step === 'locked'
              ? 'Looks good. Take the photo.'
              : 'Point your camera at one item.'}
          </Text>
        </View>

        {/* ======================================================= */}
        {/* 1. Camera Viewport / Card Area                          */}
        {/* ======================================================= */}
        {step === 'permission' ? (
          /* Permission State (Content.png): Dashed Box with Camera Off icon */
          <View style={styles.dashedBox}>
            <View style={styles.cameraOffCircle}>
              <CameraOff size={28} color={colors.inkMuted} />
            </View>
            <Text style={styles.cameraOffTitle}>Turn on your camera to scan</Text>
            <Text style={styles.cameraOffSub}>We only use it when you take a photo.</Text>
          </View>
        ) : (
          /* Live Camera Viewfinder (Content-1.png & Content-2.png) */
          <View style={styles.cameraCard}>
            {/* Real plastic bottle backdrop if locked */}
            {step === 'locked' || step === 'analyzing' ? (
              <Image
                source={require('../../assets/images/scan-result-bottle.jpg')}
                style={styles.cameraBackdropImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.darkCameraBackground} />
            )}

            {/* Top Left: "Camera on" badge */}
            <View style={styles.cameraOnBadge}>
              <Camera size={13} color={colors.onAction} />
              <Text style={styles.cameraOnText}>Camera on</Text>
            </View>

            {/* Top Right: Flash toggle */}
            <TouchableOpacity
              style={[styles.flashBtn, flashOn && styles.flashBtnActive]}
              onPress={() => setFlashOn(!flashOn)}
              activeOpacity={0.7}
            >
              <Zap size={15} color={flashOn ? '#FDE047' : colors.surface} />
            </TouchableOpacity>

            {/* Corner Framing Brackets */}
            <View
              style={[
                styles.cornerBracket,
                styles.cornerTL,
                step === 'locked' && styles.cornerLocked,
              ]}
            />
            <View
              style={[
                styles.cornerBracket,
                styles.cornerTR,
                step === 'locked' && styles.cornerLocked,
              ]}
            />
            <View
              style={[
                styles.cornerBracket,
                styles.cornerBL,
                step === 'locked' && styles.cornerLocked,
              ]}
            />
            <View
              style={[
                styles.cornerBracket,
                styles.cornerBR,
                step === 'locked' && styles.cornerLocked,
              ]}
            />

            {/* Center Reticle Content */}
            {step === 'aiming' && (
              <View style={styles.aimingCenter}>
                <View style={styles.targetIconWrap}>
                  <Target size={36} color={colors.onAction} strokeWidth={2.2} />
                </View>
                <Text style={styles.targetTitle}>Point at one item</Text>
                <Text style={styles.targetSub}>Bottle, can, carton, paper…</Text>
              </View>
            )}

            {/* Bottom Centered Badge in Viewfinder (Content-2.png) */}
            {(step === 'locked' || step === 'analyzing') && (
              <View style={styles.lockedPillWrap}>
                <View style={styles.lockedPill}>
                  <Check size={14} color={colors.onAction} strokeWidth={3} />
                  <Text style={styles.lockedPillText}>Item in frame · take the photo</Text>
                </View>
              </View>
            )}

            {/* Analyzing Spinner Overlay */}
            {step === 'analyzing' && (
              <View style={styles.analyzingOverlay}>
                <ActivityIndicator size="large" color="#4ADE80" />
                <Text style={styles.analyzingText}>Identifying waste…</Text>
              </View>
            )}
          </View>
        )}

        {/* ======================================================= */}
        {/* 2. Side-by-Side Action Buttons Row                      */}
        {/* ======================================================= */}
        <View style={styles.actionsRow}>
          {/* Left Button: Upload photo */}
          <TouchableOpacity
            style={styles.uploadBtn}
            onPress={() => {
              setStep('locked');
            }}
            activeOpacity={0.75}
          >
            <Text style={styles.uploadBtnText}>Upload photo</Text>
          </TouchableOpacity>

          {/* Right Button: Allow camera OR Take photo */}
          {step === 'permission' ? (
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={() => setStep('aiming')}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryActionBtnText}>Allow camera</Text>
            </TouchableOpacity>
          ) : step === 'aiming' ? (
            <TouchableOpacity
              style={styles.disabledActionBtn}
              onPress={() => setStep('locked')}
              activeOpacity={0.7}
            >
              <Text style={styles.disabledActionBtnText}>Take photo</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={handleCapture}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryActionBtnText}>Take photo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ======================================================= */}
        {/* 3. Footer Checklist / Privacy Note                      */}
        {/* ======================================================= */}
        {step === 'permission' ? (
          <View style={styles.privacyRow}>
            <Lock size={13} color={colors.inkMuted} />
            <Text style={styles.privacyText}>
              Your photos are only used to identify waste.
            </Text>
          </View>
        ) : (
          <View style={styles.tipsRow}>
            <View style={styles.tipPill}>
              <Sun size={13} color={colors.action} />
              <Text style={styles.tipText} numberOfLines={1}>
                Good light
              </Text>
            </View>
            <View style={styles.tipPill}>
              <Square size={13} color={colors.action} />
              <Text style={styles.tipText} numberOfLines={1}>
                One item
              </Text>
            </View>
            <View style={styles.tipPill}>
              <Tag size={13} color={colors.action} />
              <Text style={styles.tipText} numberOfLines={1}>
                Show the label
              </Text>
            </View>
          </View>
        )}
        </>
        )}
      </ScrollView>

      <MaterialPickerSheet
        visible={pickerVisible}
        materialId={pickMaterial}
        kg={pickKg}
        title={unsure ? 'We couldn’t tell. What is it?' : 'What is it?'}
        doneLabel="Find recyclers"
        onClose={() => setPickerVisible(false)}
        onDone={(materialId, kg) => {
          setPickerVisible(false);
          findRecyclers(materialId, kg);
        }}
      />

      <BottomNavBar activeTab="scan" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 14,
  },
  resultSmall: { fontSize: 12.5, fontFamily: fonts.interMedium, color: colors.inkMuted },
  resultTitle: { fontSize: 22, fontFamily: fonts.manropeBold, color: colors.ink, marginTop: 2 },
  resultMeta: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.ink, marginTop: 4 },
  valueBox: {
    backgroundColor: colors.brandWash,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    gap: 2,
  },
  valueLabel: { fontSize: 12, fontFamily: fonts.interMedium, color: colors.inkMuted },
  valueAmount: { fontSize: 22, fontFamily: fonts.manropeBold, color: colors.action },
  valueSub: { fontSize: 12, fontFamily: fonts.interRegular, color: colors.inkMuted, lineHeight: 17, marginTop: 2 },
  tipsBox: { marginTop: 6 },
  tipsTitle: { fontSize: 13, fontFamily: fonts.interSemiBold, color: colors.ink, marginTop: 6 },
  resultTip: { fontSize: 13, fontFamily: fonts.interRegular, color: colors.inkMuted, marginTop: 8, lineHeight: 18 },
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 6,
  },
  demoTitle: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  demoPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  titleSection: {
    marginBottom: 12,
  },
  mainTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },

  /* Content.png: Dashed box */
  dashedBox: {
    height: 360,
    width: '100%',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: colors.surfaceSunken,
  },
  cameraOffCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cameraOffTitle: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  cameraOffSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
  },

  /* Content-1 & Content-2: Camera Card */
  cameraCard: {
    height: 360,
    width: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.ink,
  },
  darkCameraBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.ink,
  },
  cameraBackdropImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  cameraOnBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    zIndex: 5,
  },
  cameraOnText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  flashBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  flashBtnActive: {
    backgroundColor: 'rgba(45, 106, 46, 0.85)',
  },

  /* Corner brackets */
  cornerBracket: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderColor: colors.surface,
  },
  cornerTL: {
    top: 60,
    left: 24,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 18,
  },
  cornerTR: {
    top: 60,
    right: 24,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 18,
  },
  cornerBL: {
    bottom: 64,
    left: 24,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 18,
  },
  cornerBR: {
    bottom: 64,
    right: 24,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 18,
  },
  readyCard: { backgroundColor: colors.brandWash, borderWidth: 1, borderColor: colors.border },
  readyTap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  readyCorner: { borderColor: colors.action },
  readyTop: { top: 24 },
  readyBottom: { bottom: 24 },
  readyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  readyTitle: { fontSize: 20, fontFamily: fonts.manropeBold, color: colors.ink },
  readySub: { fontSize: 14, fontFamily: fonts.interRegular, color: colors.inkMuted, textAlign: 'center', marginTop: 4 },
  readyHint: { fontSize: 12, fontFamily: fonts.interMedium, color: colors.action, textAlign: 'center', marginTop: 10 },
  cornerLocked: {
    borderColor: '#4ADE80',
  },

  aimingCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  targetIconWrap: {
    marginBottom: 8,
  },
  targetTitle: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.onAction,
    marginBottom: 4,
  },
  targetSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.border,
  },

  lockedPillWrap: {
    position: 'absolute',
    bottom: 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 4,
  },
  lockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.action,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  lockedPillText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },

  analyzingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 30, 18, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    zIndex: 10,
  },
  analyzingText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },

  /* Buttons Row */
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  uploadBtn: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  primaryActionBtn: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryActionBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  disabledActionBtn: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surfaceSunken,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledActionBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.disabled,
  },

  /* Footer Note */
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    marginBottom: 12,
  },
  privacyText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },

  tipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 12,
  },
  tipPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 16,
  },
  tipText: {
    fontSize: 11.5,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
});
