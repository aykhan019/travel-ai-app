/**
 * SettingsSheet — full-screen overlay for app preferences.
 *
 * Sections:
 *  1. Profile — edit name, handle, home city
 *  2. Navigation — default mode, distance unit, highway/toll avoidance
 *  3. Map — map style, traffic overlay
 *  4. Notifications — arrival alerts, trip reminders
 *  5. Privacy — search history toggle
 *  6. Data — clear trip history, saved trips, saved places
 *  7. About — app version
 *
 * Same slide-in pattern as PreviousTripsSheet / SavedTripsSheet.
 * Back button re-opens the drawer menu.
 */
import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ScrollView,
  Switch,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useThemeStore, {type ThemeMode} from '../../store/useThemeStore';
import useAuthStore from '../../store/useAuthStore';
import useSettingsStore, {
  type DistanceUnit,
  type MapStyle,
} from '../../store/useSettingsStore';
import useTripHistoryStore from '../../store/useTripHistoryStore';
import useSavedTripsStore from '../../store/useSavedTripsStore';
import useSavedPlacesStore from '../../store/useSavedPlacesStore';
import {TRAVEL_MODES, type TravelMode} from '../../config/constants';

/* ─── Constants ─── */

const THEME_OPTIONS: {mode: ThemeMode; icon: string; label: string}[] = [
  {mode: 'light', icon: 'sunny', label: 'Light'},
  {mode: 'dark', icon: 'moon', label: 'Dark'},
  {mode: 'system', icon: 'phone-portrait', label: 'System'},
];

const UNIT_OPTIONS: {value: DistanceUnit; label: string}[] = [
  {value: 'km', label: 'Kilometers'},
  {value: 'mi', label: 'Miles'},
];

const MAP_STYLE_OPTIONS: {value: MapStyle; icon: string; label: string}[] = [
  {value: 'streets', icon: 'map-outline', label: 'Streets'},
  {value: 'satellite', icon: 'earth-outline', label: 'Satellite'},
  {value: 'outdoors', icon: 'trail-sign-outline', label: 'Outdoors'},
];

