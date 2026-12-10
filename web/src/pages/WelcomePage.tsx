import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { useToast } from '../components/ui/Toast';
import { useSession } from '../hooks/useSession';
import { haptic, readFlag, writeFlag } from '../lib/format';
import { ONBOARDING } from '../lib/onboarding';

const CTA = ONBOARDING.length;
const FRAME = 'w-full max-w-[min(30rem,46dvh)]';

export function WelcomePage() {
  const [params] = useSearchParams();
  const replay = params.get('replay') === '1';
  const start = !replay && readFlag('fisura_onboarded') === '1' ? CTA : 0;
  const [index, setIndex] = useState(start);
  const scroller = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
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
    if (index === CTA) writeFlag('fisura_onboarded', '1');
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

  function leave() {
    if (session) navigate('/');
    else navigate('/inicio');
  }

  return (
    <div className="relative isolate h-dvh overflow-hidden bg-black text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {ONBOARDING.map((slide, step) => (
          <img
            key={slide.src}
            src={slide.src}
            alt=""
            className="ambient absolute inset-0 h-full w-full object-cover"
            style={{ opacity: step === Math.min(index, CTA - 1) ? (index === CTA ? 0.18 : 0.42) : 0 }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/55 to-black" />
      </div>

      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4"
        style={{ paddingTop: 'max(10px, env(safe-area-inset-top))' }}
      >
        <Link to="/inicio" className="glass pointer-events-auto flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5">
          <Logo size={32} />
          <span className="text-[15px] font-semibold tracking-[-0.02em]">Fisura</span>
        </Link>
        {index < CTA ? (
          <button type="button" onClick={() => scrollTo(CTA)} className="pointer-events-auto h-11 px-2 text-[17px] font-medium text-[#0A84FF]">
            Saltar
          </button>
        ) : (
          <button type="button" onClick={leave} className="pointer-events-auto h-11 px-2 text-[17px] font-medium text-[#0A84FF]">
            {replay && session ? 'Volver al mapa' : 'Volver'}
          </button>
        )}
      </header>

      <div
        ref={scroller}
        className="snap-row flex h-full snap-x snap-mandatory overflow-x-auto"
        onScroll={(event) => {
          const el = event.currentTarget;
          if (el.clientWidth === 0) return;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {ONBOARDING.map((slide, step) => (
          <section
            key={slide.src}
            aria-label={slide.title}
            className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-center px-6"
            style={{
              paddingTop: 'calc(env(safe-area-inset-top) + 72px)',
              paddingBottom: 'calc(env(safe-area-inset-bottom) + 132px)',
            }}
          >
            <div
              className={`${FRAME} relative aspect-square overflow-hidden rounded-[32px] bg-[#1c1c1e] ring-1 ring-white/15 shadow-[0_40px_100px_rgba(0,0,0,0.7)] transition-transform duration-500 ease-apple`}
              style={{ transform: step === index ? 'scale(1)' : 'scale(0.94)' }}
            >
              <img src={slide.src} alt="" className="h-full w-full object-cover" />
            </div>
            <div className={`${FRAME} mt-7`}>
              <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#0A84FF]">
                Paso {String(step + 1).padStart(2, '0')} de {String(CTA).padStart(2, '0')}
              </p>
              <h1 className="mt-2 text-[30px] font-semibold leading-[1.05] tracking-[-0.03em]">{slide.title}</h1>
              <p className="mt-2.5 text-[17px] leading-snug text-white/70">{slide.subtitle}</p>
            </div>
          </section>
        ))}

        <section
          className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-end px-6"
          style={{ paddingTop: 'calc(env(safe-area-inset-top) + 72px)', paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
        >
          <div className="w-full max-w-[30rem]">
            <div className="mb-8 grid grid-cols-5 gap-2">
              {ONBOARDING.map((slide) => (
                <div key={slide.src} className="aspect-square overflow-hidden rounded-[16px] ring-1 ring-white/10">
                  <img src={slide.src} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
            <h1 className="text-[40px] font-semibold leading-[1.02] tracking-[-0.035em]">El mapa ya está listo.</h1>
            <p className="mt-3 text-[17px] leading-snug text-secondary">
              Entra para ver los daños, confirmar los que tú también viste o reportar uno nuevo.
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <Link
                to="/cuenta?tab=registro"
                className="inline-flex h-[52px] w-full items-center justify-center rounded-full bg-[#0A84FF] text-[17px] font-semibold transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Crear cuenta
              </Link>
              <Link
                to="/cuenta?tab=login"
                className="inline-flex h-[52px] w-full items-center justify-center rounded-full bg-[#2c2c2e] text-[17px] font-semibold transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Iniciar sesión
              </Link>
              <Button variant="text" disabled={busy} onClick={() => void enterAnon()}>
                {busy ? 'Entrando…' : 'Continuar sin cuenta'}
              </Button>
              <p className="-mt-1 text-center text-[13px] text-secondary">Tus reportes serán anónimos.</p>
            </div>
            <Link to="/autoridad/login" className="mb-2 mt-6 block text-center text-[13px] text-secondary">
              ¿Eres autoridad? Ingresa aquí
            </Link>
          </div>
        </section>
      </div>

      {index < CTA && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-6" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
          <div className="w-full max-w-[30rem]">
            <div className="mb-4 flex items-center justify-center gap-1.5">
              {Array.from({ length: CTA + 1 }, (_, dot) => (
                <button
                  key={dot}
                  type="button"
                  aria-label={`Ir al paso ${dot + 1}`}
                  onClick={() => scrollTo(dot)}
                  className="flex h-6 items-center px-0.5"
                >
                  <span className={`block h-2 rounded-full transition-all duration-300 ease-apple ${dot === index ? 'w-6 bg-white' : 'w-2 bg-white/35'}`} />
                </button>
              ))}
            </div>
            <Button onClick={() => scrollTo(index + 1)}>{index === CTA - 1 ? 'Empezar' : 'Siguiente'}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
