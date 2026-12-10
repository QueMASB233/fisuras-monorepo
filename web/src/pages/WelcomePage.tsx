import { Camera, Eye, Hand, Map, ShieldCheck, type LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { useToast } from '../components/ui/Toast';
import { useSession } from '../hooks/useSession';
import { haptic, readFlag, writeFlag } from '../lib/format';
import { ONBOARDING, type OnboardingIcon } from '../lib/onboarding';

const ICONS: Record<OnboardingIcon, LucideIcon> = {
  map: Map,
  camera: Camera,
  hand: Hand,
  eye: Eye,
  shield: ShieldCheck,
};

const LAST = ONBOARDING.length;

export function WelcomePage() {
  const [params] = useSearchParams();
  const replay = params.get('replay') === '1';
  const start = !replay && readFlag('fisura_onboarded') === '1' ? LAST : 0;
  const [index, setIndex] = useState(start);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const toast = useToast();
  const { signInAnon, session } = useSession();

  useEffect(() => {
    ONBOARDING.forEach((slide) => {
      const image = new Image();
      image.src = slide.src;
    });
  }, []);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || start === 0) return;
    el.scrollLeft = el.clientWidth * start;
  }, [start]);

  useEffect(() => {
    if (index === LAST) writeFlag('fisura_onboarded', '1');
  }, [index]);

  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    haptic();
  }, [index]);

  function scrollTo(next: number) {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: el.clientWidth * next, behavior: reduce ? 'auto' : 'smooth' });
  }

  async function enterAnon() {
    if (session) {
      navigate('/');
      return;
    }
    setBusy(true);
    const { error } = await signInAnon();
    if (error) {
      setBusy(false);
      toast(error);
    }
  }

  useEffect(() => {
    if (busy && session) {
      haptic();
      navigate('/');
    }
  }, [busy, session, navigate]);

  return (
    <div className="flex h-dvh flex-col bg-black text-white">
      <div className="flex h-14 items-center justify-end px-4" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        {index < LAST && (
          <button type="button" onClick={() => scrollTo(LAST)} className="h-11 px-2 text-[17px] font-medium text-[#0A84FF]">
            Saltar
          </button>
        )}
      </div>
      <div
        ref={scroller}
        className="snap-row flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto"
        onScroll={(event) => {
          const el = event.currentTarget;
          if (el.clientWidth === 0) return;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {ONBOARDING.map((slide) => {
          const Icon = ICONS[slide.icon];
          const broken = failed[slide.src];
          return (
            <section key={slide.src} className="flex w-full shrink-0 snap-center flex-col px-6">
              <div className="flex h-[55%] items-center justify-center">
                <div className="aspect-[9/16] h-full max-h-full overflow-hidden rounded-[28px] shadow-glass">
                  {broken ? (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#1c1c1e] to-[#0A84FF]/25">
                      <Icon size={64} strokeWidth={1.25} />
                    </div>
                  ) : (
                    <img
                      src={slide.src}
                      alt=""
                      className="h-full w-full object-cover"
                      onError={() => setFailed((current) => ({ ...current, [slide.src]: true }))}
                    />
                  )}
                </div>
              </div>
              <h2 className="mt-8 text-[34px] font-semibold leading-[1.08] tracking-[-0.022em]">{slide.title}</h2>
              <p className="mt-3 max-w-[28rem] text-[17px] leading-snug text-secondary">{slide.subtitle}</p>
            </section>
          );
        })}
        <section className="flex w-full shrink-0 snap-center flex-col justify-end px-6 pb-6">
          <Logo size={64} />
          <h1 className="mt-6 text-[34px] font-semibold leading-[1.08] tracking-[-0.022em]">Bienvenido a Fisura</h1>
          <div className="mt-8 flex flex-col gap-3">
            <Link to="/cuenta?tab=registro" className="inline-flex h-[52px] w-full items-center justify-center rounded-full bg-[#0A84FF] text-[17px] font-semibold active:scale-[0.97]">
              Crear cuenta
            </Link>
            <Link to="/cuenta?tab=login" className="inline-flex h-[52px] w-full items-center justify-center rounded-full bg-[#2c2c2e] text-[17px] font-semibold active:scale-[0.97]">
              Iniciar sesión
            </Link>
            <Button variant="text" disabled={busy} onClick={() => void enterAnon()}>
              {busy ? 'Entrando…' : 'Continuar sin cuenta'}
            </Button>
            <p className="-mt-1 text-center text-[13px] tracking-[0.01em] text-secondary">Tus reportes serán anónimos.</p>
          </div>
          {replay && (
            <Button variant="secondary" className="mt-3" onClick={() => (session ? navigate('/') : navigate(-1))}>
              Volver
            </Button>
          )}
          <Link to="/autoridad/login" className="mt-6 mb-2 block text-center text-[13px] text-secondary">
            ¿Eres autoridad? Ingresa aquí
          </Link>
        </section>
      </div>
      <div className="flex flex-col items-center gap-4 px-6 pb-[max(16px,env(safe-area-inset-bottom))] pt-2">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: LAST + 1 }, (_, dot) => (
            <span key={dot} className={`h-2 rounded-full transition-all duration-300 ${dot === index ? 'w-6 bg-white' : 'w-2 bg-white/30'}`} />
          ))}
        </div>
        {index < LAST && (
          <Button onClick={() => scrollTo(index + 1)}>Siguiente</Button>
        )}
      </div>
    </div>
  );
}
