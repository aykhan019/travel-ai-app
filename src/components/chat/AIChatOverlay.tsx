/**
 * AIChatOverlay — Milo AI assistant bottom-sheet overlay.
 * Includes quick-action buttons (Restaurants, Hotels, Museums)
 * and a text input for free-form chat.
 */
import React, {useState, useCallback, useRef} from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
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

export default function AIChatOverlay({visible, onClose, userLocation, cityName}: Props) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {id: 'welcome', role: 'milo', text: "Hey! I'm Milo, your travel buddy. Ask me anything or tap a quick action below!"},
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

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

  if (!visible) return null;

  return (
    <KeyboardAvoidingView
      style={styles.overlay}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />

      <View style={[styles.sheet, {paddingBottom: insets.bottom + Theme.space.sm}]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Ionicons name="sparkles" size={18} color={Theme.primary} />
              <Text style={styles.titleText}>Milo</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={Theme.textMuted} />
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
                item.role === 'user' ? styles.userBubble : styles.miloBubble,
              ]}>
              <Text
                style={[
                  styles.bubbleText,
                  item.role === 'user' ? styles.userText : styles.miloText,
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
            <Text style={styles.loadingText}>Milo is thinking...</Text>
          </View>
        )}

        {/* Quick actions */}
        <View style={styles.quickRow}>
          {AI_QUICK_ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.key}
              style={styles.quickBtn}
              onPress={() => handleQuickAction(action.key)}
              activeOpacity={0.7}>
              <Ionicons
                name={action.icon}
                size={22}
                color={Theme.primary}
                style={styles.quickIcon}
              />
              <Text style={styles.quickLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Input */}
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ask Milo anything..."
            placeholderTextColor={Theme.textMuted}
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
      </View>
    </KeyboardAvoidingView>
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
  sheet: {
    backgroundColor: Theme.bg,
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
    backgroundColor: Theme.border,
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
  titleText: {fontSize: Theme.font.lg, fontWeight: '700', color: Theme.text},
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
    backgroundColor: Theme.card,
  },
  bubbleText: {fontSize: Theme.font.md, lineHeight: 20},
  userText: {color: '#FFF'},
  miloText: {color: Theme.text},
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: Theme.space.xs,
  },
  loadingText: {fontSize: Theme.font.sm, color: Theme.textSecondary},
  quickRow: {
    flexDirection: 'row',
    gap: Theme.space.sm,
    marginVertical: Theme.space.sm,
  },
  quickBtn: {
    flex: 1,
    paddingVertical: Theme.space.sm + 2,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.card,
    alignItems: 'center',
  },
  quickIcon: {marginBottom: 4},
  quickLabel: {fontSize: Theme.font.xs, fontWeight: '600', color: Theme.textSecondary},
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.space.sm,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.card,
    paddingHorizontal: Theme.space.md,
    fontSize: Theme.font.md,
    color: Theme.text,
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
