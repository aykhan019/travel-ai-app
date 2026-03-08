export interface RouteDraft {
  id: string;
  name: string;
  city: string;
  stopCount: number;
  createdAt: string;
  updatedAt: string;
}

const mockDrafts: RouteDraft[] = [
  {
    id: 'draft-1',
    name: 'Honeymoon Day 1',
    city: 'Istanbul',
    stopCount: 5,
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-03T14:22:00Z',
  },
  {
    id: 'draft-2',
    name: 'Weekend Art Museums',
    city: 'Istanbul',
    stopCount: 3,
    createdAt: '2026-02-28T08:30:00Z',
    updatedAt: '2026-03-01T11:45:00Z',
  },
];

export default mockDrafts;
