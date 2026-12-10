import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session, User } from '@supabase/supabase-js';
import { authErrorMessage } from '../lib/format';
import { supabase } from '../lib/supabase';

interface AuthResult {
  error: string | null;
}

interface SessionValue {
  session: Session | null;
  user: User | null;
  isAnonymous: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthResult>;
  signInAnon: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

let anonPromise: Promise<AuthResult> | null = null;

function anonymousOf(user: User | null): boolean {
  if (!user) return false;
  if (typeof user.is_anonymous === 'boolean') return user.is_anonymous;
  return user.app_metadata?.provider === 'anonymous';
}

async function refreshSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const timeout = window.setTimeout(() => {
      if (alive) setLoading(false);
    }, 4000);
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!alive) return;
      setSession(next);
      setLoading(false);
    });
    supabase.auth
      .getSession()
      .then(({ data: current }) => {
        if (!alive) return;
        setSession(current.session);
        setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      window.clearTimeout(timeout);
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<SessionValue>(() => {
    const user = session?.user ?? null;
    return {
      session,
      user,
      isAnonymous: anonymousOf(user),
      loading,
      async signIn(email, password) {
        if (password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres' };
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return { error: authErrorMessage(error.message) };
        setSession(await refreshSession());
        return { error: null };
      },
      async signUp(email, password, displayName) {
        if (password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres' };
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (error) return { error: authErrorMessage(error.message) };
        if (!data.session) {
          const second = await supabase.auth.signInWithPassword({ email: email.trim(), password });
          if (second.error) return { error: authErrorMessage(second.error.message) };
        }
        setSession(await refreshSession());
        return { error: null };
      },
      signInAnon() {
        if (!anonPromise) {
          anonPromise = (async () => {
            const existing = await refreshSession();
            if (existing) {
              setSession(existing);
              return { error: null };
            }
            const { error } = await supabase.auth.signInAnonymously();
            if (error) return { error: authErrorMessage(error.message) };
            setSession(await refreshSession());
            return { error: null };
          })().finally(() => {
            window.setTimeout(() => {
              anonPromise = null;
            }, 800);
          });
        }
        return anonPromise;
      },
      async signOut() {
        await supabase.auth.signOut();
        setSession(null);
        navigate('/bienvenida', { replace: true });
      },
    };
  }, [session, loading, navigate]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de SessionProvider');
  return ctx;
}
