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
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Theme} from '../../config/theme';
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
        console.warn('Failed to retrieve place:', err);
      }
    },
    [onPlaceSelected],
  );

  const showDropdown = focused && suggestions.length > 0;

  return (
    <View style={[styles.wrapper, {paddingTop: insets.top + 8}]}>
      <View style={styles.bar}>
        {/* Hamburger */}
        <TouchableOpacity style={styles.menuBtn} onPress={onMenuPress} activeOpacity={0.7}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>

        {/* Search input */}
        <View style={styles.inputWrap}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.input}
            placeholder="Search a place…"
            placeholderTextColor={Theme.textMuted}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 200)}
            returnKeyType="search"
            autoCorrect={false}
          />
          {loading && <ActivityIndicator size="small" color={Theme.primary} />}
          {query.length > 0 && !loading && (
            <TouchableOpacity onPress={() => {setQuery(''); setSuggestions([]);}}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Suggestions dropdown */}
      {showDropdown && (
        <View style={styles.dropdown}>
          <FlatList
            data={suggestions}
            keyExtractor={(item) => item.mapboxId}
            keyboardShouldPersistTaps="handled"
            renderItem={({item}) => (
              <TouchableOpacity
                style={styles.suggestionRow}
                onPress={() => handleSelect(item)}
                activeOpacity={0.7}>
                <Text style={styles.suggestionName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.suggestionAddr} numberOfLines={1}>
                  {item.address}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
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
    paddingHorizontal: Theme.space.md,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.space.sm,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.bg,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4},
      android: {elevation: 3},
    }),
  },
  menuIcon: {fontSize: 20, color: Theme.text},
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.bg,
    paddingHorizontal: Theme.space.sm,
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.1, shadowRadius: 4},
      android: {elevation: 3},
    }),
  },
  searchIcon: {fontSize: 16, marginRight: 6},
  input: {
    flex: 1,
    fontSize: Theme.font.md,
    color: Theme.text,
    padding: 0,
  },
  clearBtn: {fontSize: 16, color: Theme.textMuted, paddingHorizontal: 4},
  dropdown: {
    marginTop: 4,
    backgroundColor: Theme.bg,
    borderRadius: Theme.radius.md,
    maxHeight: 260,
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.15, shadowRadius: 8},
      android: {elevation: 6},
    }),
  },
  suggestionRow: {
    paddingHorizontal: Theme.space.md,
    paddingVertical: Theme.space.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.divider,
  },
  suggestionName: {fontSize: Theme.font.md, color: Theme.text, fontWeight: '600'},
  suggestionAddr: {fontSize: Theme.font.sm, color: Theme.textSecondary, marginTop: 2},
});
