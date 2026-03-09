import React, {useCallback, useRef, useState} from 'react';
import {
  ActivityIndicator,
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
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {SelectedPlace} from '../../types/places';
import {sendGeminiMessage} from '../../services/gemini';
import type {GeminiMessage} from '../../services/gemini';

const AI_NAME = 'Milo';

const REROUTE_RESTAURANTS = [
  {name: 'Chez Janou', coordinates: [2.3618, 48.8533] as [number, number]},
  {name: 'Le Bouillon Chartier', coordinates: [2.3467, 48.8719] as [number, number]},
  {name: 'Breizh Café', coordinates: [2.3574, 48.8578] as [number, number]},
];

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  places?: SelectedPlace[];
  quickReplies?: string[];
  offerGenerate?: boolean;
  isError?: boolean;
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  text: "Hey! I'm Milo, your AI travel buddy powered by Gemini. Ask me about places, food, hidden gems, or anything about the city you're exploring!",
  quickReplies: ['Must-see landmarks', 'Hidden gems', 'Food spots', 'Walking route', 'Evening plans'],
};

interface AIChatOverlayProps {
  visible: boolean;
  onClose: () => void;
  selectedPlaces: SelectedPlace[];
  onAddPlace: (place: SelectedPlace) => void;
  onRemovePlace: (id: string) => void;
  onGenerateRoute: () => void;
  isNavigating?: boolean;
  onRerouteRequested?: (newWaypoint: {name: string; coordinates: [number, number]}) => void;
}

