import React, {useCallback, useState} from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {DrawerScreenProps} from '@react-navigation/drawer';
import type {DrawerParamList} from '../types/navigation';
import useDraftsStore from '../store/useDraftsStore';
import type {RouteDraft} from '../data/mockDrafts';

type Props = DrawerScreenProps<DrawerParamList, 'Drafts'>;

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function DraftCard({
  item,
  onRename,
  onDelete,
}: {
  item: RouteDraft;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  const isDark = useColorScheme() === 'dark';

  const handleLongPress = () => {
    Alert.alert(item.name, 'What would you like to do?', [
      {
        text: 'Rename',
        onPress: () => {
          Alert.prompt?.(
            'Rename Draft',
            'Enter a new name:',
            (newName: string) => {
              if (newName?.trim()) {
                onRename(item.id, newName.trim());
              }
            },
            'plain-text',
            item.name,
          );
        },
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onDelete(item.id),
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  };

  return (
    <TouchableOpacity
      style={[styles.card, isDark && styles.cardDark]}
      onLongPress={handleLongPress}
      activeOpacity={0.8}>
      <View style={styles.cardLeft}>
        <View style={styles.cardIcon}>
          <Ionicons name="clipboard" size={20} color={isDark ? '#93C5FD' : '#3B82F6'} />
        </View>
      </View>
      <View style={styles.cardContent}>
        <Text
          style={[styles.cardName, isDark && styles.textLight]}
          numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.cardMetaRow}>
          <View style={styles.cardCityRow}>
            <Ionicons name="location" size={12} color="#6B7280" style={styles.cardCityIcon} />
            <Text style={styles.cardCity}>{item.city}</Text>
          </View>
          <Text style={styles.cardDot}>·</Text>
          <Text style={styles.cardStops}>
            {item.stopCount} {item.stopCount === 1 ? 'stop' : 'stops'}
          </Text>
        </View>
        <Text style={styles.cardDate}>
          Updated {formatDate(item.updatedAt)}
        </Text>
      </View>
      <View style={styles.cardChevron}>
        <Text style={styles.chevronText}>›</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function DraftsScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';
  const {drafts, addDraft, removeDraft, renameDraft} = useDraftsStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState('');

  const handleCreate = useCallback(() => {
    if (!newName.trim()) {
      return;
    }
    addDraft(newName.trim(), newCity.trim() || 'My City');
    setNewName('');
    setNewCity('');
    setModalVisible(false);
  }, [newName, newCity, addDraft]);

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert('Delete Draft', 'This cannot be undone.', [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete', style: 'destructive', onPress: () => removeDraft(id)},
      ]);
    },
    [removeDraft],
  );

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Ionicons name="document-text" size={48} color={isDark ? '#6B7280' : '#9CA3AF'} style={styles.emptyIcon} />
      <Text style={[styles.emptyTitle, isDark && styles.textLight]}>
        No drafts yet
      </Text>
      <Text style={styles.emptySubtext}>
        Tap the + button to start planning a trip — even before you arrive!
      </Text>
    </View>
  );

  return (
    <View style={[styles.root, isDark && styles.rootDark]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          isDark && styles.headerDark,
          {paddingTop: insets.top + 12},
        ]}>
        <TouchableOpacity
          onPress={() => navigation.openDrawer()}
          style={styles.headerBtn}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <Ionicons name="menu" size={24} color={isDark ? '#F9FAFB' : '#1F2937'} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, isDark && styles.textLight]}>
            My Drafts
          </Text>
          <Text style={styles.headerSubtitle}>
            {drafts.length} saved {drafts.length === 1 ? 'route' : 'routes'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={styles.headerBtn}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <Text style={[styles.addBtnText, isDark && styles.textLight]}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Draft list */}
      <FlatList
        data={drafts}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <DraftCard
            item={item}
            onRename={renameDraft}
            onDelete={handleDelete}
          />
        )}
        contentContainerStyle={[
          styles.list,
          {paddingBottom: insets.bottom + 20},
          drafts.length === 0 && styles.listEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmpty}
      />

      {/* Create draft modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDark && styles.modalContentDark]}>
            <Text style={[styles.modalTitle, isDark && styles.textLight]}>
              New Draft
            </Text>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, isDark && styles.textMuted]}>
                Name
              </Text>
              <TextInput
                style={[styles.modalInput, isDark && styles.modalInputDark]}
                placeholder="e.g., Honeymoon Day 1"
                placeholderTextColor="#9CA3AF"
                value={newName}
                onChangeText={setNewName}
                autoFocus
              />
            </View>

            <View style={styles.modalField}>
              <Text style={[styles.modalLabel, isDark && styles.textMuted]}>
                City
              </Text>
              <TextInput
                style={[styles.modalInput, isDark && styles.modalInputDark]}
                placeholder="e.g., Istanbul"
                placeholderTextColor="#9CA3AF"
                value={newCity}
                onChangeText={setNewCity}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalCreate,
                  !newName.trim() && styles.modalCreateDisabled,
                ]}
                onPress={handleCreate}
                disabled={!newName.trim()}>
                <Text style={styles.modalCreateText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F9FAFB'},
  rootDark: {backgroundColor: '#0F172A'},

  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerDark: {backgroundColor: '#111827', borderBottomColor: '#1F2937'},
  headerBtn: {width: 40, alignItems: 'center'},
  headerBtnText: {fontSize: 22, color: '#1F2937'},
  addBtnText: {fontSize: 28, color: '#3B82F6', fontWeight: '300'},
  headerCenter: {flex: 1, alignItems: 'center'},
  headerTitle: {fontSize: 20, fontWeight: '700', color: '#1F2937'},
  headerSubtitle: {fontSize: 13, color: '#6B7280', marginTop: 2},

  textLight: {color: '#F9FAFB'},
  textMuted: {color: '#9CA3AF'},

  list: {padding: 16},
  listEmpty: {flex: 1},

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardDark: {backgroundColor: '#1F2937'},
  cardLeft: {marginRight: 14},
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {flex: 1},
  cardName: {fontSize: 16, fontWeight: '700', color: '#1F2937', marginBottom: 4},
  cardMetaRow: {flexDirection: 'row', alignItems: 'center', marginBottom: 4},
  cardCityRow: {flexDirection: 'row', alignItems: 'center'},
  cardCityIcon: {marginRight: 4},
  cardCity: {fontSize: 13, color: '#6B7280'},
  cardDot: {fontSize: 13, color: '#D1D5DB', marginHorizontal: 6},
  cardStops: {fontSize: 13, color: '#6B7280'},
  cardDate: {fontSize: 11, color: '#9CA3AF'},
  cardChevron: {marginLeft: 8},
  chevronText: {fontSize: 22, color: '#D1D5DB', fontWeight: '300'},

  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {marginBottom: 16},
  emptyTitle: {fontSize: 18, fontWeight: '700', color: '#1F2937', marginBottom: 8},
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalContentDark: {backgroundColor: '#1F2937'},
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalField: {marginBottom: 16},
  modalLabel: {fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6},
  modalInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
  },
  modalInputDark: {backgroundColor: '#374151', color: '#F9FAFB'},
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 12,
  },
  modalCancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCancelText: {fontSize: 15, fontWeight: '600', color: '#6B7280'},
  modalCreate: {
    flex: 1,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCreateDisabled: {opacity: 0.4},
  modalCreateText: {fontSize: 15, fontWeight: '700', color: '#FFFFFF'},
});
