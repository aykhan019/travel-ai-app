import React, {useCallback, useRef, useState} from 'react';
import {
  Animated,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: 'welcome',
    role: 'assistant',
    text: "Hi! I'm your Paris travel consultant. Ask me about routes, restaurants, hidden gems, or help planning your day.",
  },
];

const MOCK_RESPONSES: Record<string, string> = {
  restaurant:
    'For a quintessential Parisian experience, try Le Comptoir du Panthéon in the Latin Quarter. If you want something trendy, Breizh Café in Le Marais has the best crêpes. For fine dining, L\'Ambroisie on Place des Vosges is unforgettable.',
  museum:
    'The Louvre is a must, but I\'d recommend going early on Wednesday or Friday when it\'s less crowded. For something quieter, the Musée de l\'Orangerie has Monet\'s Water Lilies — absolutely breathtaking. Musée Rodin is also a hidden favorite.',
  route:
    'A perfect walking route: Start at Notre-Dame (Île de la Cité), cross to the Left Bank to Shakespeare & Company, walk along the Seine to Musée d\'Orsay, then cut through the Tuileries Garden to end at the Louvre. About 3km, beautiful the whole way.',
  hotel:
    'Saint-Germain-des-Prés is the most charming neighborhood to stay in. For budget options, the 11th arrondissement (near Bastille) has great hostels and Airbnbs. Le Marais is ideal if you want nightlife and shopping at your doorstep.',
  food: 'You absolutely must try: (1) A classic croissant from Du Pain et des Idées, (2) Falafel from L\'As du Fallafel in Le Marais, (3) Hot chocolate at Angelina on Rue de Rivoli, and (4) A croque-monsieur at any corner café.',
  night:
    'For a magical evening: sunset at Sacré-Cœur, then dinner in Montmartre. Head to Le Syndicat for creative cocktails in the 10th. If you love jazz, Duc des Lombards is legendary. End the night with a Seine river walk — the Eiffel Tower sparkles every hour on the hour.',
  shop: 'Le Marais for boutiques and vintage, Galeries Lafayette for luxury and that stunning rooftop view. Merci concept store is a local favorite. For souvenirs, skip the tourist shops — try Fleux for design objects or Maison Plisson for gourmet gifts.',
};

function getMockResponse(input: string): string {
  const lower = input.toLowerCase();
  for (const [key, response] of Object.entries(MOCK_RESPONSES)) {
    if (lower.includes(key)) {
      return response;
    }
  }
  const genericResponses = [
    "That's a great question! In Paris, I'd recommend exploring the neighborhoods on foot — each arrondissement has its own character. Want me to suggest a route based on your interests?",
    "I'd be happy to help plan that! Paris has so much to offer. Could you tell me more about what kind of experience you're looking for — cultural, culinary, romantic, or adventurous?",
    "Based on what other travelers loved: spend your mornings at landmarks (fewer crowds), afternoons in cafés and neighborhoods, and evenings along the Seine or in Montmartre. Want a detailed itinerary?",
  ];
  return genericResponses[Math.floor(Math.random() * genericResponses.length)];
}

interface AIChatOverlayProps {
  visible: boolean;
  onClose: () => void;
}