export default function AIChatOverlay({
  visible,
  onClose,
  selectedPlaces,
  onAddPlace,
  onRemovePlace,
  onGenerateRoute,
  isNavigating,
  onRerouteRequested,
}: AIChatOverlayProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const listRef = useRef<FlatList<Message>>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);
  // Keep Gemini conversation history (user/model roles)
  const geminiHistory = useRef<GeminiMessage[]>([]);

  React.useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 1 : 0,
      useNativeDriver: true,
      damping: 20,
      stiffness: 180,
    }).start();
  }, [visible, slideAnim]);

  const scrollToEnd = useCallback(() => {
    setTimeout(() => listRef.current?.scrollToEnd({animated: true}), 120);
  }, []);

  // Build navigation context string for Gemini
  const buildNavContext = useCallback(() => {
    const parts: string[] = [];
    if (isNavigating) {
      parts.push('User is currently navigating with live turn-by-turn directions.');
    }
    if (selectedPlaces.length > 0) {
      parts.push(
        `Selected places: ${selectedPlaces.map(p => p.name).join(', ')}.`,
      );
    }
    return parts.length > 0 ? parts.join(' ') : undefined;
  }, [isNavigating, selectedPlaces]);

  const handleSend = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || typing) {
        return;
      }
      Keyboard.dismiss();

      const userMsg: Message = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      setMessages(prev => [...prev, userMsg]);
      setInputText('');
      setTyping(true);
      scrollToEnd();

      // Add to Gemini history
      geminiHistory.current.push({role: 'user', text: trimmed});

      try {
        const navContext = buildNavContext();
        const response = await sendGeminiMessage(
          geminiHistory.current,
          navContext,
        );

        // Add model response to history
        geminiHistory.current.push({role: 'model', text: response.text});

        // Handle actions
        if (response.action === 'reroute' && isNavigating && onRerouteRequested) {
          // Reroute flow: show message then reroute
          const searchMsg: Message = {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: response.text,
          };
          setMessages(prev => [...prev, searchMsg]);
          scrollToEnd();

          // After a brief delay, pick a new restaurant and reroute
          setTimeout(() => {
            const newRestaurant =
              REROUTE_RESTAURANTS[
                Math.floor(Math.random() * REROUTE_RESTAURANTS.length)
              ];
            const rerouteMsg: Message = {
              id: `a-${Date.now()}-reroute`,
              role: 'assistant',
              text: `Rerouting you to ${newRestaurant.name} — it has great reviews and availability!`,
              quickReplies: ['Thanks!', 'Another option'],
            };
            setMessages(prev => [...prev, rerouteMsg]);
            setTyping(false);
            scrollToEnd();
            onRerouteRequested(newRestaurant);
          }, 1500);
          return;
        }

        // Build quick replies based on action
        let quickReplies: string[] | undefined;
        if (response.action === 'find_food') {
          quickReplies = ['Best restaurants nearby', 'Cafes', 'Street food'];
        }

        const aiMsg: Message = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: response.text,
          quickReplies,
          offerGenerate: selectedPlaces.length >= 2,
        };
        setMessages(prev => [...prev, aiMsg]);
        setTyping(false);
        scrollToEnd();
      } catch (err) {
        // On API error, show error message and allow retry
        const errorText =
          err instanceof Error ? err.message : 'Something went wrong';
        const errorMsg: Message = {
          id: `a-${Date.now()}-err`,
          role: 'assistant',
          text: `Sorry, I couldn't connect right now. ${errorText}`,
          isError: true,
          quickReplies: ['Try again'],
        };
        // Remove the failed user message from Gemini history
        geminiHistory.current.pop();
        setMessages(prev => [...prev, errorMsg]);
        setTyping(false);
        scrollToEnd();
      }
    },
    [
      typing,
      selectedPlaces,
      scrollToEnd,
      isNavigating,
      onRerouteRequested,
      buildNavContext,
    ],
  );

  const isPlaceAdded = useCallback(
    (place: SelectedPlace) => selectedPlaces.some(p => p.id === place.id),
    [selectedPlaces],
  );

  const handleAddAll = useCallback(
    (places: SelectedPlace[]) => {
      places.forEach(p => {
        if (!selectedPlaces.some(sp => sp.id === p.id)) {
          onAddPlace(p);
        }
      });
    },
    [selectedPlaces, onAddPlace],
  );

  if (!visible) {
    return null;
  }

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [800, 0],
  });

  const renderMessage = ({item, index}: {item: Message; index: number}) => {
    const isUser = item.role === 'user';
    const isLast = index === messages.length - 1;
    const unadded = item.places?.filter(p => !isPlaceAdded(p)) ?? [];

    return (
      <View style={styles.messageBlock}>
        {/* Avatar + bubble row */}
        {!isUser && (
          <View style={styles.aiRow}>
            <View style={[styles.avatar, item.isError && styles.avatarError]}>
              <Text style={styles.avatarText}>{item.isError ? '!' : 'M'}</Text>
            </View>
            <View style={styles.aiBubbleCol}>
              <Text style={styles.aiName}>{AI_NAME}</Text>
              <View
                style={[
                  styles.bubble,
                  styles.bubbleAI,
                  isDark && styles.bubbleAIDark,
                  item.isError && styles.bubbleError,
                ]}>
                <Text
                  style={[
                    styles.bubbleText,
                    styles.bubbleTextAI,
                    isDark && styles.bubbleTextAIDark,
                    item.isError && styles.bubbleTextError,
                  ]}>
                  {item.text}
                </Text>
              </View>

              {/* Place cards */}
              {item.places && item.places.length > 0 && (
                <View style={styles.placesGroup}>
                  {item.places.map(place => {
                    const added = isPlaceAdded(place);
                    return (
                      <TouchableOpacity
                        key={place.id}
                        style={[
                          styles.placeCard,
                          isDark && styles.placeCardDark,
                          added && styles.placeCardAdded,
                        ]}
                        onPress={() =>
                          added
                            ? onRemovePlace(place.id)
                            : onAddPlace(place)
                        }
                        activeOpacity={0.7}>
                        <View style={styles.placeInfo}>
                          <Ionicons
                            name="location"
                            size={14}
                            color={added ? '#10B981' : '#EF4444'}
                            style={styles.placePin}
                          />
                          <View style={styles.placeText}>
                            <Text
                              style={[
                                styles.placeName,
                                isDark && styles.placeNameDark,
                              ]}
                              numberOfLines={1}>
                              {place.name}
                            </Text>
                            <Text style={styles.placeAddr} numberOfLines={1}>
                              {place.address}
                            </Text>
                          </View>
                        </View>
                        <View
                          style={[
                            styles.placeAction,
                            added && styles.placeActionAdded,
                          ]}>
                          <Ionicons
                            name={added ? 'close' : 'add'}
                            size={16}
                            color={added ? '#EF4444' : '#FFFFFF'}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  {unadded.length > 1 && (
                    <TouchableOpacity
                      style={styles.addAllBtn}
                      onPress={() => handleAddAll(item.places!)}
                      activeOpacity={0.7}>
                      <Ionicons
                        name="add-circle-outline"
                        size={16}
                        color="#3B82F6"
                      />
                      <Text style={styles.addAllText}>Add all to route</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* Generate route action */}
              {item.offerGenerate && selectedPlaces.length >= 2 && (
                <TouchableOpacity
                  style={styles.generateAction}
                  onPress={onGenerateRoute}
                  activeOpacity={0.85}>
                  <Ionicons
                    name="navigate"
                    size={16}
                    color="#FFFFFF"
                    style={styles.generateIcon}
                  />
                  <Text style={styles.generateActionText}>
                    Generate Route ({selectedPlaces.length} places)
                  </Text>
                </TouchableOpacity>
              )}

              {/* Quick replies */}
              {item.quickReplies &&
                item.quickReplies.length > 0 &&
                isLast &&
                !typing && (
                  <View style={styles.quickRepliesWrap}>
                    {item.quickReplies.map(label => (
                      <TouchableOpacity
                        key={label}
                        style={[
                          styles.quickReply,
                          isDark && styles.quickReplyDark,
                        ]}
                        onPress={() => handleSend(label)}
                        activeOpacity={0.7}>
                        <Text style={styles.quickReplyText}>{label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
            </View>
          </View>
        )}

        {isUser && (
          <View style={[styles.bubble, styles.bubbleUser]}>
            <Text style={[styles.bubbleText, styles.bubbleTextUser]}>
              {item.text}
            </Text>
          </View>
        )}
      </View>
    );
  };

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
              <View style={styles.headerAvatar}>
                <Text style={styles.headerAvatarText}>M</Text>
              </View>
              <View>
                <Text
                  style={[styles.headerTitle, isDark && styles.textLight]}>
                  {AI_NAME}
                </Text>
                <Text style={styles.headerSub}>Powered by Gemini</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, isDark && styles.closeBtnDark]}
              hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
              <Ionicons
                name="chevron-down"
                size={20}
                color={isDark ? '#9CA3AF' : '#6B7280'}
              />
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
            onContentSizeChange={scrollToEnd}
            renderItem={renderMessage}
          />

          {/* Typing indicator */}
          {typing && (
            <View style={styles.typingRow}>
              <View style={styles.typingAvatarSmall}>
                <Text style={styles.typingAvatarText}>M</Text>
              </View>
              <View
                style={[
                  styles.typingBubble,
                  isDark && styles.typingBubbleDark,
                ]}>
                <ActivityIndicator size="small" color="#3B82F6" />
              </View>
            </View>
          )}

          {/* Input */}
          <View style={[styles.inputRow, isDark && styles.inputRowDark]}>
            <View style={[styles.inputWrap, isDark && styles.inputWrapDark]}>
              <TextInput
                style={[styles.input, isDark && styles.inputDark]}
                placeholder="Ask Milo anything..."
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => handleSend(inputText)}
                returnKeyType="send"
                multiline
                maxLength={500}
              />
            </View>
            <TouchableOpacity
              onPress={() => handleSend(inputText)}
              style={[
                styles.sendBtn,
                (!inputText.trim() || typing) && styles.sendBtnDisabled,
              ]}
              disabled={!inputText.trim() || typing}
              activeOpacity={0.7}>
              <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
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
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  container: {
    flex: 1,
    marginTop: 44,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  containerDark: {backgroundColor: '#111827'},

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerDark: {borderBottomColor: '#1F2937'},
  headerLeft: {flexDirection: 'row', alignItems: 'center'},
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerAvatarText: {color: '#FFFFFF', fontSize: 16, fontWeight: '800'},
  headerTitle: {fontSize: 17, fontWeight: '700', color: '#1F2937'},
  headerSub: {fontSize: 12, color: '#6B7280', marginTop: 1},
  textLight: {color: '#F9FAFB'},
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnDark: {backgroundColor: '#1F2937'},

  // Messages list
  messagesList: {padding: 16, paddingBottom: 8},

  messageBlock: {marginBottom: 16},

  // AI message row
  aiRow: {flexDirection: 'row', alignItems: 'flex-start'},
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginTop: 18,
  },
  avatarError: {backgroundColor: '#EF4444'},
  avatarText: {color: '#FFFFFF', fontSize: 12, fontWeight: '800'},
  aiBubbleCol: {flex: 1, overflow: 'hidden'},
  aiName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
    marginLeft: 2,
  },

  // Bubbles
  bubble: {
    maxWidth: '85%',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#3B82F6',
    borderBottomRightRadius: 6,
  },
  bubbleAI: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 6,
    maxWidth: '100%',
  },
  bubbleAIDark: {backgroundColor: '#1F2937'},
  bubbleError: {backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA'},
  bubbleText: {fontSize: 15, lineHeight: 22},
  bubbleTextUser: {color: '#FFFFFF'},
  bubbleTextAI: {color: '#1F2937'},
  bubbleTextAIDark: {color: '#E5E7EB'},
  bubbleTextError: {color: '#991B1B'},

  // Place cards
  placesGroup: {marginTop: 10, gap: 6},
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  placeCardDark: {backgroundColor: '#1F2937', borderColor: '#374151'},
  placeCardAdded: {borderColor: '#A7F3D0'},
  placeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  placePin: {marginRight: 8},
  placeText: {flex: 1},
  placeName: {fontSize: 14, fontWeight: '600', color: '#1F2937'},
  placeNameDark: {color: '#F9FAFB'},
  placeAddr: {fontSize: 11, color: '#6B7280', marginTop: 1},
  placeAction: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeActionAdded: {backgroundColor: '#D1FAE5'},

  addAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginTop: 2,
  },
  addAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3B82F6',
    marginLeft: 6,
  },

  // Generate route action
  generateAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 10,
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  generateIcon: {marginRight: 8},
  generateActionText: {color: '#FFFFFF', fontSize: 15, fontWeight: '700'},

  // Quick replies
  quickRepliesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    gap: 8,
  },
  quickReply: {
    borderWidth: 1.5,
    borderColor: '#3B82F6',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
  },
  quickReplyDark: {backgroundColor: '#1E3A5F', borderColor: '#60A5FA'},
  quickReplyText: {fontSize: 13, fontWeight: '600', color: '#3B82F6'},

  // Typing
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingAvatarSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  typingAvatarText: {color: '#FFFFFF', fontSize: 10, fontWeight: '800'},
  typingBubble: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomLeftRadius: 6,
  },
  typingBubbleDark: {backgroundColor: '#1F2937'},

  // Input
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
  inputWrap: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 22,
    paddingHorizontal: 16,
    marginRight: 10,
  },
  inputWrapDark: {backgroundColor: '#1F2937'},
  input: {
    fontSize: 15,
    color: '#1F2937',
    paddingVertical: 10,
    maxHeight: 100,
  },
  inputDark: {color: '#F9FAFB'},
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {opacity: 0.35},
});
