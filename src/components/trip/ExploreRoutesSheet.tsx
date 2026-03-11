/**
 * ExploreRoutesSheet — full-screen overlay showing AI-curated route collections.
 *
 * Accessible from the hamburger menu → "Explore Routes".
 * Generates routes dynamically based on user's current location via Gemini.
 *
 * Features:
 *  • Category filter chips (Culture, Food, Nature, Nightlife, etc.)
 *  • Difficulty / pace tags
 *  • "Let Milo Suggest" banner
 *  • "Plan This Trip" loads all stops into the planner
 *  • Back button re-opens the drawer menu
 */
import React, {useEffect, useRef, useState, useCallback, useMemo} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import type {LngLat} from '../../models/Location';
import type {TravelMode} from '../../config/constants';
import {
  fetchExploreRoutes,
  ROUTE_CATEGORIES,
  type ExploreRoute,
  type RouteCategory,
} from '../../services/exploreRoutes';

/* ─── Icon / color maps ─── */

const MODE_ICON: Record<TravelMode, string> = {
  driving: 'car',
  'transit-metro': 'train',
  'transit-bus': 'bus',
  cycling: 'bicycle',
  walking: 'walk',
};

const MODE_LABEL: Record<TravelMode, string> = {
  driving: 'Drive',
  'transit-metro': 'Metro',
  'transit-bus': 'Bus',
  cycling: 'Cycle',
  walking: 'Walk',
};

const DIFFICULTY_COLOR: Record<string, string> = {
  Easy: '#22C55E',
  Moderate: '#F59E0B',
  Active: '#EF4444',
};

const CATEGORY_COLOR: Record<string, string> = {
  culture: '#7C3AED',
  food: '#D97706',
  nature: '#059669',
  nightlife: '#6366F1',
  architecture: '#2563EB',
  local: '#EC4899',
};

/* ─── Props ─── */

interface Props {
  visible: boolean;
  onClose: () => void;
  userLocation: LngLat;
  /** Called when the user taps "Plan This Trip" on a route. */
  onPlanTrip?: (route: ExploreRoute) => void;
  /** Called when the user taps the "Ask Milo" banner. */
  onAskMilo?: () => void;
}

