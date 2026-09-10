import { create } from 'zustand';
import type { User, LoginData, RegisterData, UpdateProfileData } from '../types';
import { api, ApiError, AUTH_SESSION_EXPIRED_EVENT, clearAuthSession } from '../services/api.ts';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (data: LoginData) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
  updateProfile: (data: UpdateProfileData) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => {
  // Token rotation keeps the same session; login/logout invalidate pending profile loads.
  let sessionRevision = 0;

  // Requests outside the store (checkout, cabinet and admin) also expire sessions.
  function onSessionExpired(): void {
    sessionRevision += 1;
    set({ user: null, isAuthenticated: false, isLoading: false });
  }

  window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired);
  if (import.meta.hot) {
    import.meta.hot.dispose(() => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onSessionExpired));
  }

  return {
    user: null,
    isLoading: true,
    isAuthenticated: false,

    login: async (data) => {
      const response = await api.auth.login(data);
      sessionRevision += 1;
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      set({ user: response.user, isAuthenticated: true, isLoading: false });
    },

    register: async (data) => {
      const response = await api.auth.register(data);
      sessionRevision += 1;
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      set({ user: response.user, isAuthenticated: true, isLoading: false });
    },

    logout: () => {
      clearAuthSession();
    },

    loadUser: async () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        onSessionExpired();
        return;
      }

      const revision = sessionRevision;
      try {
        const user = await api.auth.getProfile();
        if (revision !== sessionRevision) return;
        set({ user, isAuthenticated: true, isLoading: false });
      } catch (error) {
        if (revision !== sessionRevision) return;
        if (error instanceof ApiError && error.status === 404) clearAuthSession();
        set({ isLoading: false });
      }
    },

    updateProfile: async (data) => {
      const user = await api.auth.updateProfile(data);
      set({ user });
    },
  };
});
