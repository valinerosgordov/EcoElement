import { create } from 'zustand';

interface UIState {
  mobileMenuOpen: boolean;
  contactModalOpen: boolean;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
  openContactModal: () => void;
  closeContactModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  mobileMenuOpen: false,
  contactModalOpen: false,
  toggleMobileMenu: () => set((s) => ({ mobileMenuOpen: !s.mobileMenuOpen })),
  closeMobileMenu: () => set({ mobileMenuOpen: false }),
  openContactModal: () => set({ contactModalOpen: true }),
  closeContactModal: () => set({ contactModalOpen: false }),
}));
