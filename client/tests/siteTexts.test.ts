import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { api } from '../src/services/api.ts';
import { useTextsStore } from '../src/store/useTextsStore.ts';

beforeEach(() => {
  useTextsStore.setState({ texts: {}, loaded: false });
});

test('a delayed initial read preserves an admin save and loads the other site texts', async (t) => {
  let completeRead!: (texts: Record<string, string>) => void;
  t.mock.method(api.texts, 'getAll', () => new Promise<Record<string, string>>((resolve) => {
    completeRead = resolve;
  }));

  const loading = useTextsStore.getState().load();
  useTextsStore.getState().updateText('home.hero.slide1.title', 'Сохранённый заголовок');
  completeRead({ 'home.hero.slide1.title': 'Прежний заголовок', 'contacts.email': 'shop@example.test' });
  await loading;

  assert.deepEqual(useTextsStore.getState().texts, {
    'home.hero.slide1.title': 'Сохранённый заголовок',
    'contacts.email': 'shop@example.test',
  });
  assert.equal(useTextsStore.getState().loaded, true);
});

test('saving a value back to its initial text still takes precedence over an earlier read', async (t) => {
  useTextsStore.setState({ texts: { title: 'Исходный текст' } });
  let completeRead!: (texts: Record<string, string>) => void;
  t.mock.method(api.texts, 'getAll', () => new Promise<Record<string, string>>((resolve) => {
    completeRead = resolve;
  }));

  const loading = useTextsStore.getState().load();
  useTextsStore.getState().updateText('title', 'Промежуточный текст');
  useTextsStore.getState().updateText('title', 'Исходный текст');
  completeRead({ title: 'Старый ответ сервера' });
  await loading;

  assert.equal(useTextsStore.getState().texts.title, 'Исходный текст');
});

test('a new read after a save can load a later change from another admin', async (t) => {
  useTextsStore.getState().updateText('title', 'Локальное сохранение');
  t.mock.method(api.texts, 'getAll', async () => ({ title: 'Изменение другого администратора' }));

  await useTextsStore.getState().load();

  assert.equal(useTextsStore.getState().texts.title, 'Изменение другого администратора');
});
