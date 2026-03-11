/**
 * HelpSupportSheet — slide-in panel for Help & Support.
 *
 * Sections:
 *  1. Getting Started — quick onboarding tips
 *  2. FAQ — common questions / accordion items
 *  3. Tips & Tricks — power-user hints
 *  4. Contact & Feedback — email + feedback prompt
 *  5. About Milo — what the AI assistant can do
 *
 * Same slide-in pattern as SettingsSheet / PreviousTripsSheet.
 * Back button re-opens the drawer menu.
 */
import React, {useEffect, useRef, useState, useCallback} from 'react';
import {
  Animated,
  Dimensions,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Platform,
  Alert,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';

const SCREEN_WIDTH = Dimensions.get('window').width;

/* ─── FAQ data ─── */
interface FAQItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'How do I add stops to my route?',
    answer:
      'Tap the search bar at the top of the map screen and type a place name or address. Tap a result to add it as a stop. You can add up to 8 stops per trip.',
  },
  {
    question: 'Can I change the order of my stops?',
    answer:
      'Yes! In the stops panel at the bottom, press and hold any stop to drag it to a new position. The route will automatically update once you reorder.',
  },
  {
    question: 'What does "Generate Route" do?',
    answer:
      'It calculates the best route for all 5 travel modes (driving, walking, cycling, bus, metro) at once. After that, switching between modes is instant — no waiting.',
  },
  {
    question: 'How do I use Milo, the AI assistant?',
    answer:
      'Tap the "Chat with Milo" button on the home screen or from the menu. You can ask Milo to suggest places, build an itinerary, or answer questions about your destination.',
  },
  {
    question: 'How do I save a trip?',
    answer:
      'After viewing your trip in the Previous Trips list, tap the bookmark icon to save it. Saved trips can be found in the Saved Trips section of the menu.',
  },
  {
    question: 'What is "Explore Routes"?',
    answer:
      'Explore Routes uses AI to generate themed itineraries near your location — such as a walking food tour or a cycling city loop. Tap "Plan This Trip" to load any route into the app.',
  },
  {
    question: 'Does the app work offline?',
    answer:
      'The map tiles and routing require an internet connection. AI features (Milo, Explore Routes) also need connectivity. Downloaded areas are not currently supported.',
  },
  {
    question: 'How do I change the map style?',
    answer:
      'Open the menu → Settings → Map section. Choose between Streets, Satellite, and Outdoors styles. You can also toggle the traffic overlay on or off.',
  },
];

/* ─── Getting Started steps ─── */
interface GuideStep {
  icon: string;
  color: string;
  title: string;
  description: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    icon: 'search-outline',
    color: '#2563EB',
    title: 'Search for places',
    description: 'Type any destination in the search bar to add it as a stop on your route.',
  },
  {
    icon: 'git-branch-outline',
    color: '#7C3AED',
    title: 'Generate your route',
    description: 'Tap "Generate Route" to compute the best path. Switch transport modes instantly.',
  },
  {
    icon: 'navigate-outline',
    color: '#059669',
    title: 'Start your trip',
    description: 'Hit "Start Trip" to enter navigation mode. Tap "I\'m Here" as you arrive at each stop.',
  },
  {
    icon: 'sparkles-outline',
    color: '#D97706',
    title: 'Ask Milo for ideas',
    description: 'Not sure where to go? Chat with Milo to get personalised recommendations.',
  },
];

/* ─── Tips ─── */
interface Tip {
  icon: string;
  text: string;
}

const TIPS: Tip[] = [
  {icon: 'flash-outline', text: 'Switching travel modes after generating a route is instant — all modes are cached at once.'},
  {icon: 'heart-outline', text: 'Save your favourite places from the map to quickly add them to future trips.'},
  {icon: 'compass-outline', text: 'Use Explore Routes for instant AI-generated itineraries near your current location.'},
  {icon: 'bookmark-outline', text: 'Bookmark trips from your history to revisit them anytime without re-planning.'},
  {icon: 'repeat-outline', text: 'Tap "Repeat Trip" in Previous Trips or Saved Trips to instantly reload all stops.'},
];

/* ─── Props ─── */
interface Props {
  visible: boolean;
  onClose: () => void;
}

/* ─── Sub-components ─── */

function SectionHeader({title, icon}: {title: string; icon: string}) {
  const C = useAppColors();
  return (
    <View style={sectionStyles.header}>
      <Ionicons name={icon} size={16} color={Theme.primary} />
      <Text style={[sectionStyles.headerText, {color: C.textSecondary}]}>{title}</Text>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 8,
  },
  headerText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});

