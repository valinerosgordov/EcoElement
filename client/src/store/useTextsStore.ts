import { create } from 'zustand';
import { api } from '../services/api';

interface TextsState {
  texts: Record<string, string>;
  loaded: boolean;
  load: () => Promise<void>;
}

export const useTextsStore = create<TextsState>((set) => ({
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
}));

/**
 * Hook that subscribes to texts and returns a `t` function.
 * Use in components: const t = useText(); ... t('hero.title', 'fallback')
 * The component re-renders when texts change because it subscribes to `texts`.
 */
export function useText() {
  const texts = useTextsStore((s) => s.texts);
  return (key: string, fallback: string): string => {
    const v = texts[key];
    return v && v.length > 0 ? v : fallback;
  };
}
