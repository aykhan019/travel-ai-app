/**
 * SearchHeader — top header with hamburger menu and location search bar.
 * Displays real-time suggestions from Mapbox Search Box API.
 *
 * NOTE: This file was repurposed from ErrorBanner.tsx to avoid FS delete issues.
 */
import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  Text,
  TouchableOpacity,
  FlatList,
  Keyboard,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import {SEARCH_DEBOUNCE_MS} from '../../config/constants';
import {suggestPlaces, retrievePlace} from '../../services/search';
import type {SearchSuggestion, LngLat} from '../../models/Location';

interface Props {
  proximity?: LngLat;
  onPlaceSelected: (place: import('../../models/Location').Place) => void;
  onMenuPress?: () => void;
}

export default function SearchHeader({proximity, onPlaceSelected, onMenuPress}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* ─── Debounced search ─── */
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        setLoading(true);
        const results = await suggestPlaces(query, proximity);
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, proximity]);

  /* ─── Select a suggestion ─── */
  const handleSelect = useCallback(
    async (suggestion: SearchSuggestion) => {
      Keyboard.dismiss();
      setQuery(suggestion.name);
      setSuggestions([]);
      setFocused(false);
      try {
        const place = await retrievePlace(suggestion.mapboxId);
        onPlaceSelected(place);
        setQuery('');
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : typeof err === 'string' ? err : String(err);
        console.warn('Failed to retrieve place:', msg);
      }
    },
    [onPlaceSelected],
  );

  const showDropdown = focused && suggestions.length > 0;

  return (
    <View style={[styles.wrapper, {paddingTop: insets.top + 8}]}>
      <View style={styles.bar}>
        {/* Hamburger */}
        <TouchableOpacity
          style={[styles.menuBtn, {backgroundColor: C.bg}]}
          onPress={onMenuPress}
          activeOpacity={0.7}>
          <Ionicons name="menu" size={22} color={Theme.primary} />
        </TouchableOpacity>

        {/* Search input + dropdown */}
        <View style={styles.searchArea}>
          <View style={[
            styles.inputWrap,
            {backgroundColor: C.bg, borderColor: focused ? Theme.primary : C.border},
          ]}>
            <Ionicons
              name="search-outline"
              size={19}
              color={Theme.primary}
              style={styles.searchIcon}
            />
            <TextInput
              style={[styles.input, {color: C.text}]}
              placeholder="Search a place…"
              placeholderTextColor={C.textMuted}
              value={query}
              onChangeText={setQuery}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 200)}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              spellCheck={false}
            />
            {loading && <ActivityIndicator size="small" color={Theme.primary} />}
            {query.length > 0 && !loading && (
              <TouchableOpacity onPress={() => {setQuery(''); setSuggestions([]);}}>
                <Ionicons name="close" size={18} color={C.textMuted} style={styles.clearBtn} />
              </TouchableOpacity>
            )}
          </View>

          {/* Suggestions dropdown */}
          {showDropdown && (
            <View style={[styles.dropdown, {backgroundColor: C.bg}]}>
              <FlatList
                data={suggestions}
                keyExtractor={(item) => item.mapboxId}
                keyboardShouldPersistTaps="handled"
                renderItem={({item}) => (
                  <TouchableOpacity
                    style={[styles.suggestionRow, {borderBottomColor: C.divider}]}
                    onPress={() => handleSelect(item)}
                    activeOpacity={0.7}>
                    <Ionicons
                      name="location"
                      size={18}
                      color={Theme.primary}
                      style={styles.suggestionIcon}
                    />
                    <View style={styles.suggestionText}>
                      <Text style={[styles.suggestionName, {color: C.text}]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={[styles.suggestionAddr, {color: C.textSecondary}]} numberOfLines={1}>
                        {item.address}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingLeft: Theme.space.md,
    paddingRight: 60,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.space.sm,
  },
  searchArea: {flex: 1, position: 'relative'},
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: Theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4},
      android: {elevation: 3},
    }),
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.space.sm,
    borderWidth: 1,
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4},
      android: {elevation: 3},
    }),
  },
  searchIcon: {fontSize: 16, marginRight: 6},
  input: {
    flex: 1,
    fontSize: Theme.font.md,
    padding: 0,
  },
  clearBtn: {fontSize: 16, paddingHorizontal: 4},
  dropdown: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    borderRadius: Theme.radius.md,
    maxHeight: 260,
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.15, shadowRadius: 8},
      android: {elevation: 6},
    }),
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Theme.space.md,
    paddingVertical: Theme.space.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  suggestionIcon: {marginRight: 10, marginTop: 1},
  suggestionText: {flex: 1},
  suggestionName: {fontSize: Theme.font.md, fontWeight: '600'},
  suggestionAddr: {fontSize: Theme.font.sm, marginTop: 2},
});
