import { create } from "zustand";

interface AuthStore {
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>(() => ({
  logout: async () => {
    const { logout } = await import("@/services/auth-service");
    await logout();
  },
}));
