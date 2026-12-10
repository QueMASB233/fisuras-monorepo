import { ChevronLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { useSession } from '../hooks/useSession';

export function AccountPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<'login' | 'registro'>(params.get('tab') === 'registro' ? 'registro' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingHome, setPendingHome] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [goReport, setGoReport] = useState(false);
  const { signIn, signUp, session, isAnonymous, signInAnon } = useSession();
  const navigate = useNavigate();
  const toast = useToast();

  async function submit() {
    setError(null);
    if (!email.includes('@')) {
      setError('Revisa el email');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (tab === 'registro' && name.trim().length < 2) {
      setError('Escribe tu nombre');
      return;
    }
    setBusy(true);
    const result = tab === 'login' ? await signIn(email, password) : await signUp(email, password, name.trim());
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setPendingHome(tab === 'registro' ? name.trim() : '');
  }

  useEffect(() => {
    if (!session || pendingHome === null) return;
    if (pendingHome) navigate('/', { state: { toast: `Bienvenido, ${pendingHome}` } });
    else navigate('/');
  }, [session, pendingHome, navigate]);

  useEffect(() => {
    if (goReport && session) navigate('/reportar');
  }, [goReport, session, navigate]);

  return (
    <div className="min-h-dvh bg-black px-5 text-white" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <button type="button" onClick={() => navigate('/bienvenida')} className="inline-flex h-11 items-center gap-1 text-[17px] text-[#0A84FF]">
        <ChevronLeft size={22} strokeWidth={1.75} />
        Bienvenida
      </button>
      <h1 className="mt-2 text-[34px] font-semibold leading-[1.05] tracking-[-0.022em]">Tu cuenta</h1>
      <div className="relative mt-6 grid grid-cols-2 rounded-full bg-[#2c2c2e] p-1">
        <span
          className="absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-[#636366] transition-transform duration-300 ease-apple"
          style={{ transform: tab === 'login' ? 'translateX(4px)' : 'translateX(calc(100% + 4px))' }}
        />
        {(['login', 'registro'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setTab(item);
              setError(null);
            }}
            className="relative z-10 h-9 text-[15px] font-semibold"
          >
            {item === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        ))}
      </div>
      <form
        className="mt-6 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {tab === 'registro' && (
          <input className="field" placeholder="Nombre" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
        )}
        <input
          className="field"
          placeholder="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <input
          className="field"
          placeholder="Contraseña"
          type="password"
          autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
          minLength={6}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error && <p className="text-[13px] text-[#FF453A]">{error}</p>}
        {tab === 'registro' && isAnonymous && (
          <p className="text-[13px] leading-snug text-secondary">Crear una cuenta no mueve los reportes que hiciste sin cuenta.</p>
        )}
        <div className="pt-3">
          <Button type="submit" disabled={busy}>
            {busy ? 'Un momento…' : tab === 'login' ? 'Entrar' : 'Crear cuenta'}
          </Button>
        </div>
      </form>
      <p className="mt-6 text-center text-[15px] text-secondary">
        También puedes reportar sin cuenta.{' '}
        {session ? (
          <Link to="/reportar" className="text-[#0A84FF]">
            Reportar
          </Link>
        ) : (
          <button
            type="button"
            className="text-[#0A84FF]"
            onClick={() => {
              void signInAnon().then(({ error: anonError }) => {
                if (anonError) toast(anonError);
                else setGoReport(true);
              });
            }}
          >
            Reportar
          </button>
        )}
      </p>
    </div>
  );
}
