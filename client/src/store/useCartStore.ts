import { create } from 'zustand';
import type { Product, CartItem } from '../types';

function loadCart(): CartItem[] {
  try {
    const data = localStorage.getItem('cart');
    return data ? JSON.parse(data) : [];
  } catch {
    localStorage.removeItem('cart');
    return [];
  }
}

function saveCart(items: CartItem[]) {
  localStorage.setItem('cart', JSON.stringify(items));
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;

  addItem: (product: Product) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  toggleCart: () => void;
  closeCart: () => void;

  totalItems: number;
  totalPrice: number;
}

export const useCartStore = create<CartState>((set, get) => {
  const initial = loadCart();

  return {
    items: initial,
    isOpen: false,
    totalItems: initial.reduce((sum, i) => sum + i.quantity, 0),
    totalPrice: initial.reduce((sum, i) => sum + (i.product.price ?? 0) * i.quantity, 0),

    addItem: (product) => {
      const state = get();
      const existing = state.items.find((i) => i.product.id === product.id);
      const items = existing
        ? state.items.map((i) =>
            i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
          )
        : [...state.items, { product, quantity: 1 }];

      saveCart(items);
      set({
        items,
        isOpen: true,
        totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
        totalPrice: items.reduce((sum, i) => sum + (i.product.price ?? 0) * i.quantity, 0),
      });
    },

    removeItem: (productId) => {
      const items = get().items.filter((i) => i.product.id !== productId);
      saveCart(items);
      set({
        items,
        totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
        totalPrice: items.reduce((sum, i) => sum + (i.product.price ?? 0) * i.quantity, 0),
      });
    },

    updateQuantity: (productId, quantity) => {
      if (quantity < 1) {
        get().removeItem(productId);
        return;
      }
      const items = get().items.map((i) =>
        i.product.id === productId ? { ...i, quantity } : i
      );
      saveCart(items);
      set({
        items,
        totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
        totalPrice: items.reduce((sum, i) => sum + (i.product.price ?? 0) * i.quantity, 0),
      });
    },

    clearCart: () => {
      localStorage.removeItem('cart');
      set({ items: [], totalItems: 0, totalPrice: 0 });
    },

    toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
    closeCart: () => set({ isOpen: false }),
  };
});
