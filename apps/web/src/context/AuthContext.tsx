import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Business, User } from "@leadly/shared";
import { api, setAuthToken } from "../lib/api";
import { isSupabaseAuth, supabase } from "../lib/supabase";

interface AuthState {
  user: User | null;
  business: Business | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function mapSupabaseUser(u: { id: string; email?: string; created_at?: string; phone?: string }): User {
  return {
    id: u.id,
    email: u.email ?? "",
    phone: u.phone,
    createdAt: u.created_at ?? new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (isSupabaseAuth && supabase) {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!session) {
        setAuthToken(null);
        setUser(null);
        setBusiness(null);
        setLoading(false);
        return;
      }
      setAuthToken(session.access_token);
      try {
        const me = await api.me();
        setUser(me.user);
        setBusiness(me.business);
      } catch {
        setUser(mapSupabaseUser(session.user));
        setBusiness(null);
      } finally {
        setLoading(false);
      }
      return;
    }

    const token = localStorage.getItem("leadly_token");
    if (!token) {
      setUser(null);
      setBusiness(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
      setBusiness(data.business);
    } catch {
      setAuthToken(null);
      setUser(null);
      setBusiness(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    if (!isSupabaseAuth || !supabase) return;

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        setAuthToken(session.access_token);
      } else {
        setAuthToken(null);
        setUser(null);
        setBusiness(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    if (isSupabaseAuth && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      if (!data.session) throw new Error("Sign in failed");
      setAuthToken(data.session.access_token);
      setUser(mapSupabaseUser(data.user));
      await refresh();
      return;
    }

    const { token, user: u } = await api.login({ email, password });
    setAuthToken(token);
    setUser(u);
    await refresh();
  };

  const signup = async (email: string, password: string, phone?: string) => {
    if (isSupabaseAuth && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: phone ? { data: { phone } } : undefined,
      });
      if (error) throw new Error(error.message);
      if (data.session) {
        setAuthToken(data.session.access_token);
        setUser(mapSupabaseUser(data.user!));
        await refresh();
        return;
      }
      const { data: signIn, error: signInErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr || !signIn.session) {
        throw new Error("Account created. Check your email to confirm, then sign in.");
      }
      setAuthToken(signIn.session.access_token);
      setUser(mapSupabaseUser(signIn.user));
      await refresh();
      return;
    }

    const { token, user: u } = await api.signup({ email, password, phone });
    setAuthToken(token);
    setUser(u);
    await refresh();
  };

  const logout = () => {
    if (isSupabaseAuth && supabase) {
      void supabase.auth.signOut();
    }
    setAuthToken(null);
    setUser(null);
    setBusiness(null);
  };

  return (
    <AuthContext.Provider value={{ user, business, loading, refresh, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
