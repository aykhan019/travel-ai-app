/**
 * DrawerMenu — Bolt-inspired slide-in drawer from the left.
 *
 * Structure:
 *  • Backdrop (semi-transparent, tap to close)
 *  • Panel (slides in from left — always dark-toned for contrast against the map)
 *    ├─ Close ×
 *    ├─ Profile header (avatar initials, name, handle, email)
 *    ├─ Appearance toggle (Light / Dark / System)
 *    ├─ Primary nav items
 *    ├─ Divider
 *    ├─ Secondary nav items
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
  onSettings?: () => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  if (!name.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ─── Appearance toggle item ─── */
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
  onSettings,
  onLogout,
}: Props) {
  const insets = useSafeAreaInsets();
  const translateX    = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const themeMode = useThemeStore((s) => s.mode);
  const isDark = useThemeStore((s) => s.isDark);
  const setMode   = useThemeStore((s) => s.setMode);
  const C = useAppColors();

  // Dynamic palette based on current theme
  const P = {
    panel:         C.bg,
    panelBorder:   C.border,
    text:          C.text,
    textSub:       C.textSecondary,
    icon:          C.textSecondary,
    chevron:       isDark ? '#3A3F55' : '#D1D5DB',
    divider:       C.divider,
    iconBg:        C.card,
    logout:        '#FF5A5A',
    toggleBg:      C.card,
    toggleActive:  Theme.primary,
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
        // Delay opening chat so drawer close animation and chat open animation overlap smoothly
        setTimeout(() => onChatWithMilo?.(), 160);
      },
      badge: 'AI',
    },
  ];

  const secondaryItems: MenuItem[] = [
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
      onPress: onClose,
    },
  ];

  const initials     = getInitials(userName);
  const displayName  = userName || 'Traveler';
  const displayHandle = userHandle ? `@${userHandle}` : '';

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

        {/* ── Profile header ── */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={[styles.profileName, {color: P.text}]} numberOfLines={1}>{displayName}</Text>
          {displayHandle ? (
            <Text style={[styles.profileHandle, {color: Theme.primary}]}>{displayHandle}</Text>
          ) : null}
          {userEmail ? (
            <Text style={[styles.profileEmail, {color: P.textSub}]} numberOfLines={1}>{userEmail}</Text>
          ) : null}

          <TouchableOpacity style={styles.editChip} activeOpacity={0.75} onPress={onClose}>
            <Ionicons name="pencil-outline" size={12} color={Theme.primary} />
            <Text style={styles.editChipText}>Edit profile</Text>
          </TouchableOpacity>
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
                  <Ionicons
                    name={opt.icon}
                    size={15}
                    color={active ? '#FFF' : P.textSub}
                  />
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
          <View style={[styles.menuIconWrap, styles.logoutIconWrap, {backgroundColor: P.iconBg}]}>
            <Ionicons name="log-out-outline" size={20} color={P.logout} />
          </View>
          <Text style={[styles.menuLabel, styles.logoutLabel, {color: P.logout}]}>Log out</Text>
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

  /* Profile */
  profileSection: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 18,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  profileHandle: {
    fontSize: 13,
    color: Theme.primary,
    marginTop: 2,
    fontWeight: '500',
  },
  profileEmail: {
    fontSize: 12,
    marginTop: 2,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Theme.primary + '55',
    backgroundColor: Theme.primary + '18',
  },
  editChipText: {
    fontSize: 12,
    color: Theme.primary,
    fontWeight: '600',
  },

  /* Appearance toggle */
  toggleSection: {
    paddingHorizontal: 22,
    paddingBottom: 16,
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
  toggleBtnTextActive: {
    color: '#FFF',
  },

  /* Divider */
  divider: {
    height: 1,
    marginVertical: 6,
    marginHorizontal: 16,
  },

  /* Nav items */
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

  /* Logout */
  logoutRow: {
    marginHorizontal: 10,
    marginBottom: 4,
  },
  logoutIconWrap: {
    backgroundColor: '#FF5A5A22',
  },
  logoutLabel: {},
});
