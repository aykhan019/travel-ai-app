import type {StopCategory} from '../types/itinerary';

export interface Attraction {
  id: string;
  name: string;
  category: StopCategory;
  coordinates: [number, number];
  description: string;
}

const PARIS_ATTRACTIONS: Attraction[] = [
  {
    id: 'attr-1',
    name: 'Eiffel Tower',
    category: 'landmark',
    coordinates: [2.2945, 48.8584],
    description: 'Iconic iron lattice tower on the Champ de Mars.',
  },
  {
    id: 'attr-2',
    name: 'Louvre Museum',
    category: 'culture',
    coordinates: [2.3376, 48.8606],
    description: "World's largest art museum and home to the Mona Lisa.",
  },
  {
    id: 'attr-3',
    name: 'Notre-Dame Cathedral',
    category: 'landmark',
    coordinates: [2.3500, 48.8530],
    description: 'Medieval Catholic cathedral on the Île de la Cité.',
  },
  {
    id: 'attr-4',
    name: 'Sainte-Chapelle',
    category: 'culture',
    coordinates: [2.3450, 48.8554],
    description: 'Gothic chapel known for its stunning stained glass.',
  },
  {
    id: 'attr-5',
    name: 'Sacré-Cœur Basilica',
    category: 'landmark',
    coordinates: [2.3431, 48.8867],
    description: 'White-domed basilica atop the Montmartre hill.',
  },
  {
    id: 'attr-6',
    name: 'Musée d\'Orsay',
    category: 'culture',
    coordinates: [2.3266, 48.8600],
    description: 'Impressionist masterpieces in a former railway station.',
  },
  {
    id: 'attr-7',
    name: 'Arc de Triomphe',
    category: 'landmark',
    coordinates: [2.2950, 48.8738],
    description: 'Monumental arch honouring those who fought for France.',
  },
  {
    id: 'attr-8',
    name: 'Le Marais Food Tour',
    category: 'food',
    coordinates: [2.3574, 48.8570],
    description: 'Falafel, crêpes and pastries in the historic quarter.',
  },
  {
    id: 'attr-9',
    name: 'Jardin du Luxembourg',
    category: 'nature',
    coordinates: [2.3372, 48.8462],
    description: 'Beautiful formal gardens in the 6th arrondissement.',
  },
  {
    id: 'attr-10',
    name: 'Galeries Lafayette',
    category: 'shopping',
    coordinates: [2.3325, 48.8737],
    description: 'Grand department store with a spectacular dome.',
  },
  {
    id: 'attr-11',
    name: 'Panthéon',
    category: 'culture',
    coordinates: [2.3462, 48.8462],
    description: 'Neoclassical mausoleum in the Latin Quarter.',
  },
  {
    id: 'attr-12',
    name: 'Champs-Élysées',
    category: 'shopping',
    coordinates: [2.3076, 48.8698],
    description: 'Famous tree-lined avenue with luxury shops and cafés.',
  },
];

export default PARIS_ATTRACTIONS;
