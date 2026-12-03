import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Linking,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  MapPin,
  ExternalLink,
  Phone,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
  Scale,
  Navigation,
  Clock,
  AlertCircle,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { DropOffStepper, DropOffStage } from '../../components/dropoff/DropOffStepper';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { showToast } from '@/utils/toast';
export default function DropOffScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const requestId = (id as string) || 'REQ-001';

  // Demo state switcher: 'G-T01' | 'G-T02' | 'G-T03'
  const [demoState, setDemoState] = useState<'G-T01' | 'G-T02' | 'G-T03'>('G-T01');

  // Map demoState to stepper stage
  const currentStage: DropOffStage =
    demoState === 'G-T01' ? 'accepted' : demoState === 'G-T02' ? 'on_my_way' : 'at_yard';

  const handleOpenMaps = () => {
    const address = '18 Gado Nasko Road, Kubwa, Abuja';
    const url = Platform.select({
      ios: `maps:0,0?q=${encodeURIComponent(address)}`,
      android: `geo:0,0?q=${encodeURIComponent(address)}`,
      default: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    });
    Linking.openURL(url).catch(() => showToast('Could not open the map.'));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader showBack title="Drop-off" rightAction="bell" />

      {/* Demo Switcher */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <Text style={styles.demoTitle}>Demo Flow:</Text>
          <TouchableOpacity
            style={[styles.demoPill, demoState === 'G-T01' && styles.demoPillActive]}
            onPress={() => setDemoState('G-T01')}
          >
            <Text style={[styles.demoPillText, demoState === 'G-T01' && styles.demoPillTextActive]}>
              G-T01 (Accepted)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.demoPill, demoState === 'G-T02' && styles.demoPillActive]}
            onPress={() => setDemoState('G-T02')}
          >
            <Text style={[styles.demoPillText, demoState === 'G-T02' && styles.demoPillTextActive]}>
              G-T02 (On way)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.demoPill, demoState === 'G-T03' && styles.demoPillActive]}
            onPress={() => setDemoState('G-T03')}
          >
            <Text style={[styles.demoPillText, demoState === 'G-T03' && styles.demoPillTextActive]}>
              G-T03 (At yard)
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Title & Subtitle */}
        {demoState === 'G-T01' && (
          <View style={styles.titleSection}>
            <Text style={styles.mainTitle}>Get ready for your drop-off</Text>
            <Text style={styles.subTitle}>
              Today, afternoon. Kubwa Green Hub is expecting you.
            </Text>
          </View>
        )}

        {demoState === 'G-T02' && (
          <View style={styles.titleSection}>
            <Text style={styles.mainTitle}>You're on your way</Text>
            <Text style={styles.subTitle}>
              We told Kubwa Green Hub you're coming. Tap below when you get there.
            </Text>
          </View>
        )}

        {demoState === 'G-T03' && (
          <View style={styles.titleSection}>
            <Text style={styles.mainTitle}>You're at the yard</Text>
            <Text style={styles.subTitle}>
              Watch them weigh your bottles. Next, you'll check the amount in the app.
            </Text>
          </View>
        )}

        {/* Figma G-T01–G-T03: heading, then the step bars */}
        <View style={{ marginBottom: 12 }}>
          <DropOffStepper currentStage={currentStage} />
        </View>

        {/* Escrow Card: Set aside for you (brand-deep, marigold amount) */}
        <View style={styles.escrowCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.escrowLabel}>Set aside for you</Text>
            <Text style={styles.escrowAmount}>₦450</Text>
            <Text style={styles.escrowSubtext}>Paid after weighing and your code</Text>
          </View>
          <View style={styles.escrowShield}>
            <ShieldCheck size={22} color={colors.onDeep} />
          </View>
        </View>

        {/* G-T02: Mini Route Tracker Map visual */}
        {demoState === 'G-T02' && (
          <View style={styles.liveNavCard}>
            <View style={styles.liveNavHeader}>
              <View style={styles.liveNavLeft}>
                <Navigation size={18} color={colors.action} />
                <Text style={styles.liveNavTitle}>Heading to Kubwa Green Hub</Text>
              </View>
              <View style={styles.liveNavEtaBadge}>
                <Clock size={12} color="#1E3A8A" />
                <Text style={styles.liveNavEtaText}>~8 mins</Text>
              </View>
            </View>
            <Text style={styles.liveNavDistance}>1.2 km away · Gado Nasko Road</Text>
          </View>
        )}

        {/* Yard Location & Details Card */}
        <View style={styles.yardCard}>
          <View style={styles.yardTopRow}>
            <View style={styles.yardPin}>
              <MapPin size={20} color={colors.action} />
            </View>
            <View style={styles.yardInfo}>
              <Text style={styles.yardName}>Kubwa Green Hub</Text>
              <Text style={styles.yardAddress}>18 Gado Nasko Road, Kubwa · open until 6pm</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.openMapBtn} onPress={handleOpenMaps} activeOpacity={0.7}>
            <ExternalLink size={18} color={colors.action} />
            <Text style={styles.openMapText}>Open in Maps</Text>
          </TouchableOpacity>
        </View>

        {/* G-T01: "Before you go" Checklist */}
        {demoState === 'G-T01' && (
          <View style={styles.checklistCard}>
            <Text style={styles.checklistSectionTitle}>Before you go</Text>
            <View style={styles.checkItem}>
              <CheckCircle2 size={18} color={colors.action} />
              <Text style={styles.checkItemText}>Empty and rinse the bottles</Text>
            </View>
            <View style={styles.checkItem}>
              <CheckCircle2 size={18} color={colors.action} />
              <Text style={styles.checkItemText}>Keep caps in a separate bag</Text>
            </View>
          </View>
        )}

        {/* G-T03: 3-step Instructions at the yard */}
        {demoState === 'G-T03' && (
          <View style={styles.yardStepsCard}>
            <View style={styles.yardStepRow}>
              <View style={styles.yardStepNum}>
                <Text style={styles.yardStepNumText}>1</Text>
              </View>
              <Text style={styles.yardStepText}>They weigh your bottles in front of you</Text>
            </View>

            <View style={styles.yardStepDivider} />

            <View style={styles.yardStepRow}>
              <View style={styles.yardStepNum}>
                <Text style={styles.yardStepNumText}>2</Text>
              </View>
              <Text style={styles.yardStepText}>
                You check the weight and amount here, then accept
              </Text>
            </View>

            <View style={styles.yardStepDivider} />

            <View style={styles.yardStepRow}>
              <View style={styles.yardStepNum}>
                <Text style={styles.yardStepNumText}>3</Text>
              </View>
              <Text style={styles.yardStepText}>Only then you give them your code</Text>
            </View>
          </View>
        )}

        {/* Secondary Communication Pills: Chat & Call */}
        <View style={styles.commRow}>
          <TouchableOpacity
            style={styles.commPill}
            onPress={() => router.push('/chat/kubwa-green-hub')}
            activeOpacity={0.7}
          >
            <MessageSquare size={16} color={colors.action} />
            <Text style={styles.commPillText}>Chat</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.commPill}
            onPress={() => router.push('/call/kubwa-green-hub')}
            activeOpacity={0.7}
          >
            <Phone size={16} color={colors.action} />
            <Text style={styles.commPillText}>Call</Text>
          </TouchableOpacity>
        </View>

        {/* Primary CTA according to stage */}
        {demoState === 'G-T01' && (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setDemoState('G-T02')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>I'm on my way</Text>
          </TouchableOpacity>
        )}

        {demoState === 'G-T02' && (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setDemoState('G-T03')}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnText}>I've arrived</Text>
          </TouchableOpacity>
        )}

        {demoState === 'G-T03' && (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push('/pickup/REQ-001')}
            activeOpacity={0.8}
          >
            <Scale size={18} color={colors.onAction} style={{ marginRight: 8 }} />
            <Text style={styles.primaryBtnText}>See the weight and amount</Text>
          </TouchableOpacity>
        )}

        {/* Dispute / Exceptions link */}
        <TouchableOpacity
          style={styles.issueLink}
          onPress={() => router.push('/negotiation')}
          activeOpacity={0.7}
        >
          <AlertCircle size={14} color={colors.inkMuted} />
          <Text style={styles.issueLinkText}>Issues or counter-rate offered?</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Navigation */}
      <BottomNavBar activeTab="requests" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  yardPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  demoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
    gap: 6,
  },
  demoTitle: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: '#1E3A8A',
  },
  demoPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  demoPillActive: {
    backgroundColor: colors.action,
    borderColor: colors.action,
  },
  demoPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: '#1E3A8A',
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  screenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  reqCode: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  titleSection: {
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  subTitle: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 20,
  },
  escrowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.brandDeep,
    marginBottom: 12,
  },
  escrowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  escrowLabel: {
    fontFamily: fonts.interRegular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.onDeep,
  },
  escrowAmount: {
    fontFamily: fonts.manropeExtraBold,
    fontSize: 40,
    lineHeight: 44,
    color: colors.accent,
  },
  escrowShield: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escrowSubtext: {
    fontFamily: fonts.interRegular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.onDeep,
  },
  liveNavCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  liveNavHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  liveNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveNavTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: '#0369A1',
  },
  liveNavEtaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  liveNavEtaText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: '#0369A1',
  },
  liveNavDistance: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: '#0284C7',
    marginLeft: 26,
  },
  yardCard: {
    gap: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 12,
  },
  yardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  yardInfo: {
    flex: 1,
    gap: 2,
  },
  yardName: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 4,
  },
  yardAddress: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
  },
  openMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  openMapText: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.action,
  },
  checklistCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  checklistSectionTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 12,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  checkItemText: {
    fontSize: 13,
    color: colors.neutralText,
    fontFamily: fonts.interMedium,
  },
  yardStepsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  yardStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  yardStepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yardStepNumText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  yardStepText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    flex: 1,
  },
  yardStepDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  commRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  commPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    borderRadius: 24,
  },
  commPillText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  primaryBtn: {
    backgroundColor: colors.action,
    paddingVertical: 15,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.action,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 16,
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  issueLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  issueLinkText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    textDecorationLine: 'underline',
  },
});
