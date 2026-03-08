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
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {SelectedPlace} from '../../types/places';

const AI_NAME = 'Milo';

const PLACES_DB: Record<string, SelectedPlace> = {
  hagiasophia: {id: 'milo-hagiasophia', name: 'Hagia Sophia', address: 'Sultan Ahmet, Ayasofya Meydanı, Fatih', coordinates: [28.9800, 41.0086]},
  bluemosque: {id: 'milo-bluemosque', name: 'Blue Mosque', address: 'Sultan Ahmet, At Meydanı, Fatih', coordinates: [28.9768, 41.0054]},
  topkapi: {id: 'milo-topkapi', name: 'Topkapı Palace', address: 'Cankurtaran, Fatih', coordinates: [28.9834, 41.0115]},
  grandbazaar: {id: 'milo-grandbazaar', name: 'Grand Bazaar', address: 'Beyazıt, Kalpakçılar Cd., Fatih', coordinates: [28.9681, 41.0107]},
  cistern: {id: 'milo-cistern', name: 'Basilica Cistern', address: 'Alemdar, Yerebatan Cd., Fatih', coordinates: [28.9784, 41.0084]},
  suleymaniye: {id: 'milo-suleymaniye', name: 'Süleymaniye Mosque', address: 'Süleymaniye, Prof. Sıddık Sami Onar Cd., Fatih', coordinates: [28.9638, 41.0163]},
  spicebazaar: {id: 'milo-spicebazaar', name: 'Spice Bazaar', address: 'Rüstem Paşa, Erzak Ambarı Sok., Fatih', coordinates: [28.9704, 41.0166]},
  hippodrome: {id: 'milo-hippodrome', name: 'Hippodrome of Constantinople', address: 'Sultan Ahmet, At Meydanı, Fatih', coordinates: [28.9757, 41.0062]},
  sultanahmet: {id: 'milo-kofte', name: 'Tarihi Sultanahmet Köftecisi', address: 'Alemdar, Divanyolu Cd., Fatih', coordinates: [28.9767, 41.0062]},
  hafizmustafa: {id: 'milo-hafizmustafa', name: 'Hafız Mustafa 1864', address: 'Hobyar, Hamidiye Cd., Fatih', coordinates: [28.9750, 41.0090]},
  sefa: {id: 'milo-sefa', name: 'Sefa Restaurant', address: 'Nuruosmaniye Cd., Fatih', coordinates: [28.9710, 41.0102]},
  gulhane: {id: 'milo-gulhane', name: 'Gülhane Park', address: 'Cankurtaran, Kennedy Cd., Fatih', coordinates: [28.9818, 41.0130]},
  chora: {id: 'milo-chora', name: 'Chora Church (Kariye Mosque)', address: 'Dervişali, Kariye Cami Sk., Fatih', coordinates: [28.9393, 41.0314]},
  fener: {id: 'milo-fener', name: 'Fener & Balat Quarters', address: 'Fener, Vodina Cd., Fatih', coordinates: [28.9510, 41.0290]},
  galatabridge: {id: 'milo-galatabridge', name: 'Galata Bridge', address: 'Eminönü, Fatih', coordinates: [28.9735, 41.0200]},
  arasta: {id: 'milo-arasta', name: 'Arasta Bazaar', address: 'Sultan Ahmet, Arasta Çarşısı, Fatih', coordinates: [28.9780, 41.0046]},
};

function pick(...keys: string[]): SelectedPlace[] {
  return keys.map(k => PLACES_DB[k]).filter(Boolean);
}

interface AIResponse {
  text: string;
  places?: SelectedPlace[];
  quickReplies?: string[];
  offerGenerate?: boolean;
}

