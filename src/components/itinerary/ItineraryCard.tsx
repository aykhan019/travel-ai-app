import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import type {ItineraryStop, StopCategory, CrowdLevel} from '../../types/itinerary';
import {formatDuration} from '../../utils/time';

interface ItineraryCardProps {
  stop: ItineraryStop;
  isActive: boolean;
  onPress: () => void;
}

const CATEGORY_COLORS: Record<StopCategory, string> = {
  landmark: '#3B82F6',
  food: '#F59E0B',
  shopping: '#EC4899',
  culture: '#8B5CF6',
  nature: '#10B981',
};

const CATEGORY_LABELS: Record<StopCategory, string> = {
  landmark: 'Landmark',
  food: 'Food & Drink',
  shopping: 'Shopping',
  culture: 'Culture',
  nature: 'Nature',
};

const CROWD_CONFIG: Record<CrowdLevel, {color: string; label: string}> = {
  low: {color: '#10B981', label: 'Quiet'},
  medium: {color: '#F59E0B', label: 'Moderate'},
  high: {color: '#EF4444', label: 'Crowded'},
};

export default function ItineraryCard({
  stop,
  isActive,
  onPress,
}: ItineraryCardProps) {
  const categoryColor = CATEGORY_COLORS[stop.category];
  const crowd = CROWD_CONFIG[stop.crowdLevel];

  return (
    <TouchableOpacity
      style={[
        styles.card,
        isActive && styles.cardActive,
        isActive && {borderLeftColor: categoryColor},
      ]}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={styles.row}>
        <View
          style={[styles.orderBadge, {backgroundColor: categoryColor}]}>
          <Text style={styles.orderText}>{stop.order}</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.stopName} numberOfLines={1}>
            {stop.name}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.categoryLabel, {color: categoryColor}]}>
              {CATEGORY_LABELS[stop.category]}
            </Text>
            <Text style={styles.dot}>·</Text>
            <Text style={styles.stayLabel}>
              {formatDuration(stop.duration)} stay
            </Text>
          </View>
        </View>

        <View style={styles.rightColumn}>
          <Text style={styles.arrivalTime}>{stop.arrivalTime}</Text>
          <View style={styles.crowdRow}>
            <View style={[styles.crowdDot, {backgroundColor: crowd.color}]} />
            <Text style={styles.crowdLabel}>{crowd.label}</Text>
            <View style={styles.liveBadge}>
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderLeftWidth: 3,
    borderLeftColor: '#E5E7EB',
  },
  cardActive: {
    backgroundColor: '#F0F7FF',
    borderColor: '#BFDBFE',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  orderText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    marginRight: 12,
  },
  stopName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  dot: {
    color: '#9CA3AF',
    marginHorizontal: 6,
    fontSize: 12,
  },
  stayLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  rightColumn: {
    alignItems: 'flex-end',
  },
  arrivalTime: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
  },
  crowdRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  crowdDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  crowdLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  liveBadge: {
    backgroundColor: '#FEE2E2',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginLeft: 4,
  },
  liveText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#EF4444',
    letterSpacing: 0.5,
  },
});