export default function AIChatOverlay({visible, onClose}: AIChatOverlayProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const listRef = useRef<FlatList<Message>>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);

  React.useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 1 : 0,
      useNativeDriver: true,
      damping: 20,
      stiffness: 180,
    }).start();
  }, [visible, slideAnim]);

  const sendMessage = useCallback(() => {
    const text = inputText.trim();
    if (!text || typing) {
      return;
    }
    Keyboard.dismiss();

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setTyping(true);

    setTimeout(() => {
      listRef.current?.scrollToEnd({animated: true});
    }, 100);

    setTimeout(() => {
      const aiMsg: Message = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: getMockResponse(text),
      };
      setMessages(prev => [...prev, aiMsg]);
      setTyping(false);
      setTimeout(() => {
        listRef.current?.scrollToEnd({animated: true});
      }, 100);
    }, 800 + Math.random() * 700);
  }, [inputText, typing]);

  if (!visible) {
    return null;
  }

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          transform: [{translateY}],
        },
      ]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}>
        <View style={[styles.container, isDark && styles.containerDark]}>
          {/* Header */}
          <View style={[styles.header, isDark && styles.headerDark]}>
            <View style={styles.headerLeft}>
              <View style={styles.aiDot} />
              <Text style={[styles.headerTitle, isDark && styles.textLight]}>
                AI Travel Consultant
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
              <Text style={[styles.closeText, isDark && styles.closeTextDark]}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>

          {/* Messages */}
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={item => item.id}
            style={styles.flex}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({animated: true})
            }
            renderItem={({item}) => (
              <View
                style={[
                  styles.bubble,
                  item.role === 'user'
                    ? styles.bubbleUser
                    : [styles.bubbleAI, isDark && styles.bubbleAIDark],
                ]}>
                <Text
                  style={[
                    styles.bubbleText,
                    item.role === 'user'
                      ? styles.bubbleTextUser
                      : [
                          styles.bubbleTextAI,
                          isDark && styles.bubbleTextAIDark,
                        ],
                  ]}>
                  {item.text}
                </Text>
              </View>
            )}
          />

          {typing && (
            <View
              style={[
                styles.typingRow,
                isDark && styles.typingRowDark,
              ]}>
              <Text style={styles.typingDots}>● ● ●</Text>
              <Text style={[styles.typingLabel, isDark && styles.textMuted]}>
                AI is thinking...
              </Text>
            </View>
          )}

          {/* Input */}
          <View style={[styles.inputRow, isDark && styles.inputRowDark]}>
            <TextInput
              style={[styles.input, isDark && styles.inputDark]}
              placeholder="Ask about routes, food, places..."
              placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              onPress={sendMessage}
              style={[
                styles.sendBtn,
                (!inputText.trim() || typing) && styles.sendBtnDisabled,
              ]}
              disabled={!inputText.trim() || typing}
              activeOpacity={0.7}>
              <Text style={styles.sendIcon}>↑</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  container: {
    flex: 1,
    marginTop: 60,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  containerDark: {backgroundColor: '#111827'},

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerDark: {borderBottomColor: '#1F2937'},
  headerLeft: {flexDirection: 'row', alignItems: 'center'},
  aiDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    marginRight: 10,
  },
  headerTitle: {fontSize: 17, fontWeight: '700', color: '#1F2937'},
  textLight: {color: '#F9FAFB'},
  textMuted: {color: '#6B7280'},
  closeBtn: {padding: 4},
  closeText: {fontSize: 18, color: '#6B7280', fontWeight: '600'},
  closeTextDark: {color: '#9CA3AF'},

  messagesList: {padding: 16, paddingBottom: 8},
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 10,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#3B82F6',
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 4,
  },
  bubbleAIDark: {backgroundColor: '#1F2937'},
  bubbleText: {fontSize: 15, lineHeight: 22},
  bubbleTextUser: {color: '#FFFFFF'},
  bubbleTextAI: {color: '#1F2937'},
  bubbleTextAIDark: {color: '#E5E7EB'},

  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  typingRowDark: {},
  typingDots: {fontSize: 10, color: '#3B82F6', marginRight: 8, letterSpacing: 2},
  typingLabel: {fontSize: 12, color: '#9CA3AF'},

  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  inputRowDark: {backgroundColor: '#111827', borderTopColor: '#1F2937'},
  input: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1F2937',
    maxHeight: 100,
    marginRight: 10,
  },
  inputDark: {backgroundColor: '#1F2937', color: '#F9FAFB'},
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {opacity: 0.4},
  sendIcon: {fontSize: 18, color: '#FFFFFF', fontWeight: '700'},
});
