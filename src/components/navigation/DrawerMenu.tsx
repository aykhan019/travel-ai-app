/**
 * DrawerMenu — Bolt-inspired slide-in drawer from the left.
 *
 * Structure:
 *  • Backdrop (semi-transparent, tap to close)
 *  • Panel (slides in from left)
 *    ├─ Profile card (generated avatar, name, handle, email)
 *    ├─ Appearance toggle (Light / Dark / System)
 *    ├─ Primary nav items
 *    ├─ Divider
 *    ├─ Secondary nav items (Edit Profile, Settings, Help & Support)
 *    └─ Log out at bottom
 */
import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useThemeStore, {type ThemeMode} from '../../store/useThemeStore';
import useAppColors from '../../hooks/useAppColors';

const DRAWER_WIDTH = Dimensions.get('window').width * 0.78;
const ANIM_DURATION = 260;

function getInitials(name: string): string {
  if (!name.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ─── Types ─── */

interface MenuItem {
  key: string;
  label: string;
  icon: string;
  onPress: () => void;
  badge?: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  userName: string;
  userHandle: string;
  userEmail: string;
  onPreviousTrips?: () => void;
  onSavedTrips?: () => void;
  onSavedPlaces?: () => void;
  onExploreRoutes?: () => void;
  onChatWithMilo?: () => void;
  onEditProfile?: () => void;
  onSettings?: () => void;
  onHelpSupport?: () => void;
  onLogout: () => void;
}

/* ─── Appearance toggle options ─── */

interface ToggleOption {
  mode: ThemeMode;
  icon: string;
  label: string;
}
const TOGGLE_OPTIONS: ToggleOption[] = [
  {mode: 'light',  icon: 'sunny',         label: 'Light'},
  {mode: 'dark',   icon: 'moon',          label: 'Dark'},
  {mode: 'system', icon: 'phone-portrait', label: 'System'},
];

/* ─── Component ─── */

export default function DrawerMenu({
  visible,
  onClose,
  userName,
  userHandle,
  userEmail,
  onPreviousTrips,
  onSavedTrips,
  onSavedPlaces,
  onExploreRoutes,
  onChatWithMilo,
  onEditProfile,
  onSettings,
  onHelpSupport,
  onLogout,
}: Props) {
  const insets = useSafeAreaInsets();
  const translateX      = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const themeMode = useThemeStore((s) => s.mode);
  const isDark    = useThemeStore((s) => s.isDark);
  const setMode   = useThemeStore((s) => s.setMode);
  const C = useAppColors();

  const P = {
    panel:        C.bg,
    panelBorder:  C.border,
    text:         C.text,
    textSub:      C.textSecondary,
    icon:         C.textSecondary,
    chevron:      isDark ? '#3A3F55' : '#D1D5DB',
    divider:      C.divider,
    iconBg:       C.card,
    logout:       '#FF5A5A',
  };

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
          duration: ANIM_DURATION,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -DRAWER_WIDTH,
          duration: ANIM_DURATION - 20,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: ANIM_DURATION - 20,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateX, backdropOpacity]);

  /* ─── Menu item lists ─── */

  const primaryItems: MenuItem[] = [
    {
      key: 'previous',
      label: 'Previous Trips',
      icon: 'time-outline',
      onPress: () => { onClose(); onPreviousTrips?.(); },
    },
    {
      key: 'savedtrips',
      label: 'Saved Trips',
      icon: 'bookmark-outline',
      onPress: () => { onClose(); onSavedTrips?.(); },
    },
    {
      key: 'saved',
      label: 'Saved Places',
      icon: 'heart-outline',
      onPress: () => { onClose(); onSavedPlaces?.(); },
    },
    {
      key: 'explore',
      label: 'Explore Routes',
      icon: 'compass-outline',
      onPress: () => { onClose(); onExploreRoutes?.(); },
    },
    {
      key: 'milo',
      label: 'Chat with Milo',
      icon: 'sparkles-outline',
      onPress: () => {
        onClose();
        setTimeout(() => onChatWithMilo?.(), 160);
      },
      badge: 'AI',
    },
  ];

  const secondaryItems: MenuItem[] = [
    {
      key: 'editprofile',
      label: 'Edit Profile',
      icon: 'person-outline',
      onPress: () => { onClose(); onEditProfile?.(); },
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: 'settings-outline',
      onPress: () => { onClose(); onSettings?.(); },
    },
    {
      key: 'help',
      label: 'Help & Support',
      icon: 'help-circle-outline',
      onPress: () => { onClose(); onHelpSupport?.(); },
    },
  ];

  /* ─── Profile data ─── */
  const initials      = getInitials(userName);
  const displayName   = userName || 'Traveler';
  const cleanHandle   = userHandle.replace(/^@+/, '');
  const displayHandle = cleanHandle ? `@${cleanHandle}` : '';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Drawer panel */}
      <Animated.View
        style={[
          styles.panel,
          {
            backgroundColor: P.panel,
            borderRightColor: P.panelBorder,
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 24,
            transform: [{translateX}],
          },
        ]}>

        {/* ── Profile card ── */}
        <View style={[styles.profileCard, {backgroundColor: C.card, borderColor: C.border}]}>
          {/* Profile picture */}
          <View style={styles.avatarWrap}>
            {/* Outer ring */}
            <View style={styles.avatarRing}>
              {/* Photo background */}
              <View style={styles.avatar}>
                {/* Person silhouette watermark */}
                <Ionicons
                  name="person"
                  size={30}
                  color={'rgba(255,255,255,0.25)'}
                  style={styles.avatarSilhouette}
                />
                {/* Initials */}
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            </View>
            {/* Camera badge — indicates photo can be added */}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={10} color="#FFF" />
            </View>
          </View>

          {/* Info */}
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, {color: P.text}]} numberOfLines={1}>
              {displayName}
            </Text>
            {displayHandle ? (
              <Text style={[styles.profileHandle, {color: Theme.primary}]} numberOfLines={1}>
                {displayHandle}
              </Text>
            ) : null}
            {userEmail ? (
              <Text style={[styles.profileEmail, {color: P.textSub}]} numberOfLines={1}>
                {userEmail}
              </Text>
            ) : null}
          </View>
        </View>

        {/* ── Appearance toggle ── */}
        <View style={styles.toggleSection}>
          <Text style={[styles.toggleLabel, {color: P.textSub}]}>Appearance</Text>
          <View style={[styles.toggleRow, {backgroundColor: P.iconBg}]}>
            {TOGGLE_OPTIONS.map((opt) => {
              const active = themeMode === opt.mode;
              return (
                <TouchableOpacity
                  key={opt.mode}
                  style={[styles.toggleBtn, active && styles.toggleBtnActive]}
                  onPress={() => setMode(opt.mode)}
                  activeOpacity={0.75}>
                  <Ionicons name={opt.icon} size={15} color={active ? '#FFF' : P.textSub} />
                  <Text style={[styles.toggleBtnText, {color: active ? '#FFF' : P.textSub}]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.divider, {backgroundColor: P.divider}]} />

        {/* ── Primary nav ── */}
        <View style={styles.section}>
          {primaryItems.map(item => (
            <TouchableOpacity
              key={item.key}
              style={styles.menuItem}
              onPress={item.onPress}
              activeOpacity={0.7}>
              <View style={[styles.menuIconWrap, {backgroundColor: P.iconBg}]}>
                <Ionicons name={item.icon} size={20} color={P.icon} />
              </View>
              <Text style={[styles.menuLabel, {color: P.text}]}>{item.label}</Text>
              {item.badge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.badge}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={15} color={P.chevron} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.divider, {backgroundColor: P.divider}]} />

        {/* ── Secondary nav ── */}
        <View style={styles.section}>
          {secondaryItems.map(item => (
            <TouchableOpacity
              key={item.key}
              style={styles.menuItem}
              onPress={item.onPress}
              activeOpacity={0.7}>
              <View style={[styles.menuIconWrap, {backgroundColor: P.iconBg}]}>
                <Ionicons name={item.icon} size={20} color={P.icon} />
              </View>
              <Text style={[styles.menuLabel, {color: P.text}]}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={15} color={P.chevron} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={{flex: 1}} />

        <View style={[styles.divider, {backgroundColor: P.divider}]} />

        {/* ── Log out ── */}
        <TouchableOpacity
          style={[styles.menuItem, styles.logoutRow]}
          onPress={() => { onClose(); setTimeout(onLogout, 300); }}
          activeOpacity={0.7}>
          <View style={[styles.menuIconWrap, styles.logoutIconWrap]}>
            <Ionicons name="log-out-outline" size={20} color={P.logout} />
          </View>
          <Text style={[styles.menuLabel, {color: P.logout}]}>Log out</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    borderRightWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 8, height: 0},
        shadowOpacity: 0.4,
        shadowRadius: 24,
      },
      android: {elevation: 24},
    }),
  },

  /* ── Profile card ── */
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 14,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  avatarWrap: {
    position: 'relative',
    flexShrink: 0,
  },
  avatarRing: {
    borderRadius: 32,
    borderWidth: 2.5,
    borderColor: Theme.primaryLight,
    padding: 2,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarSilhouette: {
    position: 'absolute',
    bottom: -4,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.5,
    zIndex: 1,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Theme.primaryDark,
    borderWidth: 2,
    borderColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 1,
    minWidth: 0,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  profileHandle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  profileEmail: {
    fontSize: 11,
    marginTop: 1,
  },

  /* ── Appearance toggle ── */
  toggleSection: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  toggleLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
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

  /* ── Divider ── */
  divider: {
    height: 1,
    marginVertical: 6,
    marginHorizontal: 16,
  },

  /* ── Nav items ── */
  section: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 12,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  badge: {
    backgroundColor: Theme.primary,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginRight: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 0.4,
  },

  /* ── Logout ── */
  logoutRow: {
    marginHorizontal: 10,
    marginBottom: 4,
  },
  logoutIconWrap: {
    backgroundColor: '#FF5A5A22',
  },
});