function getResponse(input: string, selectedCount: number): AIResponse {
  const q = input.toLowerCase();

  if (/walk|route|stroll|wander/.test(q)) {
    return {
      text: "Love a good walk! Here's a dreamy route through the historic heart — each spot flows naturally into the next:",
      places: pick('hagiasophia', 'cistern', 'hippodrome', 'grandbazaar', 'suleymaniye'),
      quickReplies: ['Food nearby', 'Hidden gems', 'Evening plans'],
      offerGenerate: true,
    };
  }

  if (/hidden|gem|secret|off.?beat|local/.test(q)) {
    return {
      text: "Ooh, you're after the real deal! These are spots most tourists walk right past — but the locals absolutely adore them:",
      places: pick('chora', 'fener', 'arasta', 'gulhane'),
      quickReplies: ['Best landmarks', 'Food spots', 'Walking route'],
      offerGenerate: true,
    };
  }

  if (/food|eat|restaurant|café|coffee|lunch|dinner|hungry|brunch/.test(q)) {
    return {
      text: "Now we're talking! The food scene here is incredible. Here are my absolute favorites — your taste buds will thank me:",
      places: pick('sultanahmet', 'hafizmustafa', 'sefa', 'spicebazaar'),
      quickReplies: ['Walking route', 'Must-see landmarks', 'Evening plans'],
      offerGenerate: true,
    };
  }

  if (/landmark|famous|must.?see|popular|iconic|sights?/.test(q)) {
    return {
      text: "The classics! These are iconic for a reason — every single one will take your breath away:",
      places: pick('hagiasophia', 'bluemosque', 'topkapi', 'grandbazaar', 'suleymaniye'),
      quickReplies: ['Hidden gems', 'Food spots', 'Evening plans'],
      offerGenerate: true,
    };
  }

  if (/night|evening|sunset|bar|drink|cocktail|jazz|club/.test(q)) {
    return {
      text: "This city after dark is pure magic! Start with a sunset, then let the city sweep you off your feet:",
      places: pick('galatabridge', 'spicebazaar', 'suleymaniye'),
      quickReplies: ['Best landmarks', 'Food spots', 'Walking route'],
      offerGenerate: true,
    };
  }

  if (/museum|art|gallery|culture|exhibit/.test(q)) {
    return {
      text: "This city is a history and culture lover's paradise! Here are the ones I always recommend — each one is a totally different vibe:",
      places: pick('hagiasophia', 'topkapi', 'chora', 'cistern'),
      quickReplies: ['Walking route', 'Food spots', 'Hidden gems'],
      offerGenerate: true,
    };
  }

  if (/neighborhood|area|quarter|district/.test(q)) {
    return {
      text: "Great question! Each neighborhood has its own personality. Here are some highlights to explore:",
      places: pick('fener', 'grandbazaar', 'arasta', 'gulhane'),
      quickReplies: ['Best landmarks', 'Food spots', 'Evening plans'],
      offerGenerate: true,
    };
  }

  if (/generate|build|create|plan|make.*route/.test(q)) {
    if (selectedCount >= 2) {
      return {
        text: `You've got ${selectedCount} great spots picked out! Let me build you the perfect walking route between them.`,
        offerGenerate: true,
        quickReplies: ['Add more spots', 'Hidden gems'],
      };
    }
    return {
      text: "I'd love to build you a route! You'll need at least 2 places first. Want me to suggest some?",
      quickReplies: ['Must-see landmarks', 'Hidden gems', 'Food spots', 'Walking route'],
    };
  }

  if (/hello|hi|hey|bonjour|salut|merhaba|selam/.test(q)) {
    return {
      text: "Hey there! So excited to help you explore this city. What sounds good — landmarks, food, hidden gems, or a ready-made walking route?",
      quickReplies: ['Must-see landmarks', 'Food spots', 'Hidden gems', 'Walking route'],
    };
  }

  if (/thank|merci|awesome|great|perfect|love/.test(q)) {
    return {
      text: "You're so welcome! Honestly, helping plan trips is my favorite thing. Anything else you want to explore?",
      quickReplies: ['More food spots', 'Evening plans', 'Hidden gems'],
    };
  }

  const defaults: AIResponse[] = [
    {
      text: "Hmm, I'm not 100% sure about that one — but I know great spots! Try asking about landmarks, food, nightlife, or hidden gems and I'll hook you up.",
      quickReplies: ['Must-see landmarks', 'Food spots', 'Hidden gems', 'Evening plans'],
    },
    {
      text: "Great question! I'm best at suggesting amazing places and building routes for you. Want to try one of these?",
      quickReplies: ['Walking route', 'Must-see landmarks', 'Food spots', 'Hidden gems'],
    },
    {
      text: "I've got endless tips up my sleeve! What kind of experience are you after — cultural, culinary, romantic, or adventurous?",
      quickReplies: ['Best landmarks', 'Food spots', 'Hidden gems', 'Evening plans'],
    },
  ];

  return defaults[Math.floor(Math.random() * defaults.length)];
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  places?: SelectedPlace[];
  quickReplies?: string[];
  offerGenerate?: boolean;
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  text: "Hey! I'm Milo, your travel buddy. I can suggest amazing places and build walking routes for you. What are you in the mood for?",
  quickReplies: ['Must-see landmarks', 'Hidden gems', 'Food spots', 'Walking route', 'Evening plans'],
};

