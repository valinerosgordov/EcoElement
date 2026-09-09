import { create } from 'zustand';
import { api } from '../services/api';
import { TEXT_DEFAULTS } from '../content/textRegistry';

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
