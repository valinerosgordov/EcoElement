import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Product } from '../src/types/index.ts';

const product: Product = {
  id: 1, name: 'Товар', slug: 'product', shortDescription: '', description: '',
  category: 0, ingredients: '', usageInstructions: '', imageUrls: [],
  price: 100, isAvailable: true,
};

test('blocked storage still allows adding items and clearing a completed order', async () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new DOMException('Storage blocked', 'SecurityError'); },
  });
  const { useCartStore } = await import('../src/store/useCartStore.ts');
  assert.deepEqual(useCartStore.getState().items, []);
  useCartStore.getState().addItem(product);
  useCartStore.getState().updateQuantity(product.id, 2);
  assert.equal(useCartStore.getState().totalPrice, 200);
  useCartStore.getState().refreshProducts([{ ...product, price: 150 }]);
  assert.equal(useCartStore.getState().totalPrice, 300);

  assert.doesNotThrow(() => useCartStore.getState().clearCart());
  assert.deepEqual(useCartStore.getState().items, []);
  assert.equal(useCartStore.getState().totalItems, 0);
  assert.equal(useCartStore.getState().totalPrice, 0);
});

test('quota failures do not prevent removing or changing in-memory items', async () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => null,
      setItem() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); },
      removeItem() { throw new DOMException('Storage blocked', 'SecurityError'); },
    },
  });
  const { useCartStore } = await import('../src/store/useCartStore.ts');
  useCartStore.getState().clearCart();
  useCartStore.getState().addItem(product);
  useCartStore.getState().addItem({ ...product, id: 2 });
  useCartStore.getState().removeItem(product.id);
  assert.equal(useCartStore.getState().totalItems, 1);
  assert.equal(useCartStore.getState().totalPrice, 100);
  useCartStore.getState().updateQuantity(2, 0);
  assert.equal(useCartStore.getState().totalItems, 0);
});
