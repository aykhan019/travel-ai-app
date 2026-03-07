import type {StopCategory, CrowdLevel} from '../types/itinerary';

interface CrowdEstimate {
  level: CrowdLevel;
  score: number; // 0-100
}

type HourRange = [number, number, CrowdLevel];

const PATTERNS: Record<StopCategory, HourRange[]> = {
  landmark: [
    [0, 7, 'low'],
    [7, 9, 'low'],
    [9, 11, 'medium'],
    [11, 14, 'high'],
    [14, 17, 'high'],
    [17, 19, 'medium'],
    [19, 22, 'low'],
    [22, 24, 'low'],
  ],
  culture: [
    [0, 9, 'low'],
    [9, 11, 'medium'],
    [11, 14, 'high'],
    [14, 16, 'medium'],
    [16, 18, 'high'],
    [18, 20, 'medium'],
    [20, 24, 'low'],
  ],
  food: [
    [0, 7, 'low'],
    [7, 9, 'medium'],
    [9, 11, 'low'],
    [11, 14, 'high'],
    [14, 17, 'low'],
    [17, 19, 'medium'],
    [19, 21, 'high'],
    [21, 23, 'medium'],
    [23, 24, 'low'],
  ],
  shopping: [
    [0, 9, 'low'],
    [9, 11, 'medium'],
    [11, 13, 'high'],
    [13, 15, 'medium'],
    [15, 18, 'high'],
    [18, 20, 'medium'],
    [20, 24, 'low'],
  ],
  nature: [
    [0, 7, 'low'],
    [7, 10, 'medium'],
    [10, 12, 'medium'],
    [12, 15, 'high'],
    [15, 18, 'medium'],
    [18, 20, 'low'],
    [20, 24, 'low'],
  ],
};

const WEEKEND_BOOST: Record<CrowdLevel, CrowdLevel> = {
  low: 'medium',
  medium: 'high',
  high: 'high',
};

const SCORE_MAP: Record<CrowdLevel, number> = {
  low: 25,
  medium: 55,
  high: 85,
};

export function estimateCrowdLevel(
  category: StopCategory,
  date: Date = new Date(),
): CrowdEstimate {
  const hour = date.getHours();
  const dayOfWeek = date.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  const pattern = PATTERNS[category];
  let level: CrowdLevel = 'medium';

  for (const [start, end, crowdLevel] of pattern) {
    if (hour >= start && hour < end) {
      level = crowdLevel;
      break;
    }
  }

  if (isWeekend) {
    level = WEEKEND_BOOST[level];
  }

  const jitter = Math.floor(Math.random() * 15) - 7;
  const score = Math.max(5, Math.min(95, SCORE_MAP[level] + jitter));

  return {level, score};
}
