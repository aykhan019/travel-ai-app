import React, {useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  useNavigation,
  CommonActions,
} from '@react-navigation/native';
import type {DrawerScreenProps} from '@react-navigation/drawer';
import type {DrawerParamList} from '../types/navigation';
import Ionicons from 'react-native-vector-icons/Ionicons';
import useAuthStore from '../store/useAuthStore';

type Props = DrawerScreenProps<DrawerParamList, 'Account'>;

const PREFERENCE_OPTIONS = [
  'Landmarks',
  'Museums',
  'Food & Drink',
  'Shopping',
  'Nature & Parks',
  'Nightlife',
  'Art & Culture',
  'History',
];

export default function AccountScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const rootNav = useNavigation();
  const {profile, updateProfile, logout, isLoading} = useAuthStore();

  const [name, setName] = useState(profile.name);
  const [homeCity, setHomeCity] = useState(profile.homeCity);
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>(
    profile.preferences,
  );

  function togglePreference(pref: string) {
    setSelectedPrefs(prev =>
      prev.includes(pref) ? prev.filter(p => p !== pref) : [...prev, pref],
    );
  }

  async function handleSave() {
    try {
      await updateProfile({
        name: name.trim(),
        homeCity: homeCity.trim(),
        preferences: selectedPrefs,
      });
      navigation.navigate('MainMap');
    } catch (err) {
      Alert.alert(
        'Update failed',
        err instanceof Error ? err.message : 'Could not update profile',
      );
    }
  }

  function handleLogout() {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          (async () => {
            await logout();
            rootNav.dispatch(
              CommonActions.reset({index: 0, routes: [{name: 'Login'}]}),
            );
          })();
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, isDark && styles.rootDark]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20},
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.openDrawer()}>
            <Ionicons name="menu" size={24} color={isDark ? '#F9FAFB' : '#1F2937'} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, isDark && styles.textLight]}>
            My Profile
          </Text>
          <View style={{width: 40}} />
        </View>

        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {name
                ? name[0].toUpperCase()
                : profile.email[0]?.toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={styles.emailLabel}>{profile.email}</Text>
        </View>

        <View style={styles.formSection}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, isDark && styles.labelDark]}>
              Full Name
            </Text>
            <TextInput
              style={[styles.input, isDark && styles.inputDark]}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="words"
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, isDark && styles.labelDark]}>
              Home City
            </Text>
            <TextInput
              style={[styles.input, isDark && styles.inputDark]}
              value={homeCity}
              onChangeText={setHomeCity}
              placeholder="e.g., New York"
              placeholderTextColor="#9CA3AF"
              editable={!isLoading}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, isDark && styles.labelDark]}>
              Travel Preferences
            </Text>
            <View style={styles.prefsGrid}>
              {PREFERENCE_OPTIONS.map(pref => {
                const isSelected = selectedPrefs.includes(pref);
                return (
                  <TouchableOpacity
                    key={pref}
                    style={[
                      styles.prefChip,
                      isSelected && styles.prefChipSelected,
                    ]}
                    onPress={() => togglePreference(pref)}
                    disabled={isLoading}
                    activeOpacity={0.7}>
                    <Text
                      style={[
                        styles.prefChipText,
                        isSelected && styles.prefChipTextSelected,
                      ]}>
                      {pref}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={isLoading}
          activeOpacity={0.8}>
          <Text style={styles.saveText}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={isLoading}
          activeOpacity={0.8}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#FFFFFF'},
  rootDark: {backgroundColor: '#111827'},
  container: {flexGrow: 1, paddingHorizontal: 24},

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerBtnText: {fontSize: 22, color: '#1F2937'},
  headerTitle: {fontSize: 18, fontWeight: '700', color: '#1F2937'},
  textLight: {color: '#F9FAFB'},

  avatarSection: {alignItems: 'center', marginBottom: 32},
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatarText: {fontSize: 28, fontWeight: '700', color: '#FFFFFF'},
  emailLabel: {fontSize: 14, color: '#6B7280'},

  formSection: {marginBottom: 24},
  inputGroup: {marginBottom: 20},
  label: {fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8},
  labelDark: {color: '#D1D5DB'},
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
  },
  inputDark: {backgroundColor: '#1F2937', borderColor: '#374151', color: '#F9FAFB'},
  prefsGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  prefChip: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
  },
  prefChipSelected: {backgroundColor: '#EFF6FF', borderColor: '#3B82F6'},
  prefChipText: {fontSize: 13, fontWeight: '500', color: '#6B7280'},
  prefChipTextSelected: {color: '#3B82F6'},

  saveButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveText: {color: '#FFFFFF', fontSize: 16, fontWeight: '700'},
  logoutButton: {
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  logoutText: {color: '#DC2626', fontSize: 16, fontWeight: '600'},
});