export default function ExploreRoutesSheet({
  visible,
  onClose,
  userLocation,
  onPlanTrip,
  onAskMilo,
}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  const [routes, setRoutes] = useState<ExploreRoute[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<RouteCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  /** Only fetch once per session (until user explicitly refreshes). */
  const hasFetched = useRef(false);

  const translateX = useRef(new Animated.Value(-400)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 200,
          mass: 0.9,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();

      // Fetch on first open
      if (!hasFetched.current) {
        loadRoutes();
      }
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -400,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateX, backdropOpacity]);

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchExploreRoutes(userLocation);
      setRoutes(result);
      hasFetched.current = true;
    } catch (err: any) {
      setError(err.message || 'Failed to load routes');
    } finally {
      setLoading(false);
    }
  }, [userLocation]);

  const handleRefresh = useCallback(() => {
    hasFetched.current = false;
    loadRoutes();
  }, [loadRoutes]);

  const filteredRoutes = useMemo(
    () =>
      activeCategory === 'all'
        ? routes
        : routes.filter((r) => r.category === activeCategory),
    [routes, activeCategory],
  );

  const toggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Panel */}
      <Animated.View
        style={[
          styles.panel,
          {
            backgroundColor: C.bg,
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 16,
            transform: [{translateX}],
          },
        ]}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="arrow-back" size={22} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, {color: C.text}]}>Explore Routes</Text>
          <TouchableOpacity
            onPress={handleRefresh}
            activeOpacity={0.7}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="refresh" size={20} color={loading ? C.textMuted : Theme.primary} />
          </TouchableOpacity>
        </View>

        {/* Category filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersRow}
          contentContainerStyle={styles.filtersContent}>
          {ROUTE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.filterChip,
                  {backgroundColor: active ? Theme.primary : C.card},
                ]}
                onPress={() => setActiveCategory(cat.key)}
                activeOpacity={0.7}>
                <Ionicons
                  name={cat.icon}
                  size={14}
                  color={active ? '#FFF' : C.textSecondary}
                />
                <Text
                  style={[
                    styles.filterLabel,
                    {color: active ? '#FFF' : C.textSecondary},
                  ]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Milo banner */}
        {onAskMilo && (
          <TouchableOpacity
            style={[styles.miloBanner, {backgroundColor: Theme.primary + '12'}]}
            onPress={() => {
              onClose();
              setTimeout(() => onAskMilo(), 200);
            }}
            activeOpacity={0.7}>
            <View style={styles.miloIconCircle}>
              <Ionicons name="sparkles" size={16} color="#FFF" />
            </View>
            <View style={styles.miloBannerText}>
              <Text style={[styles.miloBannerTitle, {color: C.text}]}>
                Let Milo build you a route
              </Text>
              <Text style={[styles.miloBannerSub, {color: C.textSecondary}]}>
                Tell me what you're in the mood for
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Theme.primary} />
          </TouchableOpacity>
        )}

        {/* Content */}
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            loading || error || filteredRoutes.length === 0
              ? styles.centeredContainer
              : styles.listPadding
          }>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Theme.primary} />
              <Text style={[styles.loadingText, {color: C.textSecondary}]}>
                Discovering routes near you...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.centerState}>
              <Ionicons name="cloud-offline-outline" size={48} color={C.textMuted} />
              <Text style={[styles.emptyTitle, {color: C.text}]}>Couldn't load routes</Text>
              <Text style={[styles.emptySubtitle, {color: C.textSecondary}]}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={handleRefresh} activeOpacity={0.7}>
                <Ionicons name="refresh" size={16} color="#FFF" />
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : filteredRoutes.length === 0 ? (
            <View style={styles.centerState}>
              <Ionicons name="compass-outline" size={48} color={C.textMuted} />
              <Text style={[styles.emptyTitle, {color: C.text}]}>No routes in this category</Text>
              <Text style={[styles.emptySubtitle, {color: C.textSecondary}]}>
                Try another filter or refresh to discover more.
              </Text>
            </View>
          ) : (
            filteredRoutes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                colors={C}
                expanded={expandedId === route.id}
                onToggleExpand={() => toggleExpand(route.id)}
                onPlanTrip={() => onPlanTrip?.(route)}
              />
            ))
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

/* ─── Route Card ─── */

interface RouteCardProps {
  route: ExploreRoute;
  colors: ReturnType<typeof useAppColors>;
  expanded: boolean;
  onToggleExpand: () => void;
  onPlanTrip: () => void;
}

