import { create } from 'zustand';
import { api } from '../services/api';

interface TextsState {
  texts: Record<string, string>;
  loaded: boolean;
  load: () => Promise<void>;
  t: (key: string, fallback: string) => string;
}

export const useTextsStore = create<TextsState>((set, get) => ({
  texts: {},
  loaded: false,
  load: async () => {
    try {
      const texts = await api.texts.getAll();
      set({ texts, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
  t: (key, fallback) => {
    const v = get().texts[key];
    return v && v.length > 0 ? v : fallback;
  },
}));
