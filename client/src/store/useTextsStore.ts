import { create } from 'zustand';
import { api } from '../services/api.ts';
import { TEXT_DEFAULTS } from '../content/textRegistry.ts';

interface TextsState {
  texts: Record<string, string>;
  loaded: boolean;
  load: () => Promise<void>;
  updateText: (key: string, value: string) => void;
}

export const useTextsStore = create<TextsState>((set) => {
  let revision = 0;
  const savedRevisions = new Map<string, number>();

  return {
    texts: {},
    loaded: false,
    updateText: (key, value) => {
      savedRevisions.set(key, ++revision);
      set((state) => ({ texts: { ...state.texts, [key]: value } }));
    },
    load: async () => {
      const startedAtRevision = revision;
      try {
        const texts = await api.texts.getAll();
        set((state) => {
          // A read started before an admin save must not undo that saved edit.
          const newerEdits = Object.entries(state.texts).filter(
            ([key]) => (savedRevisions.get(key) ?? 0) > startedAtRevision,
          );
          return { texts: { ...texts, ...Object.fromEntries(newerEdits) }, loaded: true };
        });
      } catch {
        set({ loaded: true });
      }
    },
  };
});

/**
 * Хук чтения редактируемых текстов: const t = useText(); ... t('home.hero.description')
 *
 * Порядок разрешения значения:
 *   1. то, что администратор сохранил во вкладке «Контент» (пришло из API);
 *   2. переданный fallback (если он указан явно);
 *   3. дефолт из TEXT_REGISTRY.
 * Благодаря шагу 3 сайт остаётся заполненным, даже если база пуста, —
 * поэтому в компонентах достаточно писать t('ключ') без дублирования текста.
 */
export function useText() {
  const texts = useTextsStore((s) => s.texts);
  return (key: string, fallback?: string): string => {
    const v = texts[key];
    if (v && v.length > 0) return v;
    return fallback ?? TEXT_DEFAULTS[key] ?? '';
  };
}
