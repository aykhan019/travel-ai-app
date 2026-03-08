import React, {useCallback, useRef, useState} from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
  type ViewToken,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {RootStackParamList} from '../types/navigation';
import {ONBOARDING_KEY} from './GateScreen';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Description'>;
};

const {width: SCREEN_W} = Dimensions.get('window');

interface OnboardingPage {
  id: string;
  icon: string;
  badge?: string;
  title: string;
  subtitle: string;
  features: {icon: string; text: string}[];
}

const PAGES: OnboardingPage[] = [
  {
    id: 'value',
    icon: 'bulb',
    title: 'Your Personal AI\nTravel Consultant',
    subtitle:
      'Plan smarter, explore deeper. Let artificial intelligence craft the perfect itinerary for your trip.',
    features: [
      {icon: 'map', text: 'AI-optimized routes for every destination'},
      {icon: 'chatbubble-ellipses', text: 'Chat with AI for instant recommendations'},
      {icon: 'star', text: 'Discover hidden gems only locals know'},
    ],
  },
  {
    id: 'how',
    icon: 'location',
    title: 'How It Works',
    subtitle:
      'Three simple steps from searching to exploring — we handle the hard part.',
    features: [
      {icon: 'search', text: 'Search & pick your favorite spots on the map'},
      {icon: 'construct', text: 'AI orders them into the perfect walking route'},
      {icon: 'walk', text: 'Follow along with real-time guidance'},
    ],
  },
  {
    id: 'freemium',
    icon: 'gift',
    badge: 'FREE FOREVER',
    title: 'Free to Use.\nUpgrade When Ready.',
    subtitle:
      'Everything you need to travel smarter is free. Want even more? Go Pro.',
    features: [
      {icon: 'checkmark-circle', text: 'Unlimited searches, routes & AI chat — free'},
      {icon: 'diamond', text: 'Pro: Unlimited saved drafts & offline maps'},
      {icon: 'rocket', text: 'Pro: Advanced AI consulting & priority support'},
    ],
  },
];

export default function DescriptionScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const flatListRef = useRef<FlatList<OnboardingPage>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const onViewableChanged = useRef(
    ({viewableItems}: {viewableItems: ViewToken[]}) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const viewConfig = useRef({viewAreaCoveragePercentThreshold: 50}).current;

  const completeOnboarding = useCallback(async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    navigation.replace('Login');
  }, [navigation]);

  const handleNext = useCallback(() => {
    if (activeIndex < PAGES.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: activeIndex + 1,
        animated: true,
      });
    } else {
      completeOnboarding();
    }
  }, [activeIndex, completeOnboarding]);

  const renderPage = useCallback(
    ({item}: {item: OnboardingPage}) => (
      <View style={[styles.page, {width: SCREEN_W}]}>
        <View style={styles.pageContent}>
          {/* Icon area */}
          <View style={[styles.iconContainer, isDark && styles.iconContainerDark]}>
            <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={56} color={isDark ? '#93C5FD' : '#3B82F6'} />
          </View>

          {item.badge && (
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            </View>
          )}

          <Text style={[styles.pageTitle, isDark && styles.textLight]}>
            {item.title}
          </Text>
          <Text style={[styles.pageSubtitle, isDark && styles.textMuted]}>
            {item.subtitle}
          </Text>

          {/* Feature list */}
          <View style={styles.featureList}>
            {item.features.map((f, i) => (
              <View
                key={i}
                style={[styles.featureRow, isDark && styles.featureRowDark]}>
                <Ionicons name={f.icon as keyof typeof Ionicons.glyphMap} size={22} color={isDark ? '#93C5FD' : '#3B82F6'} style={styles.featureIcon} />
                <Text style={[styles.featureText, isDark && styles.textLight]}>
                  {f.text}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    ),
    [isDark],
  );

  const isLastPage = activeIndex === PAGES.length - 1;

  return (
    <View style={[styles.root, isDark && styles.rootDark]}>
      {/* Skip button */}
      <TouchableOpacity
        style={[styles.skipBtn, {top: insets.top + 12}]}
        onPress={completeOnboarding}
        hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
        activeOpacity={0.7}>
        <Text style={[styles.skipText, isDark && styles.skipTextDark]}>
          Skip
        </Text>
      </TouchableOpacity>

      {/* Carousel */}
      <FlatList
        ref={flatListRef}
        data={PAGES}
        keyExtractor={item => item.id}
        renderItem={renderPage}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onViewableItemsChanged={onViewableChanged}
        viewabilityConfig={viewConfig}
        getItemLayout={(_, index) => ({
          length: SCREEN_W,
          offset: SCREEN_W * index,
          index,
        })}
      />

      {/* Bottom section: dots + CTA */}
      <View style={[styles.bottomSection, {paddingBottom: insets.bottom + 28}]}>
        {/* Pagination dots */}
        <View style={styles.dotsRow}>
          {PAGES.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                i === activeIndex
                  ? styles.dotActive
                  : [styles.dotInactive, isDark && styles.dotInactiveDark],
              ]}
            />
          ))}
        </View>

        {/* CTA button */}
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={handleNext}
          activeOpacity={0.85}>
          <Text style={styles.ctaText}>
            {isLastPage ? 'Get Started' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#FFFFFF'},
  rootDark: {backgroundColor: '#111827'},

  skipBtn: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  skipTextDark: {color: '#9CA3AF'},

  page: {flex: 1, justifyContent: 'center'},
  pageContent: {paddingHorizontal: 32, alignItems: 'center'},

  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  iconContainerDark: {backgroundColor: '#1E3A5F'},

  badgeRow: {marginBottom: 16},
  badge: {
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },

  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1F2937',
    textAlign: 'center',
    lineHeight: 36,
    marginBottom: 14,
  },
  textLight: {color: '#F9FAFB'},
  pageSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  textMuted: {color: '#9CA3AF'},

  featureList: {width: '100%', gap: 12},
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  featureRowDark: {backgroundColor: '#1F2937'},
  featureIcon: {marginRight: 14},
  featureText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    color: '#374151',
    fontWeight: '500',
  },

  bottomSection: {
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 10,
  },
  dot: {
    borderRadius: 5,
  },
  dotActive: {
    width: 28,
    height: 10,
    backgroundColor: '#3B82F6',
    borderRadius: 5,
  },
  dotInactive: {
    width: 10,
    height: 10,
    backgroundColor: '#D1D5DB',
  },
  dotInactiveDark: {backgroundColor: '#374151'},

  ctaBtn: {
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    paddingVertical: 18,
    width: '100%',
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
