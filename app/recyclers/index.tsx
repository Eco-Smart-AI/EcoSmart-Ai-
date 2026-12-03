import React, { useState, useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  List,
  Map as MapIcon,
  Filter,
  Sparkles,
  MapPin,
  ChevronDown,
  ChevronUp,
  Package,
  Search,
  Bell,
  Check,
  AlertCircle,
  Navigation,
  Clock,
  Lock,
} from 'lucide-react-native';

import { AppHeader } from '../../components/common/AppHeader';
import { BottomNavBar } from '../../components/common/BottomNavBar';
import { RecyclerCard } from '../../components/recyclers/RecyclerCard';
import { InteractiveMapView } from '../../components/recyclers/InteractiveMapView';
import { AutoMatchBottomSheet } from '../../components/sheets/AutoMatchBottomSheet';
import { LanguageBottomSheet } from '../../components/sheets/LanguageBottomSheet';
import { MOCK_RECYCLERS } from '../../data/mockRecyclers';
import { Recycler, RecyclerFilter, RecyclerSort } from '../../types/recycler';
import { colors, fonts, shadows } from '@/theme';

import { SHOW_DEMO_TOOLS } from '@/utils/demo';
import { showToast } from '@/utils/toast';
import { MaterialPickerSheet } from '../../components/sheets/MaterialPickerSheet';
import {
  ABUJA_AREAS as LIVE_AREAS,
  getSelection,
  setSelection,
  materialById,
  useMarketRates,
} from '@/utils/materials';
import { fetchRecyclers, toRecycler } from '@/utils/recyclers';
import { useLive } from '@/utils/pickups';
import { useProfile } from '@/utils/auth';
type RecyclersDemoState =
  | 'matches'
  | 'location_permission'
  | 'location_search'
  | 'no_match'
  | 'all_closed';

const ABUJA_AREAS = [
  { id: 'kubwa', name: 'Kubwa, Abuja', sub: 'Phase 2, Phase 4, Byazhin, Arab Road', activeCount: 5 },
  { id: 'bwari', name: 'Bwari, Abuja', sub: 'Central, Dutse Alhaji, Ushafa', activeCount: 3 },
  { id: 'gwarinpa', name: 'Gwarinpa, Abuja', sub: '1st–7th Avenue, Life Camp', activeCount: 4 },
  { id: 'wuse', name: 'Wuse / Central, Abuja', sub: 'Wuse II, Maitama, Utako', activeCount: 2 },
];

