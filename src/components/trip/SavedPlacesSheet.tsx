/**
 * SavedPlacesSheet — full-screen overlay showing user-bookmarked places.
 *
 * Accessible from the hamburger menu → "Saved Places".
 * Each card shows: place name, address, saved date, optional note.
 * Tap the "+" to add the place as a stop in the current trip.
 * Back button re-opens the drawer menu.
 */
import React, {useEffect, useRef, useCallback} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ScrollView,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useSavedPlacesStore, {type SavedPlace} from '../../store/useSavedPlacesStore';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called when the user taps "+" to add a saved place as a stop in the current trip. */
  onAddToTrip?: (place: SavedPlace) => void;
}

function formatSavedDate(iso: string): string {
  try {
    const d = new Date(iso);
    const month = d.toLocaleString('en-US', {month: 'short'});
    const day = d.getDate();
    const year = d.getFullYear();
    return `${month} ${day}, ${year}`;
  } catch {
    return iso;
  }
}

export default function SavedPlacesSheet({visible, onClose, onAddToTrip}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  const places = useSavedPlacesStore((s) => s.places);
  const removePlace = useSavedPlacesStore((s) => s.removePlace);
  const clearAll = useSavedPlacesStore((s) => s.clearAll);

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

  const handleAddToTrip = useCallback(
    (place: SavedPlace) => {
      onAddToTrip?.(place);
    },
    [onAddToTrip],
  );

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
          <Text style={[styles.headerTitle, {color: C.text}]}>Saved Places</Text>
          <View style={{width: 22}} />
        </View>

        {/* Count + clear */}
        {places.length > 0 && (
          <View style={styles.countRow}>
            <Text style={[styles.countText, {color: C.textSecondary}]}>
              {places.length} place{places.length !== 1 ? 's' : ''}
            </Text>
            <TouchableOpacity onPress={clearAll} activeOpacity={0.7}>
              <Text style={styles.clearText}>Clear All</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Places list */}
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={places.length === 0 ? styles.emptyContainer : undefined}>

          {places.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="heart-outline" size={48} color={C.textMuted} />
              <Text style={[styles.emptyTitle, {color: C.text}]}>No saved places</Text>
              <Text style={[styles.emptySubtitle, {color: C.textSecondary}]}>
                Tap the heart on any stop to save it here. Add saved places to future trips instantly.
              </Text>
            </View>
          ) : (
            places.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                colors={C}
                onAddToTrip={() => handleAddToTrip(place)}
                onDelete={() => removePlace(place.id)}
              />
            ))
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

/* ─── Place Card ─── */

interface PlaceCardProps {
  place: SavedPlace;
  colors: ReturnType<typeof useAppColors>;
  onAddToTrip: () => void;
  onDelete: () => void;
}

function PlaceCard({place, colors: C, onAddToTrip, onDelete}: PlaceCardProps) {
  return (
    <View style={[styles.card, {backgroundColor: C.card, borderColor: C.border}]}>
      <View style={styles.cardBody}>
        {/* Place icon */}
        <View style={styles.placeIconWrap}>
          <Ionicons name="location" size={20} color={Theme.primary} />
        </View>

        {/* Name + address */}
        <View style={styles.placeInfo}>
          <Text style={[styles.placeName, {color: C.text}]} numberOfLines={1}>
            {place.name}
          </Text>
          <Text style={[styles.placeAddr, {color: C.textSecondary}]} numberOfLines={1}>
            {place.address}
          </Text>
          {place.note ? (
            <View style={styles.noteRow}>
              <Ionicons name="chatbubble-outline" size={10} color={C.textMuted} />
              <Text style={[styles.noteText, {color: C.textMuted}]} numberOfLines={1}>
                {place.note}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.savedDate, {color: C.textMuted}]}>
            Saved {formatSavedDate(place.savedAt)}
          </Text>
        </View>

        {/* Actions */}
        <View style={styles.cardActions}>
          {/* Quick-add to current trip */}
          <TouchableOpacity
            style={[styles.addBtn, {backgroundColor: Theme.primary + '18'}]}
            onPress={onAddToTrip}
            activeOpacity={0.7}
            hitSlop={{top: 4, bottom: 4, left: 4, right: 4}}>
            <Ionicons name="add" size={18} color={Theme.primary} />
          </TouchableOpacity>

          {/* Delete */}
          <TouchableOpacity
            onPress={onDelete}
            activeOpacity={0.6}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="trash-outline" size={15} color={C.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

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

  /* Count row */
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  countText: {
    fontSize: 13,
    fontWeight: '500',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF5A5A',
  },

  /* List */
  list: {
    flex: 1,
    paddingHorizontal: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Empty state */
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 10,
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

  /* Card */
  card: {
    borderRadius: Theme.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  placeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Theme.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeInfo: {
    flex: 1,
  },
  placeName: {
    fontSize: 14,
    fontWeight: '600',
  },
  placeAddr: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  noteText: {
    fontSize: 11,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  savedDate: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 3,
  },

  /* Card actions */
  cardActions: {
    alignItems: 'center',
    gap: 10,
  },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
