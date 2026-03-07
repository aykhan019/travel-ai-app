import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';

type DescriptionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Description'>;
};

export default function DescriptionScreen({navigation}: DescriptionScreenProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';

  return (
    <View style={[styles.root, isDark && styles.rootDark]}>
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 48,
            paddingBottom: insets.bottom + 32,
          },
        ]}>
        <View style={styles.hero}>
          <Text style={styles.icon}>🗺️</Text>
          <Text style={[styles.title, isDark && styles.textLight]}>
            TravelAI
          </Text>
          <Text style={[styles.subtitle, isDark && styles.textMuted]}>
            AI-powered travel, made effortless.
          </Text>
        </View>

        <View style={styles.features}>
          <View style={[styles.featureRow, isDark && styles.featureRowDark]}>
            <Text style={styles.featureIcon}>🧭</Text>
            <Text style={[styles.featureText, isDark && styles.textLight]}>
              Smart route planning — AI orders your stops for minimal travel time
            </Text>
          </View>
          <View style={[styles.featureRow, isDark && styles.featureRowDark]}>
            <Text style={styles.featureIcon}>💬</Text>
            <Text style={[styles.featureText, isDark && styles.textLight]}>
              Chat with AI — Get recommendations for routes, food, and hidden gems
            </Text>
          </View>
          <View style={[styles.featureRow, isDark && styles.featureRowDark]}>
            <Text style={styles.featureIcon}>📍</Text>
            <Text style={[styles.featureText, isDark && styles.textLight]}>
              Search POIs — Find landmarks, restaurants, and galleries in Paris
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.cta}
          onPress={() => navigation.replace('Login')}
          activeOpacity={0.85}>
          <Text style={styles.ctaText}>Get Started</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#FFFFFF'},
  rootDark: {backgroundColor: '#111827'},
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'space-between',
  },

  hero: {alignItems: 'center'},
  icon: {fontSize: 72, marginBottom: 16},
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#1F2937',
    letterSpacing: -0.5,
  },
  textLight: {color: '#F9FAFB'},
  subtitle: {
    fontSize: 17,
    color: '#6B7280',
    marginTop: 10,
    textAlign: 'center',
  },
  textMuted: {color: '#9CA3AF'},

  features: {gap: 16},
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 18,
  },
  featureRowDark: {backgroundColor: '#1F2937'},
  featureIcon: {fontSize: 28, marginRight: 14},
  featureText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: '#374151',
  },

  cta: {
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});