/* ─── Props ─── */

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function SettingsSheet({visible, onClose}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  /* ─── Stores ─── */
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const settings = useSettingsStore();
  const setSetting = useSettingsStore((s) => s.set);

  const clearTripHistory = useTripHistoryStore((s) => s.clearAll);
  const clearSavedTrips = useSavedTripsStore((s) => s.clearAll);
  const clearSavedPlaces = useSavedPlacesStore((s) => s.clearAll);

  const tripHistoryCount = useTripHistoryStore((s) => s.trips.length);
  const savedTripsCount = useSavedTripsStore((s) => s.trips.length);
  const savedPlacesCount = useSavedPlacesStore((s) => s.places.length);

  /* ─── Editing states ─── */
  const [editingName, setEditingName] = useState(false);
  const [editingHandle, setEditingHandle] = useState(false);
  const [editingCity, setEditingCity] = useState(false);
  const [nameVal, setNameVal] = useState(profile.name);
  const [handleVal, setHandleVal] = useState(profile.handle);
  const [cityVal, setCityVal] = useState(profile.homeCity);

  // Sync profile values when sheet opens
  useEffect(() => {
    if (visible) {
      setNameVal(profile.name);
      setHandleVal(profile.handle);
      setCityVal(profile.homeCity);
      setEditingName(false);
      setEditingHandle(false);
      setEditingCity(false);
    }
  }, [visible, profile]);

  /* ─── Animation ─── */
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

  /* ─── Profile save helpers ─── */
  const saveName = useCallback(() => {
    updateProfile({name: nameVal.trim()});
    setEditingName(false);
  }, [nameVal, updateProfile]);

  const saveHandle = useCallback(() => {
    updateProfile({handle: handleVal.trim()});
    setEditingHandle(false);
  }, [handleVal, updateProfile]);

  const saveCity = useCallback(() => {
    updateProfile({homeCity: cityVal.trim()});
    setEditingCity(false);
  }, [cityVal, updateProfile]);

  /* ─── Data clear with confirmation ─── */
  const confirmClear = useCallback(
    (label: string, count: number, action: () => void) => {
      if (count === 0) return;
      Alert.alert(
        `Clear ${label}?`,
        `This will permanently remove ${count} ${label.toLowerCase()}. This action cannot be undone.`,
        [
          {text: 'Cancel', style: 'cancel'},
          {text: 'Clear', style: 'destructive', onPress: action},
        ],
      );
    },
    [],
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
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="arrow-back" size={22} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, {color: C.text}]}>Settings</Text>
          <View style={{width: 22}} />
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentPadding}>

          {/* ═══════ PROFILE ═══════ */}
          <SectionHeader icon="person-outline" title="Profile" color={C} />

          <SettingsRow
            label="Name"
            color={C}
            editing={editingName}
            value={nameVal}
            displayValue={profile.name || 'Not set'}
            onEdit={() => setEditingName(true)}
            onChangeText={setNameVal}
            onSave={saveName}
            onCancel={() => { setEditingName(false); setNameVal(profile.name); }}
          />
          <SettingsRow
            label="Handle"
            color={C}
            editing={editingHandle}
            value={handleVal}
            displayValue={profile.handle ? `@${profile.handle}` : 'Not set'}
            onEdit={() => setEditingHandle(true)}
            onChangeText={setHandleVal}
            onSave={saveHandle}
            onCancel={() => { setEditingHandle(false); setHandleVal(profile.handle); }}
          />
          <SettingsRow
            label="Home City"
            color={C}
            editing={editingCity}
            value={cityVal}
            displayValue={profile.homeCity || 'Not set'}
            onEdit={() => setEditingCity(true)}
            onChangeText={setCityVal}
            onSave={saveCity}
            onCancel={() => { setEditingCity(false); setCityVal(profile.homeCity); }}
          />

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ APPEARANCE ═══════ */}
          <SectionHeader icon="color-palette-outline" title="Appearance" color={C} />

          <View style={[styles.toggleRow, {backgroundColor: C.card}]}>
            {THEME_OPTIONS.map((opt) => {
              const active = themeMode === opt.mode;
              return (
                <TouchableOpacity
                  key={opt.mode}
                  style={[styles.toggleBtn, active && styles.toggleBtnActive]}
                  onPress={() => setThemeMode(opt.mode)}
                  activeOpacity={0.75}>
                  <Ionicons
                    name={opt.icon}
                    size={15}
                    color={active ? '#FFF' : C.textSecondary}
                  />
                  <Text
                    style={[
                      styles.toggleBtnText,
                      {color: active ? '#FFF' : C.textSecondary},
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ NAVIGATION ═══════ */}
          <SectionHeader icon="navigate-outline" title="Navigation" color={C} />

          <Text style={[styles.fieldLabel, {color: C.textSecondary}]}>Default Travel Mode</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipRow}
            contentContainerStyle={styles.chipRowContent}>
            {TRAVEL_MODES.map((m) => {
              const active = settings.defaultTravelMode === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  style={[
                    styles.chip,
                    {backgroundColor: active ? Theme.primary : C.card},
                  ]}
                  onPress={() => setSetting('defaultTravelMode', m.key)}
                  activeOpacity={0.7}>
                  <Ionicons
                    name={m.icon}
                    size={14}
                    color={active ? '#FFF' : C.textSecondary}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      {color: active ? '#FFF' : C.textSecondary},
                    ]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={[styles.fieldLabel, {color: C.textSecondary, marginTop: 14}]}>
            Distance Unit
          </Text>
          <View style={[styles.toggleRow, {backgroundColor: C.card}]}>
            {UNIT_OPTIONS.map((opt) => {
              const active = settings.distanceUnit === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.toggleBtn, active && styles.toggleBtnActive]}
                  onPress={() => setSetting('distanceUnit', opt.value)}
                  activeOpacity={0.75}>
                  <Text
                    style={[
                      styles.toggleBtnText,
                      {color: active ? '#FFF' : C.textSecondary},
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <SwitchRow
            icon="speedometer-outline"
            label="Avoid Highways"
            color={C}
            value={settings.avoidHighways}
            onToggle={(v) => setSetting('avoidHighways', v)}
          />
          <SwitchRow
            icon="cash-outline"
            label="Avoid Tolls"
            color={C}
            value={settings.avoidTolls}
            onToggle={(v) => setSetting('avoidTolls', v)}
          />

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ MAP ═══════ */}
          <SectionHeader icon="map-outline" title="Map" color={C} />

          <Text style={[styles.fieldLabel, {color: C.textSecondary}]}>Map Style</Text>
          <View style={styles.mapStyleRow}>
            {MAP_STYLE_OPTIONS.map((opt) => {
              const active = settings.mapStyle === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.mapStyleCard,
                    {
                      backgroundColor: C.card,
                      borderColor: active ? Theme.primary : C.border,
                      borderWidth: active ? 2 : 1,
                    },
                  ]}
                  onPress={() => setSetting('mapStyle', opt.value)}
                  activeOpacity={0.7}>
                  <Ionicons
                    name={opt.icon}
                    size={22}
                    color={active ? Theme.primary : C.textSecondary}
                  />
                  <Text
                    style={[
                      styles.mapStyleLabel,
                      {color: active ? Theme.primary : C.textSecondary},
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <SwitchRow
            icon="car-outline"
            label="Show Traffic"
            color={C}
            value={settings.showTraffic}
            onToggle={(v) => setSetting('showTraffic', v)}
          />

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ NOTIFICATIONS ═══════ */}
          <SectionHeader icon="notifications-outline" title="Notifications" color={C} />

          <SwitchRow
            icon="location-outline"
            label="Arrival Alerts"
            subtitle="Get notified when you're near a stop"
            color={C}
            value={settings.arrivalAlerts}
            onToggle={(v) => setSetting('arrivalAlerts', v)}
          />
          <SwitchRow
            icon="alarm-outline"
            label="Trip Reminders"
            subtitle="Reminders for planned trips"
            color={C}
            value={settings.tripReminders}
            onToggle={(v) => setSetting('tripReminders', v)}
          />

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ PRIVACY ═══════ */}
          <SectionHeader icon="shield-outline" title="Privacy" color={C} />

          <SwitchRow
            icon="search-outline"
            label="Save Search History"
            subtitle="Remember recent place searches"
            color={C}
            value={settings.saveSearchHistory}
            onToggle={(v) => setSetting('saveSearchHistory', v)}
          />

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ DATA MANAGEMENT ═══════ */}
          <SectionHeader icon="server-outline" title="Data Management" color={C} />

          <DataClearRow
            icon="time-outline"
            label="Clear Trip History"
            count={tripHistoryCount}
            color={C}
            onPress={() => confirmClear('Trip History', tripHistoryCount, clearTripHistory)}
          />
          <DataClearRow
            icon="bookmark-outline"
            label="Clear Saved Trips"
            count={savedTripsCount}
            color={C}
            onPress={() => confirmClear('Saved Trips', savedTripsCount, clearSavedTrips)}
          />
          <DataClearRow
            icon="heart-outline"
            label="Clear Saved Places"
            count={savedPlacesCount}
            color={C}
            onPress={() => confirmClear('Saved Places', savedPlacesCount, clearSavedPlaces)}
          />

          <TouchableOpacity
            style={[styles.resetBtn, {borderColor: Theme.error + '40'}]}
            onPress={() => {
              Alert.alert(
                'Reset All Settings?',
                'This will restore all settings to their defaults. Your trips and saved places will NOT be affected.',
                [
                  {text: 'Cancel', style: 'cancel'},
                  {text: 'Reset', style: 'destructive', onPress: settings.reset},
                ],
              );
            }}
            activeOpacity={0.7}>
            <Ionicons name="refresh" size={16} color={Theme.error} />
            <Text style={[styles.resetBtnText, {color: Theme.error}]}>
              Reset All Settings
            </Text>
          </TouchableOpacity>

          <View style={[styles.divider, {backgroundColor: C.divider}]} />

          {/* ═══════ ABOUT ═══════ */}
          <SectionHeader icon="information-circle-outline" title="About" color={C} />

          <View style={[styles.aboutCard, {backgroundColor: C.card}]}>
            <View style={styles.aboutRow}>
              <Text style={[styles.aboutLabel, {color: C.textSecondary}]}>App</Text>
              <Text style={[styles.aboutValue, {color: C.text}]}>Travide</Text>
            </View>
            <View style={[styles.aboutDivider, {backgroundColor: C.divider}]} />
            <View style={styles.aboutRow}>
              <Text style={[styles.aboutLabel, {color: C.textSecondary}]}>Version</Text>
              <Text style={[styles.aboutValue, {color: C.text}]}>1.0.0</Text>
            </View>
            <View style={[styles.aboutDivider, {backgroundColor: C.divider}]} />
            <View style={styles.aboutRow}>
              <Text style={[styles.aboutLabel, {color: C.textSecondary}]}>AI Engine</Text>
              <Text style={[styles.aboutValue, {color: C.text}]}>Gemini 2.0 Flash</Text>
            </View>
          </View>

          <Text style={[styles.footerText, {color: C.textMuted}]}>
            Made with love for travelers everywhere.
          </Text>

        </ScrollView>
      </Animated.View>
    </View>
  );
}

/* ═══════════════════════════════════════════════════
   Sub-components
   ═══════════════════════════════════════════════════ */

/* ─── Section Header ─── */

function SectionHeader({
  icon,
  title,
  color: C,
}: {
  icon: string;
  title: string;
  color: ReturnType<typeof useAppColors>;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Ionicons name={icon} size={18} color={Theme.primary} />
      <Text style={[styles.sectionTitle, {color: C.text}]}>{title}</Text>
    </View>
  );
}

/* ─── Editable settings row ─── */

function SettingsRow({
  label,
  color: C,
  editing,
  value,
  displayValue,
  onEdit,
  onChangeText,
  onSave,
  onCancel,
}: {
  label: string;
  color: ReturnType<typeof useAppColors>;
  editing: boolean;
  value: string;
  displayValue: string;
  onEdit: () => void;
  onChangeText: (t: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={[styles.settingsRow, {borderBottomColor: C.divider}]}>
      <Text style={[styles.settingsLabel, {color: C.textSecondary}]}>{label}</Text>
      {editing ? (
        <View style={styles.editRow}>
          <TextInput
            style={[styles.editInput, {color: C.text, borderColor: Theme.primary}]}
            value={value}
            onChangeText={onChangeText}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={onSave}
          />
          <TouchableOpacity onPress={onSave} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="checkmark-circle" size={24} color={Theme.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onCancel} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="close-circle" size={24} color={C.textMuted} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.editTap} onPress={onEdit} activeOpacity={0.6}>
          <Text style={[styles.settingsValue, {color: C.text}]} numberOfLines={1}>
            {displayValue}
          </Text>
          <Ionicons name="pencil-outline" size={14} color={C.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
}

/* ─── Switch row ─── */

function SwitchRow({
  icon,
  label,
  subtitle,
  color: C,
  value,
  onToggle,
}: {
  icon: string;
  label: string;
  subtitle?: string;
  color: ReturnType<typeof useAppColors>;
  value: boolean;
  onToggle: (val: boolean) => void;
}) {
  return (
    <View style={styles.switchRow}>
      <Ionicons name={icon} size={18} color={C.textSecondary} style={styles.switchIcon} />
      <View style={styles.switchLabel}>
        <Text style={[styles.switchLabelText, {color: C.text}]}>{label}</Text>
        {subtitle ? (
          <Text style={[styles.switchSub, {color: C.textMuted}]}>{subtitle}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{false: C.border, true: Theme.primary + '80'}}
        thumbColor={value ? Theme.primary : C.textMuted}
        ios_backgroundColor={C.border}
      />
    </View>
  );
}

/* ─── Data clear row ─── */

function DataClearRow({
  icon,
  label,
  count,
  color: C,
  onPress,
}: {
  icon: string;
  label: string;
  count: number;
  color: ReturnType<typeof useAppColors>;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.dataClearRow}
      onPress={onPress}
      activeOpacity={count === 0 ? 1 : 0.6}
      disabled={count === 0}>
      <Ionicons name={icon} size={18} color={count > 0 ? Theme.error : C.textMuted} />
      <Text
        style={[
          styles.dataClearLabel,
          {color: count > 0 ? C.text : C.textMuted},
        ]}>
        {label}
      </Text>
      <View style={[styles.countBadge, {backgroundColor: count > 0 ? Theme.error + '18' : C.card}]}>
        <Text style={[styles.countText, {color: count > 0 ? Theme.error : C.textMuted}]}>
          {count}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/* ═══════════════════════════════════════════════════
   Styles
   ═══════════════════════════════════════════════════ */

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

  /* Content */
  content: {
    flex: 1,
  },
  contentPadding: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },

  /* Divider */
  divider: {
    height: 1,
    marginVertical: 16,
  },

  /* Section header */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Profile editable row */
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingsLabel: {
    fontSize: 14,
    fontWeight: '500',
    width: 80,
  },
  settingsValue: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  editTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  editRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  /* Appearance / Unit toggle row */
  toggleRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  toggleBtnActive: {
    backgroundColor: Theme.primary,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Field label */
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    marginBottom: 8,
  },

  /* Chip row (travel modes) */
  chipRow: {
    maxHeight: 44,
  },
  chipRowContent: {
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Map style cards */
  mapStyleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  mapStyleCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 6,
  },
  mapStyleLabel: {
    fontSize: 11,
    fontWeight: '600',
  },

  /* Switch row */
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  switchIcon: {
    width: 24,
    textAlign: 'center',
  },
  switchLabel: {
    flex: 1,
  },
  switchLabelText: {
    fontSize: 14,
    fontWeight: '500',
  },
  switchSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },

  /* Data clear row */
  dataClearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 10,
  },
  dataClearLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    minWidth: 32,
    alignItems: 'center',
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
  },

  /* Reset button */
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },

  /* About card */
  aboutCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  aboutLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  aboutValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  aboutDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
  },

  /* Footer */
  footerText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
});
