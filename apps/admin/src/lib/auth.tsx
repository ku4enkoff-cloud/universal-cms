import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  AuthUser,
  clearSession,
  getStoredUser,
  setSession,
} from '@/lib/api';

type AuthContextValue = {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  canManageUsers: boolean;
  canPublish: boolean;
  canEditSettings: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const USER_ROLES = new Set(['SUPER_ADMIN', 'ADMINISTRATOR']);
const PUBLISH_ROLES = new Set(['SUPER_ADMIN', 'ADMINISTRATOR', 'EDITOR']);
const SETTINGS_ROLES = new Set(['SUPER_ADMIN', 'ADMINISTRATOR']);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{
      accessToken: string;
      refreshToken: string;
      user: AuthUser;
    }>('/admin/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ email, password }),
    });
    setSession(data);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem('cms_refresh_token');
    try {
      if (refreshToken) {
        await api('/admin/auth/logout', {
          method: 'POST',
          auth: false,
          body: JSON.stringify({ refreshToken }),
        });
      }
    } finally {
      clearSession();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      login,
      logout,
      canManageUsers: !!user && USER_ROLES.has(user.role),
      canPublish: !!user && PUBLISH_ROLES.has(user.role),
      canEditSettings: !!user && SETTINGS_ROLES.has(user.role),
    }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
