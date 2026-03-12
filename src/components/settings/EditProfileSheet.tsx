/**
 * EditProfileSheet — slide-in panel for editing user profile.
 *
 * Editable fields:
 *  • Full name
 *  • Username / handle
 *  • Home city
 *  • Travel interests (tap-to-toggle tags)
 *
 * Read-only:
 *  • Email (tied to auth — shown with lock icon)
 *
 * Behaviour:
 *  • Initialises from current profile in auth store
 *  • Tracks unsaved changes — prompts before discarding
 *  • Saves to Supabase + updates local store atomically
 *  • Back button re-opens drawer (same pattern as all other sheets)
 */
import React, {useEffect, useRef, useState, useCallback, useMemo} from 'react';
import {
  Animated,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ActivityIndicator,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useAuthStore from '../../store/useAuthStore';
import {supabase} from '../../lib/supabase';

const SCREEN_WIDTH = Dimensions.get('window').width;

/* ─── Travel interest tags ─── */
interface Interest {
  key: string;
  label: string;
  icon: string;
}

const INTERESTS: Interest[] = [
  {key: 'food',         label: 'Food & Dining',    icon: 'restaurant-outline'},
  {key: 'culture',      label: 'Culture & Arts',   icon: 'color-palette-outline'},
  {key: 'nature',       label: 'Nature',           icon: 'leaf-outline'},
  {key: 'architecture', label: 'Architecture',     icon: 'business-outline'},
  {key: 'adventure',    label: 'Adventure',        icon: 'bicycle-outline'},
  {key: 'history',      label: 'History',          icon: 'time-outline'},
  {key: 'shopping',     label: 'Shopping',         icon: 'bag-outline'},
  {key: 'nightlife',    label: 'Nightlife',        icon: 'moon-outline'},
  {key: 'photography',  label: 'Photography',      icon: 'camera-outline'},
  {key: 'local',        label: 'Local Life',       icon: 'people-outline'},
];

/* ─── Helpers ─── */
function getInitials(name: string): string {
  if (!name.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ─── Props ─── */
interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function EditProfileSheet({visible, onClose}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  /* ─── Auth store ─── */
  const profile       = useAuthStore((s) => s.profile);
  const user          = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  /* ─── Form state ─── */
  const [name,     setName]     = useState('');
  const [handle,   setHandle]   = useState('');
  const [homeCity, setHomeCity] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [saving,   setSaving]   = useState(false);

  /* Seed form whenever the sheet opens (or profile changes) */
  useEffect(() => {
    if (visible) {
      setName(profile.name ?? '');
      setHandle((profile.handle ?? '').replace(/^@+/, ''));
      setHomeCity(profile.homeCity ?? '');
      setInterests(profile.preferences ?? []);
    }
  }, [visible, profile]);

  /* ─── Unsaved-changes detection ─── */
  const hasChanges = useMemo(() => {
    const origHandle = (profile.handle ?? '').replace(/^@+/, '');
    return (
      name      !== (profile.name     ?? '') ||
      handle    !== origHandle                 ||
      homeCity  !== (profile.homeCity  ?? '') ||
      JSON.stringify([...interests].sort()) !==
        JSON.stringify([...(profile.preferences ?? [])].sort())
    );
  }, [name, handle, homeCity, interests, profile]);

  /* ─── Animation ─── */
  const translateX      = useRef(new Animated.Value(-SCREEN_WIDTH)).current;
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
          toValue: -SCREEN_WIDTH,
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

  /* ─── Back / discard handler ─── */
  const handleBack = useCallback(() => {
    if (!hasChanges) { onClose(); return; }
    Alert.alert(
      'Discard changes?',
      'You have unsaved changes. Are you sure you want to go back?',
      [
        {text: 'Keep editing', style: 'cancel'},
        {text: 'Discard', style: 'destructive', onPress: onClose},
      ],
    );
  }, [hasChanges, onClose]);

  /* ─── Interest toggle ─── */
  const toggleInterest = useCallback((key: string) => {
    setInterests(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key],
    );
  }, []);

  /* ─── Validation ─── */
  const validate = useCallback((): string | null => {
    if (!name.trim())   return 'Full name cannot be empty.';
    if (name.trim().length < 2) return 'Name must be at least 2 characters.';
    if (handle.trim() && !/^[a-zA-Z0-9_]{1,30}$/.test(handle.trim()))
      return 'Username can only contain letters, numbers and underscores (max 30).';
    return null;
  }, [name, handle]);

  /* ─── Save ─── */
  const handleSave = useCallback(async () => {
    const err = validate();
    if (err) { Alert.alert('Invalid input', err); return; }

    setSaving(true);
    try {
      const cleanHandle = handle.trim().replace(/^@+/, '');
      const updates = {
        name:        name.trim(),
        handle:      cleanHandle,
        homeCity:    homeCity.trim(),
        preferences: interests,
      };

      /* Persist to Supabase if we have a logged-in user */
      if (user?.id) {
        const {error} = await supabase
          .from('profiles')
          .update({
            full_name: updates.name,
            handle:    updates.handle,
            home_city: updates.homeCity,
          })
          .eq('id', user.id);

        if (error) throw new Error(error.message);
      }

      /* Update local state */
      updateProfile(updates);
      onClose();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Something went wrong.';
      Alert.alert('Save failed', msg);
    } finally {
      setSaving(false);
    }
  }, [validate, name, handle, homeCity, interests, user, updateProfile, onClose]);

  /* ─── Derived display values ─── */
  const initials      = getInitials(name || profile.name);
  const displayEmail  = profile.email || '—';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={handleBack}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          {backgroundColor: C.bg, paddingTop: insets.top, transform: [{translateX}]},
        ]}>

        {/* ── Header ── */}
        <View style={[styles.header, {borderBottomColor: C.border}]}>
          <TouchableOpacity style={styles.headerBtn} onPress={handleBack} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, {color: C.text}]}>Edit Profile</Text>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving || !hasChanges}
            activeOpacity={0.8}>
            {saving
              ? <ActivityIndicator size="small" color="#FFF" />
              : <Text style={[styles.saveBtnText, !hasChanges && styles.saveBtnTextDim]}>Save</Text>
            }
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{flex: 1}}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, {paddingBottom: insets.bottom + 40}]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>

            {/* ── Avatar section ── */}
            <View style={styles.avatarSection}>
              <View style={styles.avatarWrap}>
                <View style={styles.avatarRing}>
                  <View style={styles.avatar}>
                    <Ionicons
                      name="person"
                      size={44}
                      color="rgba(255,255,255,0.22)"
                      style={styles.avatarSilhouette}
                    />
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.cameraBtn}
                  activeOpacity={0.8}
                  onPress={() =>
                    Alert.alert('Coming soon', 'Photo upload will be available in the next update.')
                  }>
                  <Ionicons name="camera" size={14} color="#FFF" />
                </TouchableOpacity>
              </View>
              <Text style={[styles.changePhotoText, {color: Theme.primary}]}>Change photo</Text>
            </View>

            {/* ── Personal info ── */}
            <View style={styles.sectionLabel}>
              <Ionicons name="person-outline" size={13} color={C.textSecondary} />
              <Text style={[styles.sectionLabelText, {color: C.textSecondary}]}>PERSONAL INFO</Text>
            </View>

            <View style={[styles.fieldGroup, {backgroundColor: C.card, borderColor: C.border}]}>

              {/* Full name */}
              <View style={styles.fieldRow}>
                <Text style={[styles.fieldLabel, {color: C.textSecondary}]}>Full name</Text>
                <TextInput
                  style={[styles.fieldInput, {color: C.text}]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Your full name"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                  returnKeyType="next"
                  maxLength={60}
                />
              </View>

              <View style={[styles.fieldDivider, {backgroundColor: C.divider}]} />

              {/* Username */}
              <View style={styles.fieldRow}>
                <Text style={[styles.fieldLabel, {color: C.textSecondary}]}>Username</Text>
                <View style={styles.fieldInputRow}>
                  <Text style={[styles.atSign, {color: C.textMuted}]}>@</Text>
                  <TextInput
                    style={[styles.fieldInput, styles.fieldInputFlex, {color: C.text}]}
                    value={handle}
                    onChangeText={t => setHandle(t.replace(/\s/g, '').toLowerCase())}
                    placeholder="username"
                    placeholderTextColor={C.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="next"
                    maxLength={30}
                  />
                </View>
              </View>

              <View style={[styles.fieldDivider, {backgroundColor: C.divider}]} />

              {/* Home city */}
              <View style={styles.fieldRow}>
                <Text style={[styles.fieldLabel, {color: C.textSecondary}]}>Home city</Text>
                <TextInput
                  style={[styles.fieldInput, {color: C.text}]}
                  value={homeCity}
                  onChangeText={setHomeCity}
                  placeholder="e.g. Istanbul"
                  placeholderTextColor={C.textMuted}
                  autoCapitalize="words"
                  returnKeyType="done"
                  maxLength={60}
                />
              </View>

              <View style={[styles.fieldDivider, {backgroundColor: C.divider}]} />

              {/* Email — read only */}
              <View style={styles.fieldRow}>
                <Text style={[styles.fieldLabel, {color: C.textSecondary}]}>Email</Text>
                <View style={styles.fieldInputRow}>
                  <Text style={[styles.fieldInput, styles.readonlyText, {color: C.textMuted}]} numberOfLines={1}>
                    {displayEmail}
                  </Text>
                  <Ionicons name="lock-closed" size={13} color={C.textMuted} style={{marginLeft: 6}} />
                </View>
              </View>

            </View>
            <Text style={[styles.fieldHint, {color: C.textMuted}]}>
              Email is linked to your account and cannot be changed here.
            </Text>

            {/* ── Travel interests ── */}
            <View style={styles.sectionLabel}>
              <Ionicons name="compass-outline" size={13} color={C.textSecondary} />
              <Text style={[styles.sectionLabelText, {color: C.textSecondary}]}>TRAVEL INTERESTS</Text>
            </View>
            <Text style={[styles.interestHint, {color: C.textMuted}]}>
              Pick what you enjoy — Milo will tailor suggestions for you.
            </Text>

            <View style={styles.interestGrid}>
              {INTERESTS.map(item => {
                const active = interests.includes(item.key);
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.interestChip,
                      {
                        backgroundColor: active ? Theme.primary : C.card,
                        borderColor:     active ? Theme.primary : C.border,
                      },
                    ]}
                    onPress={() => toggleInterest(item.key)}
                    activeOpacity={0.75}>
                    <Ionicons
                      name={item.icon}
                      size={15}
                      color={active ? '#FFF' : C.textSecondary}
                    />
                    <Text style={[styles.interestLabel, {color: active ? '#FFF' : C.text}]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    ...Platform.select({
      ios:     {shadowColor: '#000', shadowOffset: {width: 4, height: 0}, shadowOpacity: 0.18, shadowRadius: 16},
      android: {elevation: 20},
    }),
  },

  /* ── Header ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  saveBtn: {
    height: 34,
    minWidth: 62,
    borderRadius: 17,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  saveBtnDisabled: {
    backgroundColor: Theme.primaryLight,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 0.2,
  },
  saveBtnTextDim: {
    opacity: 0.7,
  },

  /* ── Scroll ── */
  scroll: {flex: 1},
  scrollContent: {paddingTop: 8},

  /* ── Avatar section ── */
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarRing: {
    borderRadius: 46,
    borderWidth: 3,
    borderColor: Theme.primaryLight,
    padding: 3,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarSilhouette: {
    position: 'absolute',
    bottom: -6,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0.5,
    zIndex: 1,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.primaryDark,
    borderWidth: 2.5,
    borderColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changePhotoText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
    letterSpacing: 0.1,
  },

  /* ── Section label ── */
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionLabelText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  /* ── Field group card ── */
  fieldGroup: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    width: 90,
    flexShrink: 0,
  },
  fieldInputRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fieldInput: {
    flex: 1,
    fontSize: 14,
    textAlign: 'right',
    padding: 0,
  },
  fieldInputFlex: {
    textAlign: 'right',
  },
  atSign: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 2,
  },
  readonlyText: {
    flex: 1,
    textAlign: 'right',
    fontSize: 14,
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  fieldHint: {
    fontSize: 11,
    marginHorizontal: 20,
    marginTop: 6,
    lineHeight: 16,
  },

  /* ── Interests ── */
  interestHint: {
    fontSize: 12,
    marginHorizontal: 20,
    marginBottom: 12,
    lineHeight: 17,
  },
  interestGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    gap: 8,
  },
  interestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 24,
    borderWidth: 1,
  },
  interestLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
});
