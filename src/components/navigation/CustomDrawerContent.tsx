import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View, useColorScheme} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {DrawerContentComponentProps} from '@react-navigation/drawer';
import useAuthStore from '../../store/useAuthStore';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
}

const MENU_ITEMS: MenuItem[] = [
  {label: 'Map', icon: 'map', route: 'MainMap'},
  {label: 'Account & Personal Info', icon: 'person', route: 'Account'},
  {label: 'Popular Routes', icon: 'flame', route: 'PopularRoutes'},
  {label: 'My Drafts', icon: 'document-text', route: 'Drafts'},
];

export default function CustomDrawerContent(props: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const {profile} = useAuthStore();
  const currentRoute =
    props.state.routes[props.state.index]?.name ?? 'MainMap';

  return (
    <View
      style={[
        styles.container,
        isDark && styles.containerDark,
        {paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16},
      ]}>
      {/* User header */}
      <View style={[styles.profileSection, isDark && styles.profileSectionDark]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {profile.name
              ? profile.name[0].toUpperCase()
              : profile.email
                ? profile.email[0].toUpperCase()
                : '?'}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text
            style={[styles.profileName, isDark && styles.textLight]}
            numberOfLines={1}>
            {profile.name || 'Traveler'}
          </Text>
          <Text style={styles.profileEmail} numberOfLines={1}>
            {profile.email || 'Set up your profile'}
          </Text>
          {profile.homeCity ? (
            <View style={styles.profileCityRow}>
              <Ionicons name="location" size={12} color="#9CA3AF" style={styles.profileCityIcon} />
              <Text style={styles.profileCity} numberOfLines={1}>{profile.homeCity}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Menu items */}
      <View style={styles.menuSection}>
        {MENU_ITEMS.map(item => {
          const isActive = currentRoute === item.route;
          return (
            <TouchableOpacity
              key={item.route}
              style={[
                styles.menuItem,
                isActive && styles.menuItemActive,
                isActive && isDark && styles.menuItemActiveDark,
              ]}
              onPress={() => props.navigation.navigate(item.route)}
              activeOpacity={0.7}>
              <Ionicons
                name={item.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={isActive ? '#3B82F6' : isDark ? '#9CA3AF' : '#6B7280'}
                style={styles.menuIcon}
              />
              <Text
                style={[
                  styles.menuLabel,
                  isDark && styles.textLight,
                  isActive && styles.menuLabelActive,
                ]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={[styles.divider, isDark && styles.dividerDark]} />
        <Text style={styles.footerText}>TravelAI · Paris Beta</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  containerDark: {backgroundColor: '#111827'},

  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 8,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  profileSectionDark: {borderBottomColor: '#1F2937'},
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: {fontSize: 22, fontWeight: '700', color: '#FFFFFF'},
  profileInfo: {flex: 1},
  profileName: {fontSize: 17, fontWeight: '700', color: '#1F2937'},
  profileEmail: {fontSize: 13, color: '#6B7280', marginTop: 2},
  profileCityRow: {flexDirection: 'row', alignItems: 'center', marginTop: 3},
  profileCityIcon: {marginRight: 4},
  profileCity: {fontSize: 12, color: '#9CA3AF', flex: 1},
  textLight: {color: '#F9FAFB'},

  menuSection: {flex: 1, paddingTop: 8},
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 4,
  },
  menuItemActive: {backgroundColor: '#EFF6FF'},
  menuItemActiveDark: {backgroundColor: '#1E3A5F'},
  menuIcon: {marginRight: 14},
  menuLabel: {fontSize: 15, fontWeight: '600', color: '#374151'},
  menuLabelActive: {color: '#3B82F6'},

  footer: {alignItems: 'center', paddingVertical: 12},
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#F3F4F6',
    marginBottom: 14,
  },
  dividerDark: {backgroundColor: '#1F2937'},
  footerText: {fontSize: 12, color: '#9CA3AF', fontWeight: '500'},
});