interface AIChatOverlayProps {
  visible: boolean;
  onClose: () => void;
  selectedPlaces: SelectedPlace[];
  onAddPlace: (place: SelectedPlace) => void;
  onRemovePlace: (id: string) => void;
  onGenerateRoute: () => void;
}

export default function AIChatOverlay({
  visible,
  onClose,
  selectedPlaces,
  onAddPlace,
  onRemovePlace,
  onGenerateRoute,
}: AIChatOverlayProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const listRef = useRef<FlatList<Message>>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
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

  const scrollToEnd = useCallback(() => {
    setTimeout(() => listRef.current?.scrollToEnd({animated: true}), 120);
  }, []);

  const handleSend = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || typing) {
        return;
      }
      Keyboard.dismiss();

      const userMsg: Message = {id: `u-${Date.now()}`, role: 'user', text: trimmed};
      setMessages(prev => [...prev, userMsg]);
      setInputText('');
      setTyping(true);
      scrollToEnd();

      setTimeout(() => {
        const resp = getResponse(trimmed, selectedPlaces.length);
        const aiMsg: Message = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: resp.text,
          places: resp.places,
          quickReplies: resp.quickReplies,
          offerGenerate: resp.offerGenerate,
        };
        setMessages(prev => [...prev, aiMsg]);
        setTyping(false);
        scrollToEnd();
      }, 600 + Math.random() * 500);
    },
    [typing, selectedPlaces.length, scrollToEnd],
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
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>M</Text>
            </View>
            <View style={styles.aiBubbleCol}>
              <Text style={styles.aiName}>{AI_NAME}</Text>
              <View style={[styles.bubble, styles.bubbleAI, isDark && styles.bubbleAIDark]}>
                <Text style={[styles.bubbleText, styles.bubbleTextAI, isDark && styles.bubbleTextAIDark]}>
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
                        style={[styles.placeCard, isDark && styles.placeCardDark, added && styles.placeCardAdded]}
                        onPress={() => added ? onRemovePlace(place.id) : onAddPlace(place)}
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
                              style={[styles.placeName, isDark && styles.placeNameDark]}
                              numberOfLines={1}>
                              {place.name}
                            </Text>
                            <Text style={styles.placeAddr} numberOfLines={1}>
                              {place.address}
                            </Text>
                          </View>
                        </View>
                        <View style={[styles.placeAction, added && styles.placeActionAdded]}>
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
                      <Ionicons name="add-circle-outline" size={16} color="#3B82F6" />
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
                  <Ionicons name="navigate" size={16} color="#FFFFFF" style={styles.generateIcon} />
                  <Text style={styles.generateActionText}>
                    Generate Route ({selectedPlaces.length} places)
                  </Text>
                </TouchableOpacity>
              )}

              {/* Quick replies */}
              {item.quickReplies && item.quickReplies.length > 0 && isLast && !typing && (
                <View style={styles.quickRepliesWrap}>
                  {item.quickReplies.map(label => (
                    <TouchableOpacity
                      key={label}
                      style={[styles.quickReply, isDark && styles.quickReplyDark]}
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
            <Text style={[styles.bubbleText, styles.bubbleTextUser]}>{item.text}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        styles.overlay,
        {paddingTop: insets.top, paddingBottom: insets.bottom, transform: [{translateY}]},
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
                <Text style={[styles.headerTitle, isDark && styles.textLight]}>
                  {AI_NAME}
                </Text>
                <Text style={styles.headerSub}>Your travel buddy</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, isDark && styles.closeBtnDark]}
              hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
              <Ionicons name="chevron-down" size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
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
              <View style={[styles.typingBubble, isDark && styles.typingBubbleDark]}>
                <Text style={styles.typingDots}>●  ●  ●</Text>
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
              style={[styles.sendBtn, (!inputText.trim() || typing) && styles.sendBtnDisabled]}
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
  avatarText: {color: '#FFFFFF', fontSize: 12, fontWeight: '800'},
  aiBubbleCol: {flex: 1, overflow: 'hidden'},
  aiName: {fontSize: 12, fontWeight: '600', color: '#6B7280', marginBottom: 4, marginLeft: 2},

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
  bubbleText: {fontSize: 15, lineHeight: 22},
  bubbleTextUser: {color: '#FFFFFF'},
  bubbleTextAI: {color: '#1F2937'},
  bubbleTextAIDark: {color: '#E5E7EB'},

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
  placeInfo: {flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10},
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
  addAllText: {fontSize: 13, fontWeight: '600', color: '#3B82F6', marginLeft: 6},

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
  typingDots: {fontSize: 12, color: '#3B82F6', letterSpacing: 3},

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
