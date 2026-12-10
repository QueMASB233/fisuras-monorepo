import { ChevronLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { LaunchScreen } from '../components/ui/Logo';
import { useProfile } from '../hooks/useProfile';
import { useSession } from '../hooks/useSession';
import { supabase } from '../lib/supabase';

export function AuthorityLogin() {
  const navigate = useNavigate();
  const { signIn, session, loading, signOut } = useSession();
  const { profile, loading: profileLoading, isAuthority } = useProfile();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const base = import.meta.env.VITE_API_URL;
    if (!base) return;
    void fetch(`${base.replace(/\/$/, '')}/health`).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!loading && !profileLoading && session && isAuthority) navigate('/autoridad', { replace: true });
  }, [loading, profileLoading, session, isAuthority, navigate]);

  async function submit() {
    setError(null);
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    setBusy(true);
    const result = await signIn(email, password);
    if (result.error) {
      setBusy(false);
      setError(result.error);
      return;
    }
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) {
      setBusy(false);
      setError('No se pudo iniciar sesión');
      return;
    }
    let role: string | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data: row } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle();
      role = row && typeof row === 'object' && 'role' in row ? String(row.role) : null;
      if (role) break;
      await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
    setBusy(false);
    if (role !== 'authority') {
      setError('Cuenta sin permisos');
      await supabase.auth.signOut();
      return;
    }
    navigate('/autoridad', { replace: true });
  }

  if (loading || (session && profileLoading && !profile)) return <LaunchScreen />;

  return (
    <div className="min-h-dvh bg-black px-5 text-white" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <button type="button" onClick={() => navigate('/bienvenida')} className="inline-flex h-11 items-center gap-1 text-[17px] text-[#0A84FF]">
        <ChevronLeft size={22} strokeWidth={1.75} />
        Volver
      </button>
      <h1 className="mt-2 text-[34px] font-semibold leading-[1.05] tracking-[-0.022em]">Autoridad</h1>
      <p className="mt-2 text-[17px] text-secondary">Ingresa con tu cuenta institucional.</p>
      <form
        className="mt-8 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <input className="field" type="email" autoComplete="username" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <input className="field" type="password" autoComplete="current-password" placeholder="Contraseña" value={password} onChange={(event) => setPassword(event.target.value)} />
        {error && <p className="text-[13px] text-[#FF453A]">{error}</p>}
        <div className="pt-3">
          <Button type="submit" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
        </div>
      </form>
      <button type="button" onClick={() => void signOut()} className="mt-8 text-[13px] text-secondary">
        Cerrar la sesión actual
      </button>
    </div>
  );
}
