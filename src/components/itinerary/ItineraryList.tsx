import React, {useCallback, useEffect, useRef} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {BottomSheetFlatList, type BottomSheetFlatListMethods} from '@gorhom/bottom-sheet';
import Ionicons from 'react-native-vector-icons/Ionicons';
import useItineraryStore from '../../store/useItineraryStore';
import type {ItineraryStop, RouteSegment, TravelMode} from '../../types/itinerary';
import {formatDuration, formatDistance} from '../../utils/time';
import ItineraryCard from './ItineraryCard';

const TRAVEL_ICON_NAMES: Record<TravelMode, string> = {
  walk: 'walk',
  cycle: 'bicycle',
  drive: 'car',
  transit: 'train',
};

const TRAVEL_LABELS: Record<TravelMode, string> = {
  walk: 'walk',
  cycle: 'cycle',
  drive: 'drive',
  transit: 'transit',
};

interface ListItem {
  type: 'stop' | 'segment';
  stop?: ItineraryStop;
  segment?: RouteSegment;
  key: string;
}

export default function ItineraryList() {
  const listRef = useRef<BottomSheetFlatListMethods>(null);
  const {itinerary, activeStopIndex, setActiveStop} = useItineraryStore();

  const listData: ListItem[] = React.useMemo(() => {
    if (!itinerary) {
      return [];
    }
    const items: ListItem[] = [];
    itinerary.stops.forEach((stop, index) => {
      items.push({type: 'stop', stop, key: `stop-${stop.id}`});
      const segment = itinerary.routes[index];
      if (segment) {
        items.push({type: 'segment', segment, key: `seg-${segment.fromStopId}`});
      }
    });
    return items;
  }, [itinerary]);

  useEffect(() => {
    if (!itinerary || listData.length === 0) {
      return;
    }
    const targetIndex = listData.findIndex(
      item => item.type === 'stop' && item.stop?.order === activeStopIndex + 1,
    );
    if (targetIndex >= 0) {
      listRef.current?.scrollToIndex({
        index: targetIndex,
        animated: true,
        viewPosition: 0.3,
      });
    }
  }, [activeStopIndex, itinerary, listData]);

  const handleStopPress = useCallback(
    (index: number) => {
      setActiveStop(index);
    },
    [setActiveStop],
  );

  const renderItem = useCallback(
    ({item}: {item: ListItem}) => {
      if (item.type === 'stop' && item.stop) {
        const stopIndex = item.stop.order - 1;
        return (
          <ItineraryCard
            stop={item.stop}
            isActive={stopIndex === activeStopIndex}
            onPress={() => handleStopPress(stopIndex)}
          />
        );
      }
      if (item.type === 'segment' && item.segment) {
        return <TravelSegmentRow segment={item.segment} />;
      }
      return null;
    },
    [activeStopIndex, handleStopPress],
  );

  if (!itinerary) {
    return <EmptyState />;
  }

  return (
    <BottomSheetFlatList
      ref={listRef}
      data={listData}
      keyExtractor={(item: ListItem) => item.key}
      renderItem={renderItem}
      ListHeaderComponent={<ItineraryHeader />}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      onScrollToIndexFailed={(info: {index: number}) => {
        setTimeout(() => {
          listRef.current?.scrollToIndex({
            index: info.index,
            animated: true,
          });
        }, 100);
      }}
    />
  );
}

function ItineraryHeader() {
  const itinerary = useItineraryStore(state => state.itinerary);
  if (!itinerary) {
    return null;
  }

  return (
    <View style={styles.header}>
      <Text style={styles.headerCity}>{itinerary.city}</Text>
      <View style={styles.headerMeta}>
        <Text style={styles.headerStat}>
          {itinerary.stops.length} stops
        </Text>
        <Text style={styles.headerDot}>·</Text>
        <Text style={styles.headerStat}>
          {formatDuration(itinerary.totalDuration)}
        </Text>
      </View>
    </View>
  );
}

function TravelSegmentRow({segment}: {segment: RouteSegment}) {
  return (
    <View style={styles.segmentContainer}>
      <View style={styles.segmentLine} />
      <View style={styles.segmentBadge}>
        <Ionicons name={TRAVEL_ICON_NAMES[segment.mode] as 'walk' | 'train'} size={14} color="#6B7280" style={styles.segmentIcon} />
        <Text style={styles.segmentText}>
          {formatDuration(segment.durationMinutes)} ·{' '}
          {formatDistance(segment.distanceMeters)}{' '}
          {TRAVEL_LABELS[segment.mode]}
        </Text>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <Ionicons name="map" size={48} color="#9CA3AF" style={styles.emptyIcon} />
      <Text style={styles.emptyTitle}>No Itinerary Loaded</Text>
      <Text style={styles.emptyMessage}>
        Your AI-generated travel plan will appear here.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerCity: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  headerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerStat: {
    fontSize: 14,
    color: '#6B7280',
  },
  headerDot: {
    color: '#9CA3AF',
    marginHorizontal: 8,
    fontSize: 14,
  },
  segmentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 30,
    marginVertical: 4,
    marginHorizontal: 16,
  },
  segmentLine: {
    width: 2,
    height: 28,
    backgroundColor: '#E5E7EB',
    borderRadius: 1,
    marginRight: 14,
    borderStyle: 'dashed' as never,
  },
  segmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  segmentIcon: {marginRight: 6},
  segmentText: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIcon: {marginBottom: 16},
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
});
