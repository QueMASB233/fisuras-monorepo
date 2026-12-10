import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types/db';
import { useSession } from './useSession';

export function useProfile() {
  const { user } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(Boolean(user));

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    const load = async () => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const { data } = await supabase.from('profiles').select('id, role, display_name, created_at').eq('id', user.id).maybeSingle();
        if (!alive) return;
        if (data) {
          setProfile(data as Profile);
          setLoading(false);
          return;
        }
        await new Promise((resolve) => window.setTimeout(resolve, 280));
      }
      if (alive) {
        setProfile(null);
        setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [user]);

  return { profile, loading, isAuthority: profile?.role === 'authority' };
}
