export interface PopularRoute {
  id: string;
  title: string;
  description: string;
  author: string;
  rating: number;
  reviewCount: number;
  duration: string;
  stopCount: number;
  category: string;
  imageEmoji: string;
  color: string;
}

const popularRoutes: PopularRoute[] = [
  {
    id: 'pr-1',
    title: 'Historic Peninsula Walk',
    description:
      'From Hagia Sophia to the Grand Bazaar and beyond — the essential Istanbul history experience.',
    author: 'Elif K.',
    rating: 4.9,
    reviewCount: 342,
    duration: '5h 30min',
    stopCount: 7,
    category: 'Art & Culture',
    imageEmoji: '🕌',
    color: '#8B5CF6',
  },
  {
    id: 'pr-2',
    title: 'Sultanahmet to Eminönü',
    description:
      'Ancient streets, Bosphorus views, then dive into the liveliest district in Istanbul.',
    author: 'Ahmet D.',
    rating: 4.8,
    reviewCount: 218,
    duration: '4h',
    stopCount: 6,
    category: 'Landmarks',
    imageEmoji: '⛪',
    color: '#EC4899',
  },
  {
    id: 'pr-3',
    title: 'Bosphorus Cultural Tour',
    description:
      'Walk along both shores of the Bosphorus, hitting every major cultural landmark on the water.',
    author: 'Zeynep R.',
    rating: 4.7,
    reviewCount: 189,
    duration: '6h',
    stopCount: 9,
    category: 'History',
    imageEmoji: '🌊',
    color: '#3B82F6',
  },
  {
    id: 'pr-4',
    title: 'Hidden Gems of Fatih',
    description:
      'Secret courtyards, tiny workshops, and the best street food in the old city — locals only.',
    author: 'Mehmet B.',
    rating: 4.6,
    reviewCount: 156,
    duration: '3h',
    stopCount: 5,
    category: 'Food & Drink',
    imageEmoji: '🥙',
    color: '#F59E0B',
  },
  {
    id: 'pr-5',
    title: 'Istanbul by Night',
    description:
      'See the city at its most magical — illuminated mosques, rooftop terraces, and live music.',
    author: 'Deniz V.',
    rating: 4.8,
    reviewCount: 274,
    duration: '4h 30min',
    stopCount: 6,
    category: 'Nightlife',
    imageEmoji: '🌙',
    color: '#6366F1',
  },
  {
    id: 'pr-6',
    title: 'Fener & Balat Day Trip',
    description:
      'A full-day exploration of the colorful Fener and Balat quarters, their churches, and cafés.',
    author: 'Canan M.',
    rating: 4.9,
    reviewCount: 421,
    duration: '8h',
    stopCount: 4,
    category: 'History',
    imageEmoji: '🏘️',
    color: '#D97706',
  },
  {
    id: 'pr-7',
    title: 'Ottoman Architecture Walk',
    description:
      'Trace the footsteps of Mimar Sinan through the greatest mosques and bathhouses of Istanbul.',
    author: 'Burak T.',
    rating: 4.5,
    reviewCount: 134,
    duration: '3h 30min',
    stopCount: 8,
    category: 'Art & Culture',
    imageEmoji: '🏛️',
    color: '#059669',
  },
  {
    id: 'pr-8',
    title: 'Turkish Breakfast & Café Crawl',
    description:
      'Simit, börek, çay, and the finest Turkish coffee — a foodie\'s dream route.',
    author: 'Ayşe G.',
    rating: 4.7,
    reviewCount: 298,
    duration: '3h',
    stopCount: 6,
    category: 'Food & Drink',
    imageEmoji: '🫖',
    color: '#DB2777',
  },
];

export default popularRoutes;