export default function RecyclersScreen() {
  const router = useRouter();

  const [demoState, setDemoState] = useState<RecyclersDemoState>('matches');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [filter, setFilter] = useState<RecyclerFilter>('all');
  const [sortBy, setSortBy] = useState<RecyclerSort>('best_match');
  const [showClosed, setShowClosed] = useState(false);
  const [selectedRecycler, setSelectedRecycler] = useState<Recycler>(MOCK_RECYCLERS[0]);
  const [autoMatchSheetVisible, setAutoMatchSheetVisible] = useState(false);
  const [langSheetVisible, setLangSheetVisible] = useState(false);
  const params = useLocalSearchParams<{ material?: string; kg?: string }>();
  const live = !SHOW_DEMO_TOOLS;
  const { profile } = useProfile();
  const market = useMarketRates();
  const [sel, setSel] = useState(() => {
    const s0 = getSelection();
    const p = {
      ...s0,
      ...(params.material ? { materialId: materialById(params.material).id } : {}),
      ...(Number(params.kg) > 0 ? { kg: Number(params.kg) } : {}),
    };
    return live ? setSelection(p) : p;
  });
  const [pickerVisible, setPickerVisible] = useState(false);
  const material = materialById(sel.materialId);
  const { data: rows, loading: rowsLoading } = useLive(fetchRecyclers, 30000, live);

  const [userWeightKg, setUserWeightKg] = useState<number>(live ? sel.kg : 3);
  const [selectedLocation, setSelectedLocation] = useState(
    live ? `${sel.area || profile?.area || 'Kubwa'}, Abuja` : 'Kubwa, Abuja'
  );
  const homeArea = selectedLocation.split(',')[0].trim();
  const [areaQuery, setAreaQuery] = useState('');

  // Real recyclers who buy this material, as cards.
  const liveRecyclers = useMemo(
    () =>
      (rows || [])
        .filter((r) => (r.materials_bought || []).includes(material.id))
        .map((r) => toRecycler(r, material.id, homeArea)),
    [rows, material.id, homeArea]
  );
  const source = live ? liveRecyclers : MOCK_RECYCLERS;
  const marketAvg = market[material.id]?.avg || 0;
  const listTitle = live ? material.title : 'PET bottles';

  // Filter recyclers
  const filteredRecyclers = useMemo(() => {
    let list = [...source];

    if (filter === 'pickup') {
      list = list.filter((r) => r.pickupAvailable);
    } else if (filter === 'dropoff') {
      list = list.filter((r) => r.dropoffAvailable);
    } else if (filter === 'open') {
      list = list.filter((r) => r.openToday);
    }

    if (sortBy === 'best_rate') {
      list.sort((a, b) => (b.rates.pet || marketAvg) - (a.rates.pet || marketAvg));
    } else if (sortBy === 'nearest') {
      list.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (live) {
      // Best match: covers your area first, then fits your amount, then price and rating.
      const fits = (r: Recycler) =>
        (r.pickupAvailable && userWeightKg >= r.minPickupKg) || r.dropoffAvailable ? 0 : 1;
      list.sort(
        (a, b) =>
          a.distanceKm - b.distanceKm ||
          fits(a) - fits(b) ||
          (b.rates.pet || marketAvg) - (a.rates.pet || marketAvg) ||
          b.rating - a.rating
      );
    }

    return list;
  }, [source, filter, sortBy, live, userWeightKg, marketAvg]);

  const openRecyclers = filteredRecyclers.filter((r) => r.openToday);
  const closedRecyclers = filteredRecyclers.filter((r) => !r.openToday);

  const areaOptions = useMemo(
    () =>
      live
        ? LIVE_AREAS.map((name) => ({
            id: name.toLowerCase(),
            name: `${name}, Abuja`,
            sub: 'Pilot area',
            activeCount: (rows || []).filter((r) =>
              (r.covered_areas || []).some((a) => a.toLowerCase() === name.toLowerCase())
            ).length,
          }))
        : ABUJA_AREAS,
    [live, rows]
  );

  const filteredAreas = useMemo(() => {
    if (!areaQuery.trim()) return areaOptions;
    const q = areaQuery.toLowerCase();
    return areaOptions.filter(
      (a) => a.name.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)
    );
  }, [areaQuery, areaOptions]);

  const chooseArea = (name: string) => {
    setSelectedLocation(name);
    if (live) setSel(setSelection({ area: name.split(',')[0].trim() }));
    setDemoState('matches');
  };

  // Live: the screen state follows the real list.
  const viewState: RecyclersDemoState =
    !live || demoState === 'location_search' || demoState === 'location_permission'
      ? demoState
      : !rowsLoading && liveRecyclers.length === 0
      ? 'no_match'
      : 'matches';

  // One request to every verified recycler who buys this (first to accept takes it).
  const sendOpenRequest = () =>
    router.push({
      pathname: '/recyclers/request-pickup' as any,
      params: {
        material: material.id,
        weight: String(userWeightKg),
        rate: String(marketAvg),
      },
    });

  const handleViewDetails = (recycler: Recycler) => {
    router.push({
      pathname: `/recyclers/[id]` as any,
      params: { id: recycler.id, weight: userWeightKg.toString(), material: material.id },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        showBack
        title="Recyclers near you"
        onOpenLanguage={() => setLangSheetVisible(true)}
      />

      {/* Top Demo State Switcher */}
      {SHOW_DEMO_TOOLS && (
        <View style={styles.demoBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.demoScroll}
          >
            <Text style={styles.demoBarLabel}>State:</Text>
            {(
              [
                { key: 'matches', label: '03 Matches' },
                { key: 'location_permission', label: 'Location · Permission' },
                { key: 'location_search', label: 'Location search' },
                { key: 'no_match', label: 'No local match' },
                { key: 'all_closed', label: 'All closed today' },
              ] as const
            ).map((item) => (
              <TouchableOpacity
                key={item.key}
                style={[styles.demoPill, demoState === item.key && styles.demoPillActive]}
                onPress={() => setDemoState(item.key)}
              >
                <Text
                  style={[
                    styles.demoPillText,
                    demoState === item.key && styles.demoPillTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.container}>
        {/* ======================================================= */}
        {/* STATE 1: Location · Permission                          */}
        {/* ======================================================= */}
        {viewState === 'location_permission' ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.stateScroll}
          >
            <View style={styles.permissionCard}>
              <View style={styles.locationIconCircle}>
                <MapPin size={32} color={colors.action} />
              </View>

              <Text style={styles.permissionTitle}>Where are you in Abuja?</Text>
              <Text style={styles.permissionDesc}>
                Turn on location so we can show verified recyclers who pick up in your neighbourhood.
              </Text>

              <View style={styles.privacyNoticeBox}>
                <Lock size={14} color={colors.action} />
                <Text style={styles.privacyNoticeText}>
                  Recyclers only see your general area (like Kubwa) until you book a pickup.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.primaryGreenBtn}
                onPress={() => {
                  setSelectedLocation('Kubwa, Abuja');
                  setDemoState('matches');
                }}
                activeOpacity={0.85}
              >
                <Navigation size={16} color={colors.onAction} />
                <Text style={styles.primaryGreenBtnText}>Allow location</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryOutlineBtn}
                onPress={() => setDemoState('location_search')}
                activeOpacity={0.75}
              >
                <Text style={styles.secondaryOutlineBtnText}>Type my area instead</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : viewState === 'location_search' ? (
          /* ======================================================= */
          /* STATE 2: Location search                                */
          /* ======================================================= */
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.stateScroll}
          >
            <Text style={styles.searchScreenTitle}>Choose your area</Text>
            <Text style={styles.searchScreenSub}>
              We'll show recyclers who pick up or have drop-off yards near you.
            </Text>

            {/* Search Input */}
            <View style={styles.searchInputWrap}>
              <Search size={18} color={colors.inkMuted} />
              <TextInput
                style={styles.searchInput}
                value={areaQuery}
                onChangeText={setAreaQuery}
                placeholder="Search Kubwa, Bwari, Gwarinpa..."
                placeholderTextColor={colors.disabled}
              />
            </View>

            {/* Use GPS Current Location (demo only until GPS is wired) */}
            {!live && (
            <TouchableOpacity
              style={styles.useGpsRow}
              onPress={() => {
                setSelectedLocation('Kubwa, Abuja');
                setDemoState('matches');
              }}
              activeOpacity={0.75}
            >
              <View style={styles.gpsIconCircle}>
                <Navigation size={16} color={colors.action} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.useGpsTitle}>Use my current location</Text>
                <Text style={styles.useGpsSub}>GPS · Kubwa Phase 4, Abuja</Text>
              </View>
            </TouchableOpacity>
            )}

            <Text style={styles.areaSectionLabel}>PILOT AREAS IN ABUJA</Text>

            <View style={styles.areaList}>
              {filteredAreas.map((area) => {
                const isSelected = selectedLocation === area.name;
                return (
                  <TouchableOpacity
                    key={area.id}
                    style={[styles.areaCard, isSelected && styles.areaCardSelected]}
                    onPress={() => chooseArea(area.name)}
                    activeOpacity={0.75}
                  >
                    <MapPin size={18} color={isSelected ? colors.action : colors.inkMuted} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.areaName}>{area.name}</Text>
                      <Text style={styles.areaSub}>{area.sub}</Text>
                    </View>
                    <View style={styles.areaCountPill}>
                      <Text style={styles.areaCountText}>
                        {live && area.activeCount === 0 ? 'None yet' : `${area.activeCount} active`}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          /* ======================================================= */
          /* STATES 3, 4, 5: Context Bar + Matches / No Match / Closed */
          /* ======================================================= */
          <>
            {/* Context Bar: Item & Location */}
            <View style={styles.contextBar}>
              <View style={styles.contextRow}>
                <View style={styles.contextLeft}>
                  <Package size={15} color={colors.action} />
                  <Text style={styles.contextTitle}>{listTitle} · ~{userWeightKg} kg</Text>
                  <Text style={styles.contextSub}>{live ? 'What you have' : 'From your scan'}</Text>
                </View>
                <TouchableOpacity
                  style={styles.editPill}
                  onPress={() =>
                    live ? setPickerVisible(true) : setUserWeightKg(userWeightKg === 3 ? 6 : 3)
                  }
                  activeOpacity={0.7}
                >
                  <Text style={styles.editPillText}>
                    {live ? 'Change' : userWeightKg === 3 ? 'Set 6kg' : 'Set 3kg'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.contextDivider} />

              <View style={styles.contextRow}>
                <View style={styles.contextLeft}>
                  <MapPin size={15} color={colors.inkMuted} />
                  <Text style={styles.contextLocation}>{selectedLocation}</Text>
                  <Text style={styles.contextSub}>{live ? 'Your area' : 'Saved address'}</Text>
                </View>
                <TouchableOpacity
                  style={styles.editPill}
                  onPress={() => setDemoState('location_search')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.editPillText}>Change</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* View Mode Toggle: List vs Map (map needs GPS; demo only for now) */}
            {!live && (
            <View style={styles.toggleRow}>
              <View style={styles.segmentedControl}>
                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    viewMode === 'list' && styles.segmentBtnActive,
                  ]}
                  onPress={() => setViewMode('list')}
                  activeOpacity={0.8}
                >
                  <List
                    size={16}
                    color={viewMode === 'list' ? colors.ink : colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      viewMode === 'list' && styles.segmentTextActive,
                    ]}
                  >
                    List
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    viewMode === 'map' && styles.segmentBtnActive,
                  ]}
                  onPress={() => setViewMode('map')}
                  activeOpacity={0.8}
                >
                  <MapIcon
                    size={16}
                    color={viewMode === 'map' ? colors.ink : colors.inkMuted}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      viewMode === 'map' && styles.segmentTextActive,
                    ]}
                  >
                    Map
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            )}

            {/* Filter Pills */}
            <View style={styles.filtersWrapper}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterScroll}
              >
                <TouchableOpacity
                  style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
                  onPress={() => setFilter('all')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filter === 'all' && styles.filterChipTextActive,
                    ]}
                  >
                    All
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, filter === 'pickup' && styles.filterChipActive]}
                  onPress={() => setFilter('pickup')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filter === 'pickup' && styles.filterChipTextActive,
                    ]}
                  >
                    Pickup
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, filter === 'dropoff' && styles.filterChipActive]}
                  onPress={() => setFilter('dropoff')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filter === 'dropoff' && styles.filterChipTextActive,
                    ]}
                  >
                    Drop-off
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterChip, filter === 'open' && styles.filterChipActive]}
                  onPress={() => setFilter('open')}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filter === 'open' && styles.filterChipTextActive,
                    ]}
                  >
                    Open now
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sortPill}
                  onPress={() =>
                    setSortBy(
                      sortBy === 'best_match'
                        ? 'best_rate'
                        : sortBy === 'best_rate'
                        ? 'nearest'
                        : 'best_match'
                    )
                  }
                  activeOpacity={0.7}
                >
                  <Filter size={12} color={colors.action} />
                  <Text style={styles.sortPillText}>
                    {sortBy === 'best_match'
                      ? 'Best match'
                      : sortBy === 'best_rate'
                      ? 'Best rate'
                      : live
                      ? 'My area first'
                      : 'Nearest'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            {/* MAIN BODY: NO MATCH / ALL CLOSED / MAP / LIST */}
            {viewState === 'no_match' ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.emptyScroll}
              >
                <View style={styles.noMatchCard}>
                  <View style={styles.alertIconBox}>
                    <AlertCircle size={24} color={colors.pendingText} />
                  </View>
                  <Text style={styles.noMatchTitle}>
                    {live
                      ? `No verified recyclers buy ${material.title} yet`
                      : 'No recyclers for PET in Kubwa yet'}
                  </Text>
                  <Text style={styles.noMatchDesc}>
                    {live
                      ? 'EcoSmart is adding recyclers in Abuja every week. Send a request anyway — any verified recycler who joins can accept it.'
                      : 'No local match for this search right now. Try a wider area or a drop-off hub.'}
                  </Text>

                  <TouchableOpacity
                    style={styles.widenSearchBtn}
                    onPress={() => (live ? sendOpenRequest() : setDemoState('matches'))}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.widenSearchBtnText}>
                      {live ? 'Send a pickup request' : 'Widen search to 10 km'}
                    </Text>
                  </TouchableOpacity>

                  {live ? (
                    <TouchableOpacity
                      style={[styles.seeHubsBtn, { marginTop: 10, alignSelf: 'center' }]}
                      activeOpacity={0.7}
                      onPress={() => setPickerVisible(true)}
                    >
                      <Text style={styles.seeHubsBtnText}>Choose another material</Text>
                    </TouchableOpacity>
                  ) : (
                  <View style={styles.emptyActionsRow}>
                    <TouchableOpacity
                      style={styles.notifyBtn}
                      activeOpacity={0.7}
                      onPress={() =>
                        showToast('Done. We’ll text you when a recycler is in your area.')
                      }
                    >
                      <Bell size={14} color={colors.ink} />
                      <Text style={styles.notifyBtnText}>Notify me</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.seeHubsBtn}
                      activeOpacity={0.7}
                      onPress={() => setDemoState('matches')}
                    >
                      <Text style={styles.seeHubsBtnText}>See drop-off hubs in Abuja</Text>
                    </TouchableOpacity>
                  </View>
                  )}
                </View>

                <View style={styles.adviceBox}>
                  <Text style={styles.adviceTitle}>
                    {live ? `Keep your ${material.title} ready` : 'Keep your PET ready'}
                  </Text>
                  <Text style={styles.adviceText}>
                    {live
                      ? 'Keep it clean and dry, and sorted by type. Recyclers pay more for clean, sorted waste.'
                      : 'Keep bottles clean and dry while we find a recycler. Your scan is saved.'}
                  </Text>
                </View>
              </ScrollView>
            ) : viewState === 'all_closed' ? (
              /* Recyclers near you · All closed right now */
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.emptyScroll}
              >
                <View style={styles.closedBannerCard}>
                  <View style={styles.closedIconBox}>
                    <Clock size={22} color={colors.pendingText} />
                  </View>
                  <Text style={styles.noMatchTitle}>
                    All recyclers in Kubwa are closed right now
                  </Text>
                  <Text style={styles.noMatchDesc}>
                    Most yards open Monday–Saturday, 6am–6pm. You can still send a pickup request for tomorrow morning.
                  </Text>

                  <TouchableOpacity
                    style={styles.widenSearchBtn}
                    onPress={() => setAutoMatchSheetVisible(true)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.widenSearchBtnText}>
                      Book pickup for tomorrow morning
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.counterText}>
                  {MOCK_RECYCLERS.length} recyclers reopen tomorrow at 6:00 AM
                </Text>

                {MOCK_RECYCLERS.slice(0, 3).map((rec) => (
                  <RecyclerCard
                    key={rec.id}
                    recycler={{ ...rec, openToday: false }}
                    userWeightKg={userWeightKg}
                    marketAvg={marketAvg}
                    onViewDetails={handleViewDetails}
                  />
                ))}
              </ScrollView>
            ) : viewMode === 'map' ? (
              <InteractiveMapView
                recyclers={MOCK_RECYCLERS}
                selectedRecycler={selectedRecycler}
                onSelectRecycler={(r) => setSelectedRecycler(r)}
                onViewDetails={handleViewDetails}
                userWeightKg={userWeightKg}
              />
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listScroll}
              >
                <Text style={styles.counterText}>
                  {live
                    ? rowsLoading && !rows
                      ? 'Finding recyclers…'
                      : `${filteredRecyclers.length} verified recycler${
                          filteredRecyclers.length === 1 ? ' buys' : 's buy'
                        } ${material.title}`
                    : `${MOCK_RECYCLERS.length} recyclers buy PET within 5 km`}
                </Text>

                {openRecyclers.map((recycler, index) => (
                  <RecyclerCard
                    key={recycler.id}
                    recycler={recycler}
                    isBestMatch={index === 0 && sortBy === 'best_match'}
                    userWeightKg={userWeightKg}
                    marketAvg={marketAvg}
                    onViewDetails={handleViewDetails}
                  />
                ))}

                {closedRecyclers.length > 0 && (
                  <View style={styles.accordionSection}>
                    <TouchableOpacity
                      style={styles.accordionHeader}
                      onPress={() => setShowClosed(!showClosed)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.accordionHeaderText}>
                        {live
                          ? `${closedRecyclers.length} more ${closedRecyclers.length === 1 ? "isn't" : "aren't"} working today`
                          : `${closedRecyclers.length} more recyclers are closed today`}
                      </Text>
                      <Text style={styles.accordionActionText}>
                        {showClosed ? 'Hide' : 'Show'}
                      </Text>
                      {showClosed ? (
                        <ChevronUp size={16} color={colors.action} />
                      ) : (
                        <ChevronDown size={16} color={colors.action} />
                      )}
                    </TouchableOpacity>

                    {showClosed && (
                      <View style={{ marginTop: 10 }}>
                        {closedRecyclers.map((recycler) => (
                          <RecyclerCard
                            key={recycler.id}
                            recycler={recycler}
                            userWeightKg={userWeightKg}
                            marketAvg={marketAvg}
                            onViewDetails={handleViewDetails}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.matchPromptCard}>
                  <View style={styles.matchIconCircle}>
                    <Sparkles size={20} color={colors.action} />
                  </View>
                  <Text style={styles.matchPromptTitle}>Not sure who to pick?</Text>
                  <Text style={styles.matchPromptDesc}>
                    {live
                      ? `Send one request to every verified recycler who buys ${material.title}. The first to accept takes it.`
                      : `Send one request to nearby recyclers who pick up ~${userWeightKg} kg. The first to accept takes it.`}
                  </Text>
                  <TouchableOpacity
                    style={styles.matchPromptBtn}
                    onPress={() => (live ? sendOpenRequest() : setAutoMatchSheetVisible(true))}
                    activeOpacity={0.85}
                  >
                    <Sparkles size={16} color={colors.onAction} />
                    <Text style={styles.matchPromptBtnText}>Let EcoSmart match me</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </>
        )}

        <BottomNavBar activeTab="requests" />
      </View>

      <AutoMatchBottomSheet
        visible={autoMatchSheetVisible}
        onClose={() => setAutoMatchSheetVisible(false)}
        onSubmit={(data) => {
          showToast(`Request sent for ${data.day} (${data.timeSlot}). Recyclers are reviewing it.`);
        }}
        weightKg={userWeightKg}
      />

      <MaterialPickerSheet
        visible={pickerVisible}
        materialId={material.id}
        kg={userWeightKg}
        onClose={() => setPickerVisible(false)}
        onDone={(materialId, kg) => {
          setSel(setSelection({ materialId, kg }));
          setUserWeightKg(kg);
          setPickerVisible(false);
        }}
      />

      <LanguageBottomSheet
        visible={langSheetVisible}
        onClose={() => setLangSheetVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  demoBar: {
    backgroundColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 8,
  },
  demoScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  demoBarLabel: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginRight: 4,
  },
  demoPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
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
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.canvas,
  },
  stateScroll: {
    padding: 18,
    paddingBottom: 32,
  },
  permissionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    marginTop: 12,
    ...shadows.card,
  },
  locationIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  permissionTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 8,
  },
  permissionDesc: {
    fontSize: 15,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  privacyNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.brandTint,
    padding: 12,
    borderRadius: 12,
    width: '100%',
    marginBottom: 20,
  },
  privacyNoticeText: {
    fontSize: 12,
    color: colors.action,
    fontFamily: fonts.interSemiBold,
    lineHeight: 17,
    flex: 1,
  },
  primaryGreenBtn: {
    backgroundColor: colors.action,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 999,
    width: '100%',
    marginBottom: 10,
  },
  primaryGreenBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.onAction,
  },
  secondaryOutlineBtn: {
    borderWidth: 1.5,
    borderColor: colors.border,
    height: 52,
    borderRadius: 999,
    width: '100%',
    alignItems: 'center',
  },
  secondaryOutlineBtnText: {
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  searchScreenTitle: {
    fontSize: 22,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 4,
  },
  searchScreenSub: {
    fontSize: 13.5,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 19,
    marginBottom: 16,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceSunken,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: fonts.interRegular,
    color: colors.ink,
  },
  useGpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.brandTint,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#C7E4B2',
    marginBottom: 20,
  },
  gpsIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  useGpsTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  useGpsSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.action,
    marginTop: 1,
  },
  areaSectionLabel: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  areaList: {
    gap: 10,
  },
  areaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  areaCardSelected: {
    borderColor: colors.action,
    backgroundColor: colors.surfaceSunken,
  },
  areaName: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  areaSub: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    marginTop: 2,
  },
  areaCountPill: {
    backgroundColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  areaCountText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  contextBar: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 10,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    zIndex: 5,
  },
  contextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contextLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  contextTitle: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  contextLocation: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  contextSub: {
    fontSize: 11,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
  },
  contextDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 8,
  },
  editPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  editPillText: {
    fontSize: 11,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
    zIndex: 5,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
  },
  segmentTextActive: {
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  filtersWrapper: {
    marginBottom: 10,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterChipText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.neutralText,
  },
  filterChipTextActive: {
    color: colors.onAction,
    fontFamily: fonts.interSemiBold,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: '#D5E8C8',
  },
  sortPillText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
  },
  listScroll: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  counterText: {
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    marginBottom: 12,
  },
  accordionSection: {
    marginBottom: 16,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSunken,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accordionHeaderText: {
    fontSize: 12.5,
    fontFamily: fonts.interSemiBold,
    color: colors.inkMuted,
    flex: 1,
  },
  accordionActionText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.action,
    marginRight: 4,
  },
  matchPromptCard: {
    backgroundColor: colors.brandWash,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D5E8C8',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  matchIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  matchPromptTitle: {
    fontSize: 16,
    fontFamily: fonts.manropeBold,
    color: colors.ink,
    marginBottom: 4,
  },
  matchPromptDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 14,
  },
  matchPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 12,
  },
  matchPromptBtnText: {
    color: colors.onAction,
    fontSize: 13,
    fontFamily: fonts.interSemiBold,
  },
  emptyScroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  noMatchCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    marginBottom: 16,
  },
  closedBannerCard: {
    backgroundColor: colors.pendingBg,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  closedIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.pendingBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  noMatchTitle: {
    fontSize: 17,
    fontFamily: fonts.manropeBold,
    color: colors.pendingText,
    textAlign: 'center',
    marginBottom: 6,
  },
  noMatchDesc: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  widenSearchBtn: {
    backgroundColor: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  widenSearchBtnText: {
    color: colors.onAction,
    fontSize: 16,
    fontFamily: fonts.interSemiBold,
  },
  emptyActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  notifyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  notifyBtnText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  seeHubsBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  seeHubsBtnText: {
    fontSize: 12,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
  },
  adviceBox: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adviceTitle: {
    fontSize: 15,
    fontFamily: fonts.interSemiBold,
    color: colors.ink,
    marginBottom: 4,
  },
  adviceText: {
    fontSize: 13,
    fontFamily: fonts.interRegular,
    color: colors.inkMuted,
    lineHeight: 17,
  },
});
