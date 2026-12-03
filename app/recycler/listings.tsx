import React, { useState } from 'react';
import { LiveListings } from '@/components/live/LiveListings';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Modal,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Plus,
  MoreVertical,
  Check,
  MapPin,
  Package,
  ShieldCheck,
  Lock,
  Info,
  Edit3,
  PauseCircle,
  Trash2,
  Sparkles,
  CheckCircle2,
} from 'lucide-react-native';
import { AppHeader } from '../../components/common/AppHeader';
import RecyclerBottomNavBar from '../../components/common/RecyclerBottomNavBar';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
type ListingsViewMode =
  | 'list'
  | 'new_listing'
  | 'empty'
  | 'buy_offer'
  | 'action_sheet'
  | 'delete_modal'
  | 'published_toast';

function RecyclerListingsScreen() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ListingsViewMode>('list');

  // New listing form state
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>(['PET', 'Glass']);
  const [petPrice, setPetPrice] = useState('120');
  const [glassPrice, setGlassPrice] = useState('60');
  const [homePickup, setHomePickup] = useState(true);
  const [yardDropoff, setYardDropoff] = useState(true);

  // Buy offer form state
  const [offerMaterial, setOfferMaterial] = useState('PET');
  const [offerPrice, setOfferPrice] = useState('120');
  const [offerQty, setOfferQty] = useState('800');
  const [offerEnds, setOfferEnds] = useState('Sat 21 Nov');

  const materialsGrid = [
    { id: 'PET', label: 'PET', emoji: '🧴' },
    { id: 'HDPE', label: 'HDPE', emoji: '🛢️' },
    { id: 'Glass', label: 'Glass', emoji: '🍾' },
    { id: 'Aluminium', label: 'Aluminium', emoji: '🥫' },
    { id: 'Cardboard', label: 'Cardboard', emoji: '📦' },
    { id: 'Paper', label: 'Paper', emoji: '📄' },
    { id: 'Electronics', label: 'Electronics', emoji: '🔌' },
    { id: 'Textile', label: 'Textile', emoji: '👕' },
  ];

  const toggleMaterial = (id: string) => {
    setSelectedMaterials((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const offerTotal = (parseFloat(offerPrice) || 0) * (parseFloat(offerQty) || 0);

  const demoTabs: { id: ListingsViewMode; label: string }[] = [
    { id: 'list', label: '1. Active Listings' },
    { id: 'new_listing', label: '2. New Listing' },
    { id: 'empty', label: '3. Empty State' },
    { id: 'buy_offer', label: '4. Post Buy Offer' },
    { id: 'action_sheet', label: '5. Action Sheet' },
    { id: 'delete_modal', label: '6. Delete Modal' },
    { id: 'published_toast', label: '7. Published Toast' },
  ];

  const renderListingsBody = (showPublishedBanner = false) => (
    <View style={styles.contentWrap}>
      {showPublishedBanner && (
        <View style={styles.toastBanner}>
          <CheckCircle2 size={20} color={colors.action} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.toastTitle}>Listing published</Text>
            <Text style={styles.toastSub}>Households near you can see it now.</Text>
          </View>
        </View>
      )}

      {/* Top 3 Stat Cards */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>3</Text>
          <Text style={styles.statLabel}>listings</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>263</Text>
          <Text style={styles.statLabel}>views this week</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>31</Text>
          <Text style={styles.statLabel}>requests</Text>
        </View>
      </View>

      {/* Listing Card 1: Plastic and glass */}
      <View style={styles.listingCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardIconCircle}>
            <Package size={18} color={colors.action} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Plastic and glass</Text>
            <Text style={styles.cardCode}>COL-01</Text>
          </View>
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>✓ Active</Text>
          </View>
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={() => setViewMode('action_sheet')}
          >
            <MoreVertical size={18} color={colors.inkMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.chipsRow}>
          <View style={styles.matChip}>
            <Text style={styles.matChipText}>PET</Text>
          </View>
          <View style={styles.matChip}>
            <Text style={styles.matChipText}>Glass</Text>
          </View>
        </View>

        <View style={styles.locRow}>
          <MapPin size={13} color={colors.inkMuted} />
          <Text style={styles.locText}>Kubwa · 5 km around</Text>
        </View>

        <View style={styles.cardFooterRow}>
          <Text style={styles.pricePerKgText}>₦120/kg</Text>
          <Text style={styles.viewsReqText}>87 views · 9 requests</Text>
        </View>
      </View>

      {/* Listing Card 2: Paper and cardboard */}
      <View style={styles.listingCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardIconCircle}>
            <Package size={18} color={colors.action} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Paper and cardboard</Text>
            <Text style={styles.cardCode}>COL-02</Text>
          </View>
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>✓ Active</Text>
          </View>
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={() => setViewMode('action_sheet')}
          >
            <MoreVertical size={18} color={colors.inkMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.chipsRow}>
          <View style={styles.matChip}>
            <Text style={styles.matChipText}>Paper</Text>
          </View>
          <View style={styles.matChip}>
            <Text style={styles.matChipText}>Cardboard</Text>
          </View>
        </View>

        <View style={styles.locRow}>
          <MapPin size={13} color={colors.inkMuted} />
          <Text style={styles.locText}>Kubwa · drop-off only</Text>
        </View>

        <View style={styles.cardFooterRow}>
          <Text style={styles.pricePerKgText}>₦50/kg</Text>
          <Text style={styles.viewsReqText}>64 views · 6 requests</Text>
        </View>
      </View>

      {/* Listing Card 3: Aluminium cans (Paused) */}
      <View style={styles.listingCard}>
        <View style={styles.cardHeaderRow}>
          <View style={[styles.cardIconCircle, { backgroundColor: colors.canvas }]}>
            <Package size={18} color={colors.inkMuted} />
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.cardTitle}>Aluminium cans</Text>
            <Text style={styles.cardCode}>COL-03</Text>
          </View>
          <View style={styles.pausedBadge}>
            <Text style={styles.pausedBadgeText}>⏸ Paused</Text>
          </View>
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={() => setViewMode('action_sheet')}
          >
            <MoreVertical size={18} color={colors.inkMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.chipsRow}>
          <View style={styles.matChip}>
            <Text style={styles.matChipText}>Aluminium</Text>
          </View>
        </View>

        <View style={styles.locRow}>
          <MapPin size={13} color={colors.inkMuted} />
          <Text style={styles.locText}>Dutse · 3 km around</Text>
        </View>

        <View style={styles.cardFooterRow}>
          <Text style={[styles.pricePerKgText, { color: colors.neutralText }]}>₦600/kg</Text>
          <Text style={styles.viewsReqText}>34 views · 4 requests</Text>
        </View>
      </View>

      {/* Dashed Add Collection Box */}
      <TouchableOpacity
        style={styles.dashedAddBox}
        onPress={() => setViewMode('new_listing')}
      >
        <View style={styles.dashedPlusCircle}>
          <Plus size={18} color={colors.action} />
        </View>
        <Text style={styles.dashedAddTitle}>Add new collection</Text>
        <Text style={styles.dashedAddSub}>More listings reach more households</Text>
      </TouchableOpacity>

      {/* Post a Funded Wanted Buy Offer Button */}
      <TouchableOpacity
        style={styles.buyOfferPromoBtn}
        onPress={() => setViewMode('buy_offer')}
      >
        <ShieldCheck size={18} color={colors.action} />
        <Text style={styles.buyOfferPromoText}>Post a bulk Wanted Buy Offer →</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        // Wave only on the main page of this tab; inner pages get the plain header.
        showWave={viewMode === 'list'}
        showBack={true}
        rightAction="bell"
        onPressBell={() => router.push('/recycler/notifications' as any)}
      />

      {/* Sub-Header below green wave */}
      <View style={styles.header}>
        {viewMode === 'new_listing' || viewMode === 'buy_offer' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={() => setViewMode('list')} style={styles.backBtn}>
              <ArrowLeft size={22} color={colors.ink} strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.headerTitleSmall}>
              {viewMode === 'new_listing' ? 'New listing' : 'Buy offer'}
            </Text>
          </View>
        ) : (
          <Text style={styles.headerTitle}>Listings</Text>
        )}

        {(viewMode === 'list' || viewMode === 'published_toast') && (
          <TouchableOpacity
            onPress={() => setViewMode('new_listing')}
            style={styles.addHeaderLink}
          >
            <Text style={styles.addHeaderLinkText}>+ Add</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Demo Switcher Pills */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoPillsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoPillsScroll}
          >
            {demoTabs.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[styles.demoPill, viewMode === t.id && styles.demoPillActive]}
                onPress={() => setViewMode(t.id)}
              >
                <Text style={[styles.demoPillText, viewMode === t.id && styles.demoPillTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ================= FRAME 1 & 7: LISTINGS DASHBOARD ================= */}
        {viewMode === 'list' && renderListingsBody(false)}
        {viewMode === 'published_toast' && renderListingsBody(true)}

        {/* ================= FRAME 2: NEW LISTING FORM ================= */}
        {viewMode === 'new_listing' && (
          <View style={styles.contentWrap}>
            <Text style={styles.sectionTitle}>What do you buy?</Text>

            <View style={styles.gridWrap}>
              {materialsGrid.map((mat) => {
                const isSelected = selectedMaterials.includes(mat.id);
                return (
                  <TouchableOpacity
                    key={mat.id}
                    style={[styles.gridTile, isSelected && styles.gridTileSelected]}
                    onPress={() => toggleMaterial(mat.id)}
                  >
                    {isSelected && (
                      <View style={styles.tileCheckBadge}>
                        <Check size={10} color={colors.onAction} />
                      </View>
                    )}
                    <Text style={styles.tileEmoji}>{mat.emoji}</Text>
                    <Text style={[styles.tileLabel, isSelected && styles.tileLabelSelected]}>
                      {mat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Pricing Box */}
            <View style={styles.pricingCard}>
              <Text style={styles.pricingCardTitle}>Your price per kg · tap to change</Text>

              <Text style={styles.inputMatLabel}>PET</Text>
              <View style={styles.currencyInputWrap}>
                <Text style={styles.currencyPrefix}>₦</Text>
                <TextInput
                  style={styles.currencyTextInput}
                  keyboardType="numeric"
                  value={petPrice}
                  onChangeText={setPetPrice}
                />
                <Text style={styles.currencySuffix}>per kg</Text>
              </View>
              <Text style={styles.marketHint}>Market in Kubwa: ₦80–₦150</Text>

              <Text style={[styles.inputMatLabel, { marginTop: 14 }]}>Glass</Text>
              <View style={[styles.currencyInputWrap, { borderColor: colors.border }]}>
                <Text style={styles.currencyPrefix}>₦</Text>
                <TextInput
                  style={styles.currencyTextInput}
                  keyboardType="numeric"
                  value={glassPrice}
                  onChangeText={setGlassPrice}
                />
                <Text style={styles.currencySuffix}>per kg</Text>
              </View>
              <Text style={styles.marketHint}>Market in Kubwa: ₦30–₦70</Text>
            </View>

            <Text style={styles.sectionTitle}>How do you collect?</Text>
            <View style={styles.collectPillsRow}>
              <TouchableOpacity
                style={[styles.collectPill, homePickup && styles.collectPillActive]}
                onPress={() => setHomePickup(!homePickup)}
              >
                <Text style={[styles.collectPillText, homePickup && styles.collectPillTextActive]}>
                  {homePickup ? '✓ ' : ''}Home pickup
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.collectPill, yardDropoff && styles.collectPillActive]}
                onPress={() => setYardDropoff(!yardDropoff)}
              >
                <Text style={[styles.collectPillText, yardDropoff && styles.collectPillTextActive]}>
                  {yardDropoff ? '✓ ' : ''}Drop-off at my yard
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Minimum for home pickup</Text>
            <View style={styles.minWeightBox}>
              <Text style={styles.minWeightText}>3 kg minimum</Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 12 }]}
              onPress={() => setViewMode('published_toast')}
            >
              <Text style={styles.primaryBtnText}>Save listing</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= FRAME 3: EMPTY STATE ================= */}
        {viewMode === 'empty' && (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconCircle}>
              <Package size={32} color={colors.action} />
            </View>
            <Text style={styles.emptyTitle}>Add what you buy</Text>
            <Text style={styles.emptySub}>
              Households can only find you once you list the materials you buy and your prices.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { width: '100%', marginTop: 20 }]}
              onPress={() => setViewMode('new_listing')}
            >
              <Text style={styles.primaryBtnText}>Add your first listing</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= FRAME 4: POST A BUY OFFER ================= */}
        {viewMode === 'buy_offer' && (
          <View style={styles.contentWrap}>
            <View style={styles.trustedPill}>
              <ShieldCheck size={14} color={colors.action} />
              <Text style={styles.trustedPillText}>Trusted and business recyclers</Text>
            </View>

            <Text style={styles.offerMainTitle}>Post a buy offer</Text>
            <Text style={styles.offerMainSub}>
              Tell households exactly what you want. It shows in "Wanted near you" as Funded.
            </Text>

            <Text style={styles.sectionTitle}>Material</Text>
            <View style={styles.offerMatRow}>
              {['PET', 'HDPE', 'Cardboard', 'Aluminium'].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.collectPill, offerMaterial === m && styles.collectPillActive]}
                  onPress={() => setOfferMaterial(m)}
                >
                  <Text
                    style={[
                      styles.collectPillText,
                      offerMaterial === m && styles.collectPillTextActive,
                    ]}
                  >
                    {offerMaterial === m ? '✓ ' : ''}
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Price</Text>
                <View style={[styles.currencyInputWrap, { borderColor: colors.border, marginTop: 6 }]}>
                  <Text style={styles.currencyPrefix}>₦</Text>
                  <TextInput
                    style={styles.currencyTextInput}
                    keyboardType="numeric"
                    value={offerPrice}
                    onChangeText={setOfferPrice}
                  />
                  <Text style={styles.currencySuffix}>per kg</Text>
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>How much</Text>
                <View style={[styles.currencyInputWrap, { borderColor: colors.border, marginTop: 6 }]}>
                  <TextInput
                    style={styles.currencyTextInput}
                    keyboardType="numeric"
                    value={offerQty}
                    onChangeText={setOfferQty}
                  />
                  <Text style={styles.currencySuffix}>kg</Text>
                </View>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Offer ends</Text>
            <View style={[styles.currencyInputWrap, { borderColor: colors.border }]}>
              <TextInput
                style={styles.currencyTextInput}
                value={offerEnds}
                onChangeText={setOfferEnds}
              />
            </View>

            {/* Escrow Set-aside Card */}
            <View style={styles.offerEscrowCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Lock size={14} color={colors.inkMuted} />
                <Text style={styles.offerEscrowLabel}>Set aside from your wallet now</Text>
              </View>
              <Text style={styles.offerEscrowTotal}>
                ₦{offerTotal.toLocaleString()}
              </Text>
              <Text style={styles.offerEscrowFormula}>
                {offerQty} kg × ₦{offerPrice} per kg
              </Text>
              <View style={styles.divider} />
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                <Info size={14} color={colors.inkMuted} style={{ marginTop: 2 }} />
                <Text style={styles.offerEscrowNote}>
                  Households see your offer as Funded. Unused money comes back when the offer ends.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 12 }]}
              onPress={() => setViewMode('published_toast')}
            >
              <Text style={styles.primaryBtnText}>
                Set aside ₦{offerTotal.toLocaleString()} and post
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= FRAME 5 & 6: ACTION SHEET / DELETE MODAL PREVIEWS ================= */}
        {(viewMode === 'action_sheet' || viewMode === 'delete_modal') && renderListingsBody(false)}
      </ScrollView>

      {/* Floating Ask Mina Button */}
      <TouchableOpacity
        style={styles.floatingMinaBtn}
        onPress={() => router.push('/recycler/mina' as any)}
        activeOpacity={0.85}
      >
        <Image
          source={require('../../assets/images/mina-avatar.png')}
          style={{ width: 44, height: 44, borderRadius: 22 }}
          resizeMode="cover"
        />
      </TouchableOpacity>

      {/* Action Bottom Sheet Modal (Frame 5) */}
      <Modal
        visible={viewMode === 'action_sheet'}
        transparent
        animationType="slide"
        onRequestClose={() => setViewMode('list')}
      >
        <View style={styles.modalBackdropBottom}>
          <View style={styles.bottomSheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Plastic and glass</Text>
            <Text style={styles.sheetSub}>COL-01 · Active</Text>

            <TouchableOpacity
              style={styles.sheetRow}
              onPress={() => setViewMode('new_listing')}
            >
              <Edit3 size={18} color={colors.neutralText} />
              <Text style={styles.sheetRowText}>Edit listing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetRow}
              onPress={() => setViewMode('list')}
            >
              <PauseCircle size={18} color={colors.neutralText} />
              <Text style={styles.sheetRowText}>Pause listing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetRow}
              onPress={() => setViewMode('delete_modal')}
            >
              <Trash2 size={18} color={colors.errorText} />
              <Text style={[styles.sheetRowText, { color: colors.errorText }]}>Delete listing</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Delete Listing Confirmation Modal (Frame 6) */}
      <Modal
        visible={viewMode === 'delete_modal'}
        transparent
        animationType="fade"
        onRequestClose={() => setViewMode('list')}
      >
        <View style={styles.modalBackdropCenter}>
          <View style={styles.deleteDialogCard}>
            <View style={styles.deleteTrashCircle}>
              <Trash2 size={24} color={colors.errorText} />
            </View>
            <Text style={styles.deleteDialogTitle}>Delete this listing?</Text>
            <Text style={styles.deleteDialogSub}>
              Households won't see "Plastic and glass" any more. Pickups you already accepted stay.
            </Text>

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => setViewMode('list')}
            >
              <Text style={styles.primaryBtnText}>Keep listing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteTextBtn}
              onPress={() => setViewMode('list')}
            >
              <Text style={styles.deleteTextBtnLabel}>Delete listing</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 5-Tab Bottom Navigation */}
      <RecyclerBottomNavBar activeTab="Listings" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  headerTitleSmall: {
    fontFamily: fonts.interSemiBold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  addHeaderLink: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  addHeaderLinkText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  bellBtn: {
    padding: 6,
  },
  demoPillsContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.canvas,
    paddingVertical: 8,
  },
  demoPillsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  demoPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.canvas,
  },
  demoPillActive: {
    backgroundColor: colors.action,
  },
  demoPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  demoPillTextActive: {
    color: colors.onAction,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  contentWrap: {
    gap: 14,
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  toastTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  toastSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  statValue: {
    fontSize: 18,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  listingCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  cardCode: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    marginTop: 1,
  },
  activeBadge: {
    backgroundColor: colors.brandTint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  pausedBadge: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pausedBadgeText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  moreBtn: {
    padding: 6,
    marginLeft: 4,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  matChip: {
    backgroundColor: colors.canvas,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  matChipText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  locText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.canvas,
  },
  pricePerKgText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  viewsReqText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
  },
  dashedAddBox: {
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  dashedPlusCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  dashedAddTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  dashedAddSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  buyOfferPromoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.brandTint,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buyOfferPromoText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridTile: {
    width: '23%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...shadows.card,
  },
  gridTileSelected: {
    borderColor: colors.action,
    borderWidth: 1.5,
    backgroundColor: colors.brandTint,
  },
  tileCheckBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileEmoji: {
    fontSize: 20,
    fontFamily: fonts.interRegular,
    marginBottom: 6,
  },
  tileLabel: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  tileLabelSelected: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  pricingCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    ...shadows.card,
  },
  pricingCardTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 12,
  },
  inputMatLabel: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 6,
  },
  currencyInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.action,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  currencyPrefix: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginRight: 8,
  },
  currencyTextInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  currencySuffix: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  marketHint: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 4,
  },
  collectPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  collectPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  collectPillActive: {
    borderColor: colors.action,
    backgroundColor: colors.brandTint,
  },
  collectPillText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  collectPillTextActive: {
    color: colors.action,
    fontFamily: fonts.interSemiBold,
  },
  minWeightBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  minWeightText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  primaryBtn: {
    backgroundColor: colors.action,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  emptySub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  trustedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: colors.brandTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  trustedPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  offerMainTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  offerMainSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 18,
  },
  offerMatRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  offerEscrowCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 6,
    ...shadows.card,
  },
  offerEscrowLabel: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  offerEscrowTotal: {
    fontSize: 28,
    fontFamily: fonts.manropeExtraBold,
    color: colors.ink,
    marginTop: 6,
  },
  offerEscrowFormula: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.canvas,
    marginVertical: 10,
  },
  offerEscrowNote: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    flex: 1,
    lineHeight: 17,
  },
  floatingMinaBtn: {
    position: 'absolute',
    right: 16,
    bottom: 88,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F1729',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 60,
  },
  modalBackdropBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  bottomSheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 34,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
  },
  sheetSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.disabled,
    marginTop: 2,
    marginBottom: 14,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.canvas,
  },
  sheetRowText: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  modalBackdropCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  deleteDialogCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 22,
  },
  deleteTrashCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  deleteDialogTitle: {
    fontSize: 19,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
  },
  deleteDialogSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 19,
  },
  deleteTextBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  deleteTextBtnLabel: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.errorText,
  },
});

/** Real accounts get the live version; demo mode (?demo=1) keeps the designed samples. */
export default function RecyclerListingsScreenRoute() {
  return SHOW_DEMO_TOOLS ? <RecyclerListingsScreen /> : <LiveListings />;
}
