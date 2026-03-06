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
    title: 'Classic Paris Art Walk',
    description:
      'From the Louvre to Musée d\'Orsay and beyond — the essential Parisian art experience.',
    author: 'Marie L.',
    rating: 4.9,
    reviewCount: 342,
    duration: '5h 30min',
    stopCount: 7,
    category: 'Art & Culture',
    imageEmoji: '🎨',
    color: '#8B5CF6',
  },
  {
    id: 'pr-2',
    title: 'Montmartre to Le Marais',
    description:
      'Bohemian streets, Sacré-Cœur views, then dive into the trendiest neighborhood in Paris.',
    author: 'Pierre D.',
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
    title: 'Seine River Cultural Tour',
    description:
      'Walk along both banks of the Seine, hitting every major cultural landmark on the water.',
    author: 'Sophie R.',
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
    title: 'Hidden Gems of Le Marais',
    description:
      'Secret courtyards, tiny galleries, and the best falafel in Europe — locals only.',
    author: 'Julien B.',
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
    title: 'Paris by Night',
    description:
      'See the City of Light at its most magical — illuminated monuments, rooftop bars, and jazz clubs.',
    author: 'Emma V.',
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
    title: 'Versailles Day Trip',
    description:
      'A full-day excursion to the Palace of Versailles, its gardens, and the Grand Trianon.',
    author: 'Claire M.',
    rating: 4.9,
    reviewCount: 421,
    duration: '8h',
    stopCount: 4,
    category: 'History',
    imageEmoji: '👑',
    color: '#D97706',
  },
  {
    id: 'pr-7',
    title: 'Left Bank Literary Walk',
    description:
      'Trace the footsteps of Hemingway, Sartre, and Beauvoir through Saint-Germain-des-Prés.',
    author: 'Hugo T.',
    rating: 4.5,
    reviewCount: 134,
    duration: '3h 30min',
    stopCount: 8,
    category: 'Art & Culture',
    imageEmoji: '📚',
    color: '#059669',
  },
  {
    id: 'pr-8',
    title: 'Patisserie & Café Crawl',
    description:
      'Croissants, éclairs, macarons, and the finest espresso — a pastry lover\'s dream route.',
    author: 'Antoine G.',
    rating: 4.7,
    reviewCount: 298,
    duration: '3h',
    stopCount: 6,
    category: 'Food & Drink',
    imageEmoji: '🥐',
    color: '#DB2777',
  },
];

export default popularRoutes;
