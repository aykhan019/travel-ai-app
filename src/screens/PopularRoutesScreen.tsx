import React from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {DrawerScreenProps} from '@react-navigation/drawer';
import type {DrawerParamList} from '../types/navigation';
import popularRoutes, {type PopularRoute} from '../data/popularRoutes';

type Props = DrawerScreenProps<DrawerParamList, 'PopularRoutes'>;

function StarRating({rating}: {rating: number}) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  let stars = '★'.repeat(full);
  if (half) {
    stars += '½';
  }
  return <Text style={ratingStyles.stars}>{stars}</Text>;
}

const ratingStyles = StyleSheet.create({
  stars: {fontSize: 13, color: '#F59E0B', marginRight: 4},
});

function RouteCard({item}: {item: PopularRoute}) {
  const isDark = useColorScheme() === 'dark';

  return (
    <TouchableOpacity
      style={[styles.card, isDark && styles.cardDark]}
      activeOpacity={0.8}>
      <View style={[styles.cardBanner, {backgroundColor: item.color}]}>
        <Text style={styles.cardEmoji}>{item.imageEmoji}</Text>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text
          style={[styles.cardTitle, isDark && styles.textLight]}
          numberOfLines={2}>
          {item.title}
        </Text>
        <Text
          style={[styles.cardDesc, isDark && styles.textMuted]}
          numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.cardMeta}>
          <View style={styles.ratingRow}>
            <StarRating rating={item.rating} />
            <Text style={styles.ratingNum}>{item.rating}</Text>
            <Text style={styles.reviewCount}>({item.reviewCount})</Text>
          </View>
          <View style={styles.metaRight}>
            <Text style={styles.metaText}>{item.stopCount} stops</Text>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{item.duration}</Text>
          </View>
        </View>

        <View style={styles.authorRow}>
          <View style={styles.authorAvatar}>
            <Text style={styles.authorInitial}>
              {item.author[0]}
            </Text>
          </View>
          <Text style={styles.authorName}>by {item.author}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function PopularRoutesScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === 'dark';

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
            Popular Routes
          </Text>
          <Text style={styles.headerSubtitle}>
            Curated by the Paris community
          </Text>
        </View>
        <View style={styles.headerBtn} />
      </View>

      {/* Route list */}
      <FlatList
        data={popularRoutes}
        keyExtractor={item => item.id}
        renderItem={({item}) => <RouteCard item={item} />}
        contentContainerStyle={[
          styles.list,
          {paddingBottom: insets.bottom + 20},
        ]}
        showsVerticalScrollIndicator={false}
      />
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
  headerCenter: {flex: 1, alignItems: 'center'},
  headerTitle: {fontSize: 20, fontWeight: '700', color: '#1F2937'},
  headerSubtitle: {fontSize: 13, color: '#6B7280', marginTop: 2},

  textLight: {color: '#F9FAFB'},
  textMuted: {color: '#9CA3AF'},

  list: {padding: 16},

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  cardDark: {backgroundColor: '#1F2937'},

  cardBanner: {
    height: 110,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cardEmoji: {fontSize: 44},
  categoryBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryText: {fontSize: 11, fontWeight: '700', color: '#374151'},

  cardBody: {padding: 16},
  cardTitle: {fontSize: 18, fontWeight: '700', color: '#1F2937', marginBottom: 6},
  cardDesc: {fontSize: 14, color: '#6B7280', lineHeight: 20, marginBottom: 12},

  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  ratingRow: {flexDirection: 'row', alignItems: 'center'},
  ratingNum: {fontSize: 13, fontWeight: '700', color: '#F59E0B', marginRight: 4},
  reviewCount: {fontSize: 12, color: '#9CA3AF'},
  metaRight: {flexDirection: 'row', alignItems: 'center'},
  metaText: {fontSize: 12, color: '#6B7280', fontWeight: '600'},
  metaDot: {fontSize: 12, color: '#D1D5DB', marginHorizontal: 6},

  authorRow: {flexDirection: 'row', alignItems: 'center'},
  authorAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  authorInitial: {fontSize: 11, fontWeight: '700', color: '#4F46E5'},
  authorName: {fontSize: 12, color: '#9CA3AF'},
});
