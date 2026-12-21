import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/db/supabase';
import type { Profile } from '@/types/types';
import { touchPresence } from '@/services/api';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isOwner: boolean;
  needsVerification: boolean;
  isSuspended: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, college:colleges(name, short_name)')
    .eq('id', userId)
    .maybeSingle();
  if (error) return null;
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const heartbeat = useRef<number | null>(null);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setProfile(null);
      return;
    }
    const next = await loadProfile(data.user.id);
    setProfile(next);
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (!mounted) return;
        setUser(session?.user ?? null);
        if (session?.user) {
          const next = await loadProfile(session.user.id);
          if (mounted) setProfile(next);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id).then((next) => {
          if (mounted) setProfile(next);
        });
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!profile || profile.account_status !== 'active') {
      if (heartbeat.current) window.clearInterval(heartbeat.current);
      return;
    }
    touchPresence();
    heartbeat.current = window.setInterval(() => {
      touchPresence();
    }, 60_000);
    return () => {
      if (heartbeat.current) window.clearInterval(heartbeat.current);
    };
  }, [profile?.id, profile?.account_status]);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { error: error.message };

    if (data.user) {
      const next = await loadProfile(data.user.id);
      if (next && next.account_status !== 'active') {
        await supabase.auth.signOut();
        setProfile(null);
        setUser(null);
        return {
          error:
            next.account_status === 'suspended'
              ? `This account is suspended. ${next.status_reason ?? 'Contact the platform owner.'}`
              : `This account has been blocked. ${next.status_reason ?? 'Contact the platform owner.'}`,
        };
      }
      setProfile(next);
    }
    return { error: null };
  };

  const signOut = async () => {
    if (profile) {
      await supabase.from('profiles').update({ is_online: false }).eq('id', profile.id);
    }
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const value: AuthContextType = {
    user,
    profile,
    loading,
    isOwner: profile?.role === 'owner',
    needsVerification: Boolean(profile && !profile.email_verified),
    isSuspended: Boolean(profile && profile.account_status !== 'active'),
    signIn,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