function RouteCard({route, colors: C, expanded, onToggleExpand, onPlanTrip}: RouteCardProps) {
  const catColor = CATEGORY_COLOR[route.category] || '#6B7280';
  const diffColor = DIFFICULTY_COLOR[route.difficulty] || '#F59E0B';
  const modeIcon = MODE_ICON[route.mode] || 'walk';
  const modeLabel = MODE_LABEL[route.mode] || 'Walk';

  return (
    <View style={[styles.card, {backgroundColor: C.card, borderColor: C.border}]}>
      {/* Header: title + category */}
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={onToggleExpand}
        activeOpacity={0.7}>
        <View style={styles.cardTitleArea}>
          <Text style={[styles.cardTitle, {color: C.text}]} numberOfLines={2}>
            {route.title}
          </Text>
          <Text style={[styles.cardDesc, {color: C.textSecondary}]} numberOfLines={2}>
            {route.description}
          </Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={C.textMuted}
        />
      </TouchableOpacity>

      {/* Meta chips: category, difficulty, mode, duration, stops */}
      <View style={styles.metaRow}>
        <View style={[styles.metaChip, {backgroundColor: catColor + '18'}]}>
          <Text style={[styles.metaChipText, {color: catColor}]}>
            {route.category.charAt(0).toUpperCase() + route.category.slice(1)}
          </Text>
        </View>
        <View style={[styles.metaChip, {backgroundColor: diffColor + '18'}]}>
          <Text style={[styles.metaChipText, {color: diffColor}]}>{route.difficulty}</Text>
        </View>
        <View style={[styles.metaChip, {backgroundColor: C.bg}]}>
          <Ionicons name={modeIcon} size={12} color={C.textSecondary} />
          <Text style={[styles.metaChipText, {color: C.textSecondary}]}>{modeLabel}</Text>
        </View>
        <View style={[styles.metaChip, {backgroundColor: C.bg}]}>
          <Ionicons name="time-outline" size={12} color={C.textSecondary} />
          <Text style={[styles.metaChipText, {color: C.textSecondary}]}>{route.estimatedDuration}</Text>
        </View>
        <View style={[styles.metaChip, {backgroundColor: C.bg}]}>
          <Ionicons name="flag-outline" size={12} color={C.textSecondary} />
          <Text style={[styles.metaChipText, {color: C.textSecondary}]}>{route.stopCount} stops</Text>
        </View>
      </View>

      {/* Expanded: show stops + plan button */}
      {expanded && (
        <View style={styles.expandedSection}>
          <View style={[styles.stopsList, {borderTopColor: C.divider}]}>
            {route.stops.map((stop, i) => (
              <View key={i} style={styles.stopItem}>
                <View style={styles.stopDot}>
                  <Text style={styles.stopDotText}>{i + 1}</Text>
                </View>
                {i < route.stops.length - 1 && (
                  <View style={[styles.stopConnector, {backgroundColor: Theme.primary + '40'}]} />
                )}
                <View style={styles.stopInfo}>
                  <Text style={[styles.stopName, {color: C.text}]} numberOfLines={1}>
                    {stop.name}
                  </Text>
                  {stop.address ? (
                    <Text style={[styles.stopAddr, {color: C.textMuted}]} numberOfLines={1}>
                      {stop.address}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.planBtn}
            onPress={onPlanTrip}
            activeOpacity={0.8}>
            <Ionicons name="navigate" size={16} color="#FFF" />
            <Text style={styles.planBtnText}>Plan This Trip</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

/* ─── Styles ─── */

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '92%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 8, height: 0},
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: {elevation: 20},
    }),
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Filter chips */
  filtersRow: {
    maxHeight: 44,
    marginBottom: 10,
  },
  filtersContent: {
    paddingHorizontal: 14,
    gap: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Milo banner */
  miloBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 12,
    borderRadius: 14,
    gap: 10,
  },
  miloIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miloBannerText: {
    flex: 1,
  },
  miloBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  miloBannerSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },

  /* List */
  list: {
    flex: 1,
  },
  listPadding: {
    paddingHorizontal: 14,
    paddingBottom: 20,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },

  /* Center states (loading / error / empty) */
  centerState: {
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Theme.primary,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },

  /* Route card */
  card: {
    borderRadius: Theme.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    paddingBottom: 8,
    gap: 8,
  },
  cardTitleArea: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  cardDesc: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
    lineHeight: 17,
  },

  /* Meta chips row */
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 5,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  metaChipText: {
    fontSize: 10,
    fontWeight: '600',
  },

  /* Expanded section */
  expandedSection: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  stopsList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    marginBottom: 10,
  },
  stopItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  stopDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  stopDotText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFF',
  },
  stopConnector: {
    position: 'absolute',
    left: 9,
    top: 24,
    width: 2,
    height: 14,
    borderRadius: 1,
  },
  stopInfo: {
    flex: 1,
  },
  stopName: {
    fontSize: 13,
    fontWeight: '600',
  },
  stopAddr: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },

  /* Plan button */
  planBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.primary,
  },
  planBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
});