function FAQAccordionItem({item}: {item: FAQItem}) {
  const [open, setOpen] = useState(false);
  const C = useAppColors();
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const heightAnim = useRef(new Animated.Value(0)).current;

  const toggle = useCallback(() => {
    const toOpen = !open;
    setOpen(toOpen);
    Animated.parallel([
      Animated.spring(rotateAnim, {toValue: toOpen ? 1 : 0, useNativeDriver: true, damping: 18, stiffness: 200}),
      Animated.timing(heightAnim, {toValue: toOpen ? 1 : 0, duration: 200, useNativeDriver: false}),
    ]).start();
  }, [open, rotateAnim, heightAnim]);

  const rotate = rotateAnim.interpolate({inputRange: [0, 1], outputRange: ['0deg', '90deg']});

  return (
    <TouchableOpacity
      style={[accordionStyles.container, {backgroundColor: C.card, borderColor: C.border}]}
      onPress={toggle}
      activeOpacity={0.75}>
      <View style={accordionStyles.row}>
        <Text style={[accordionStyles.question, {color: C.text}]} numberOfLines={open ? undefined : 2}>
          {item.question}
        </Text>
        <Animated.View style={{transform: [{rotate}]}}>
          <Ionicons name="chevron-forward" size={16} color={C.textSecondary} />
        </Animated.View>
      </View>
      {open && (
        <Text style={[accordionStyles.answer, {color: C.textSecondary}]}>
          {item.answer}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const accordionStyles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  question: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  answer: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
});

/* ─── Main component ─── */

export default function HelpSupportSheet({visible, onClose}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  /* ─── Animation ─── */
  const translateX = useRef(new Animated.Value(-SCREEN_WIDTH)).current;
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

  const handleEmailSupport = useCallback(() => {
    Linking.openURL('mailto:support@travelai.app?subject=Help%20%26%20Support').catch(() => {
      Alert.alert('Unable to open mail', 'Please email us at support@travelai.app');
    });
  }, []);

  const handleSendFeedback = useCallback(() => {
    Linking.openURL('mailto:feedback@travelai.app?subject=App%20Feedback').catch(() => {
      Alert.alert('Unable to open mail', 'Please send feedback to feedback@travelai.app');
    });
  }, []);

  if (!visible && translateX.__getValue() <= -SCREEN_WIDTH + 10) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Sheet panel */}
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: C.bg,
            paddingTop: insets.top,
            transform: [{translateX}],
          },
        ]}>

        {/* Header */}
        <View style={[styles.header, {borderBottomColor: C.border}]}>
          <TouchableOpacity style={styles.backBtn} onPress={onClose} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, {color: C.text}]}>Help & Support</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, {paddingBottom: insets.bottom + 32}]}
          showsVerticalScrollIndicator={false}>

          {/* ── Getting Started ── */}
          <SectionHeader title="Getting Started" icon="rocket-outline" />
          <View style={[styles.card, {backgroundColor: C.card, borderColor: C.border}]}>
            {GUIDE_STEPS.map((step, index) => (
              <View key={step.title}>
                <View style={styles.guideStep}>
                  <View style={[styles.guideIconWrap, {backgroundColor: step.color + '18'}]}>
                    <Ionicons name={step.icon} size={20} color={step.color} />
                  </View>
                  <View style={styles.guideText}>
                    <Text style={[styles.guideTitle, {color: C.text}]}>{step.title}</Text>
                    <Text style={[styles.guideDesc, {color: C.textSecondary}]}>{step.description}</Text>
                  </View>
                  <View style={[styles.stepNumber, {backgroundColor: step.color + '18'}]}>
                    <Text style={[styles.stepNumberText, {color: step.color}]}>{index + 1}</Text>
                  </View>
                </View>
                {index < GUIDE_STEPS.length - 1 && (
                  <View style={[styles.stepDivider, {backgroundColor: C.divider}]} />
                )}
              </View>
            ))}
          </View>

          {/* ── FAQ ── */}
          <SectionHeader title="Frequently Asked Questions" icon="help-circle-outline" />
          {FAQ_ITEMS.map((item) => (
            <FAQAccordionItem key={item.question} item={item} />
          ))}

          {/* ── Tips & Tricks ── */}
          <SectionHeader title="Tips & Tricks" icon="bulb-outline" />
          <View style={[styles.card, {backgroundColor: C.card, borderColor: C.border}]}>
            {TIPS.map((tip, index) => (
              <View key={tip.text}>
                <View style={styles.tipRow}>
                  <View style={[styles.tipIconWrap, {backgroundColor: Theme.primary + '18'}]}>
                    <Ionicons name={tip.icon} size={16} color={Theme.primary} />
                  </View>
                  <Text style={[styles.tipText, {color: C.text}]}>{tip.text}</Text>
                </View>
                {index < TIPS.length - 1 && (
                  <View style={[styles.stepDivider, {backgroundColor: C.divider}]} />
                )}
              </View>
            ))}
          </View>

          {/* ── About Milo ── */}
          <SectionHeader title="About Milo" icon="sparkles-outline" />
          <View style={[styles.miloCard, {backgroundColor: Theme.primary + '12', borderColor: Theme.primary + '30'}]}>
            <View style={styles.miloHeader}>
              <View style={[styles.miloAvatar, {backgroundColor: Theme.primary}]}>
                <Ionicons name="sparkles" size={20} color="#FFF" />
              </View>
              <View style={styles.miloHeaderText}>
                <Text style={[styles.miloName, {color: C.text}]}>Milo — Your AI Travel Assistant</Text>
                <Text style={[styles.miloSubtitle, {color: C.textSecondary}]}>Powered by Gemini 2.0 Flash</Text>
              </View>
            </View>
            <Text style={[styles.miloDesc, {color: C.textSecondary}]}>
              Milo can help you discover hidden gems, plan themed itineraries, answer questions about local attractions, and suggest routes based on your interests. Just ask!
            </Text>
            <View style={styles.miloCapabilities}>
              {[
                'Suggest places to visit',
                'Build day-trip itineraries',
                'Answer local questions',
                'Recommend based on mood',
              ].map((cap) => (
                <View key={cap} style={[styles.capChip, {backgroundColor: Theme.primary + '18'}]}>
                  <Ionicons name="checkmark-circle" size={13} color={Theme.primary} />
                  <Text style={[styles.capChipText, {color: Theme.primary}]}>{cap}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── Contact & Feedback ── */}
          <SectionHeader title="Contact & Feedback" icon="chatbubble-outline" />
          <View style={[styles.card, {backgroundColor: C.card, borderColor: C.border}]}>
            <TouchableOpacity
              style={styles.contactRow}
              onPress={handleEmailSupport}
              activeOpacity={0.7}>
              <View style={[styles.contactIcon, {backgroundColor: '#2563EB18'}]}>
                <Ionicons name="mail-outline" size={20} color="#2563EB" />
              </View>
              <View style={styles.contactText}>
                <Text style={[styles.contactTitle, {color: C.text}]}>Email Support</Text>
                <Text style={[styles.contactSub, {color: C.textSecondary}]}>support@travelai.app</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={C.textSecondary} />
            </TouchableOpacity>

            <View style={[styles.stepDivider, {backgroundColor: C.divider}]} />

            <TouchableOpacity
              style={styles.contactRow}
              onPress={handleSendFeedback}
              activeOpacity={0.7}>
              <View style={[styles.contactIcon, {backgroundColor: Theme.primary + '18'}]}>
                <Ionicons name="create-outline" size={20} color={Theme.primary} />
              </View>
              <View style={styles.contactText}>
                <Text style={[styles.contactTitle, {color: C.text}]}>Send Feedback</Text>
                <Text style={[styles.contactSub, {color: C.textSecondary}]}>Help us improve the app</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={C.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* App version note */}
          <Text style={[styles.versionNote, {color: C.textSecondary}]}>Travel AI · Version 1.0.0</Text>

        </ScrollView>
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
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 4, height: 0},
        shadowOpacity: 0.2,
        shadowRadius: 16,
      },
      android: {elevation: 20},
    }),
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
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
  headerRight: {width: 38},

  /* Scroll */
  scroll: {flex: 1},
  scrollContent: {paddingTop: 4},

  /* Generic card */
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },

  /* Getting Started */
  guideStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    gap: 14,
  },
  guideIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  guideText: {
    flex: 1,
    gap: 3,
  },
  guideTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  guideDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    marginTop: 8,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '700',
  },
  stepDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },

  /* Tips */
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    gap: 12,
  },
  tipIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },

  /* Milo card */
  miloCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  miloHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  miloAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miloHeaderText: {gap: 2},
  miloName: {
    fontSize: 15,
    fontWeight: '700',
  },
  miloSubtitle: {
    fontSize: 12,
  },
  miloDesc: {
    fontSize: 13,
    lineHeight: 20,
  },
  miloCapabilities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  capChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  capChipText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Contact */
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactText: {flex: 1, gap: 2},
  contactTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  contactSub: {
    fontSize: 12,
  },

  /* Version note */
  versionNote: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 4,
  },
});
