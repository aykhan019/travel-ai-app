/**
 * AIChatOverlay — Milo AI assistant bottom-sheet overlay.
 * Includes quick-action buttons (Restaurants, Hotels, Museums)
 * and a text input for free-form chat.
 *
 * Animates smoothly from bottom with slide-up and backdrop fade-in.
 */
import React, {useState, useCallback, useRef, useEffect} from 'react';
import {
  Animated,
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import {AI_QUICK_ACTIONS} from '../../config/constants';
import {askMilo} from '../../services/gemini';
import type {MiloResponse} from '../../services/gemini';
import type {LngLat} from '../../models/Location';

interface ChatMessage {
  id: string;
  role: 'user' | 'milo';
  text: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  userLocation?: LngLat;
  cityName?: string;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SLIDE_DURATION = 300;

export default function AIChatOverlay({visible, onClose, userLocation, cityName}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {id: 'welcome', role: 'milo', text: "Hey! I'm Milo, your travel buddy. Ask me anything or tap a quick action below!"},
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Animation values
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  // Animate in/out when visibility changes
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 20,
          stiffness: 140,
          mass: 1,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: SLIDE_DURATION,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: SLIDE_DURATION - 50,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: SLIDE_DURATION - 50,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, slideAnim, backdropAnim]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || loading) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: text.trim(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);

      try {
        const response: MiloResponse = await askMilo(text.trim(), {
          location: userLocation,
          city: cityName,
        });
        const miloMsg: ChatMessage = {
          id: `milo-${Date.now()}`,
          role: 'milo',
          text: response.text,
        };
        setMessages((prev) => [...prev, miloMsg]);
      } catch {
        const errMsg: ChatMessage = {
          id: `err-${Date.now()}`,
          role: 'milo',
          text: "Oops, something went wrong. Let's try again!",
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        setLoading(false);
      }
    },
    [loading, userLocation, cityName],
  );

  const handleQuickAction = useCallback(
    (key: string) => {
      const prompts: Record<string, string> = {
        restaurants: 'Find the best restaurants near me',
        hotels: 'Recommend good hotels nearby',
        museums: 'What museums are worth visiting here?',
      };
      sendMessage(prompts[key] || `Tell me about ${key}`);
    },
    [sendMessage],
  );

  return (
    <Animated.View
      style={[styles.overlay, {opacity: backdropAnim, pointerEvents: visible ? 'auto' : 'none'}]}>
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: C.sheet,
              paddingBottom: insets.bottom + Theme.space.sm,
              transform: [{translateY: slideAnim}],
            },
          ]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.handle, {backgroundColor: C.border}]} />
            <View style={styles.headerRow}>
              <View style={styles.titleRow}>
                <Ionicons name="sparkles" size={18} color={Theme.primary} />
                <Text style={[styles.titleText, {color: C.text}]}>Milo</Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={22} color={C.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Messages */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            style={styles.messageList}
            contentContainerStyle={styles.messageContent}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({animated: true})}
            renderItem={({item}) => (
              <View
                style={[
                  styles.bubble,
                  item.role === 'user' ? styles.userBubble : [styles.miloBubble, {backgroundColor: C.card}],
                ]}>
                <Text
                  style={[
                    styles.bubbleText,
                    item.role === 'user' ? styles.userText : [styles.miloText, {color: C.text}],
                  ]}>
                  {item.text}
                </Text>
              </View>
            )}
          />

          {/* Loading indicator */}
          {loading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={Theme.primary} />
              <Text style={[styles.loadingText, {color: C.textSecondary}]}>Milo is thinking...</Text>
            </View>
          )}

          {/* Quick actions */}
          <View style={styles.quickRow}>
            {AI_QUICK_ACTIONS.map((action) => (
              <TouchableOpacity
                key={action.key}
                style={[styles.quickBtn, {backgroundColor: C.card}]}
                onPress={() => handleQuickAction(action.key)}
                activeOpacity={0.7}>
                <Ionicons
                  name={action.icon}
                  size={22}
                  color={Theme.primary}
                  style={styles.quickIcon}
                />
                <Text style={[styles.quickLabel, {color: C.textSecondary}]}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Input */}
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, {backgroundColor: C.card, color: C.text}]}
              placeholder="Ask Milo anything..."
              placeholderTextColor={C.textMuted}
              value={input}
              onChangeText={setInput}
              returnKeyType="send"
              onSubmitEditing={() => sendMessage(input)}
              editable={!loading}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
              onPress={() => sendMessage(input)}
              disabled={!input.trim() || loading}>
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 200,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  keyboardAvoid: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Theme.radius.xl,
    borderTopRightRadius: Theme.radius.xl,
    maxHeight: '70%',
    paddingHorizontal: Theme.space.md,
  },
  header: {alignItems: 'center', paddingTop: Theme.space.sm},
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: Theme.space.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: Theme.space.sm,
  },
  titleRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  titleText: {fontSize: Theme.font.lg, fontWeight: '700'},
  messageList: {maxHeight: 280},
  messageContent: {paddingVertical: Theme.space.sm},
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: Theme.space.md,
    paddingVertical: Theme.space.sm + 2,
    borderRadius: Theme.radius.lg,
    marginBottom: Theme.space.sm,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Theme.primary,
  },
  miloBubble: {
    alignSelf: 'flex-start',
  },
  bubbleText: {fontSize: Theme.font.md, lineHeight: 20},
  userText: {color: '#FFF'},
  miloText: {},
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: Theme.space.xs,
  },
  loadingText: {fontSize: Theme.font.sm},
  quickRow: {
    flexDirection: 'row',
    gap: Theme.space.sm,
    marginVertical: Theme.space.sm,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: Theme.space.sm + 2,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
  },
  quickIcon: {marginBottom: 4},
  quickLabel: {fontSize: Theme.font.xs, fontWeight: '600'},
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.space.sm,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.space.md,
    fontSize: Theme.font.md,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {opacity: 0.4},
});
