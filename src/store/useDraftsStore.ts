import {create} from 'zustand';
import mockDrafts, {type RouteDraft} from '../data/mockDrafts';

interface DraftsState {
  drafts: RouteDraft[];
  addDraft: (name: string, city: string) => void;
  removeDraft: (id: string) => void;
  renameDraft: (id: string, name: string) => void;
}

const useDraftsStore = create<DraftsState>(set => ({
  drafts: mockDrafts,

  addDraft: (name: string, city: string) =>
    set(state => ({
      drafts: [
        {
          id: `draft-${Date.now()}`,
          name,
          city,
          stopCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...state.drafts,
      ],
    })),

  removeDraft: (id: string) =>
    set(state => ({
      drafts: state.drafts.filter(d => d.id !== id),
    })),

  renameDraft: (id: string, name: string) =>
    set(state => ({
      drafts: state.drafts.map(d =>
        d.id === id ? {...d, name, updatedAt: new Date().toISOString()} : d,
      ),
    })),
}));

export default useDraftsStore;
