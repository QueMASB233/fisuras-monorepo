import { ArrowDown, ArrowRight, Camera, Eye, MapPinned, Phone, ShieldCheck, Timer, TriangleAlert, Users } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import { useSession } from '../hooks/useSession';
import { ONBOARDING } from '../lib/onboarding';
import { supabase } from '../lib/supabase';

interface Totals {
  active: number;
  critical: number;
  resolved: number;
}

async function fetchLandingTotals(): Promise<Totals> {
  const base = () => supabase.from('reports').select('id', { count: 'exact', head: true });
  const [active, critical, resolved] = await Promise.all([
    base().neq('status', 'resuelto'),
    base().neq('status', 'resuelto').gte('urgency', 4),
    base().eq('status', 'resuelto'),
  ]);
  if (active.error) throw active.error;
  return { active: active.count ?? 0, critical: critical.count ?? 0, resolved: resolved.count ?? 0 };
}

function useCountUp(target: number, run: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 1100);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, run]);
  return value;
}

function useReveal() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add('reveal-on');
    const targets = Array.from(el.querySelectorAll<HTMLElement>('[data-reveal]'));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);
  return root;
}

function Stat({ value, label, tone }: { value: number; label: string; tone?: string }) {
  return (
    <div>
      <div className="text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[44px]" style={{ color: tone }}>
        {value.toLocaleString('es-EC')}
      </div>
      <div className="mt-2 text-[13px] font-medium tracking-[0.01em] text-white/65">{label}</div>
    </div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#0A84FF]">{children}</p>;
}

function SquarePhoto({ src, caption, label, delay = 0 }: { src: string; caption?: string; label?: ReactNode; delay?: number }) {
  return (
    <figure data-reveal style={{ transitionDelay: `${delay}ms` }}>
      <div className="relative aspect-square overflow-hidden rounded-[28px] bg-[#1c1c1e] ring-1 ring-white/10">
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
        {label && <div className="absolute left-4 top-4">{label}</div>}
      </div>
      {caption && <figcaption className="mt-3 text-[13px] text-white/55">{caption}</figcaption>}
    </figure>
  );
}

const STEP_ICONS = [MapPinned, Camera, Eye, Users, ShieldCheck];

export function LandingPage() {
  const { session, isAnonymous } = useSession();
  const root = useReveal();
  const [totals, setTotals] = useState<Totals | null>(null);
  const active = useCountUp(totals?.active ?? 0, Boolean(totals));
  const critical = useCountUp(totals?.critical ?? 0, Boolean(totals));
  const resolved = useCountUp(totals?.resolved ?? 0, Boolean(totals));
  const primaryTo = session ? '/' : '/bienvenida';
  const primaryLabel = session ? 'Abrir el mapa' : 'Empezar';

  useEffect(() => {
    let alive = true;
    fetchLandingTotals()
      .then((next) => alive && setTotals(next))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div ref={root} className="min-h-dvh bg-black text-white">
      <nav
        className="fixed inset-x-0 top-0 z-40 px-4"
        style={{ paddingTop: 'max(10px, env(safe-area-inset-top))' }}
      >
        <div className="glass mx-auto flex h-14 max-w-6xl items-center gap-3 rounded-full pl-2 pr-1.5">
          <Logo size={36} />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">Fisura</span>
          <div className="ml-auto flex items-center gap-1">
            {!session || isAnonymous ? (
              <Link to="/cuenta?tab=login" className="hidden h-11 items-center rounded-full px-4 text-[15px] font-medium text-white/80 min-[390px]:flex">
                Iniciar sesión
              </Link>
            ) : null}
            <Link
              to={primaryTo}
              className="flex h-11 items-center rounded-full bg-white px-5 text-[15px] font-semibold text-black transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              {primaryLabel}
            </Link>
          </div>
        </div>
      </nav>

      <header className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden">
        <img src="/landing/hero.jpg" alt="" className="hero-drift absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/30 to-black" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_100%,rgba(10,132,255,0.22),transparent_60%)]" />

        <div
          className="relative mx-auto w-full max-w-6xl px-6"
          style={{ paddingTop: 'calc(env(safe-area-inset-top) + 120px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 40px)' }}
        >
          <div className="hero-in inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 backdrop-blur-xl">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF453A] opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF453A]" />
            </span>
            <span className="text-[13px] font-semibold tracking-[0.02em]">San Vicente, Manabí · En vivo</span>
          </div>
          <h1 className="hero-in hero-delay-1 mt-6 max-w-[14ch] text-[48px] font-semibold leading-[0.98] tracking-[-0.04em] sm:text-[72px] lg:text-[96px]">
            Las grietas avisan antes del colapso.
          </h1>
          <p className="hero-in hero-delay-2 mt-6 max-w-[34rem] text-[19px] leading-[1.4] text-white/75 sm:text-[21px]">
            Fisura junta los reportes de la gente en un mapa de riesgo de Ecuador, para que la autoridad llegue primero a donde más se necesita.
          </p>
          <div className="hero-in hero-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              to={primaryTo}
              className="inline-flex h-[56px] items-center justify-center gap-2 rounded-full bg-[#0A84FF] px-8 text-[17px] font-semibold transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              {primaryLabel}
              <ArrowRight size={20} strokeWidth={2} />
            </Link>
            <a
              href="#como-funciona"
              className="glass inline-flex h-[56px] items-center justify-center gap-2 rounded-full px-8 text-[17px] font-semibold transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              Cómo funciona
              <ArrowDown size={20} strokeWidth={2} />
            </a>
          </div>

          <div className="hero-in hero-delay-4 mt-12 grid max-w-xl grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <Stat value={active} label="Reportes activos" />
            <Stat value={critical} label="Críticos" tone="#FF453A" />
            <Stat value={resolved} label="Resueltos" tone="#30D158" />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <div data-reveal className="max-w-3xl">
          <Eyebrow>El problema</Eyebrow>
          <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
            Después de las lluvias, el daño está en las calles. No en un mapa.
          </h2>
          <p className="mt-6 max-w-2xl text-[19px] leading-[1.5] text-white/65">
            Columnas fisuradas, muros inclinados y vías socavadas se ven días antes de caer. Quien las ve no tiene a quién avisar, y quien
            decide no sabe por dónde empezar.
          </p>
        </div>
        <div className="mt-14 grid gap-5 sm:grid-cols-3">
          <SquarePhoto src="/demo/dano-3.jpg" caption="Fachada agrietada · Pedernales, Manabí" />
          <SquarePhoto src="/demo/dano-4.jpg" caption="Losa colapsada · El Carmen, Manabí" delay={90} />
          <SquarePhoto src="/landing/via.jpg" caption="Deslizamiento sobre la vía · El Carmen, Manabí" delay={180} />
        </div>
        <p className="mt-4 text-[13px] text-white/40">Fotos reales del terremoto de 2016 en Manabí.</p>
      </section>

      <section id="como-funciona" className="scroll-mt-20 border-t border-white/10 bg-[#0a0a0b]">
        <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <div data-reveal className="max-w-3xl">
            <Eyebrow>Cómo funciona</Eyebrow>
            <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
              Del celular de un vecino a la cuadrilla en la calle.
            </h2>
          </div>
          <ol className="mt-16 grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
            {ONBOARDING.map((slide, step) => {
              const Icon = STEP_ICONS[step] ?? MapPinned;
              return (
                <li key={slide.src} data-reveal>
                  <div className="relative aspect-square overflow-hidden rounded-[32px] bg-[#1c1c1e] ring-1 ring-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                    <img src={slide.src} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="mt-6 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A84FF]/15 text-[#0A84FF]">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-white/50">
                      Paso {String(step + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[26px] font-semibold leading-[1.1] tracking-[-0.025em]">{slide.title}</h3>
                  <p className="mt-3 text-[17px] leading-[1.5] text-white/65">{slide.subtitle}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div data-reveal>
            <Eyebrow>Prioridad</Eyebrow>
            <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[52px]">Cada reporte pesa lo que debe.</h2>
            <p className="mt-6 text-[19px] leading-[1.5] text-white/65">
              El riesgo de una zona sube con la urgencia y con cada persona que confirma el daño, y baja con el tiempo si nadie lo vuelve a ver.
              Un caso resuelto deja de pesar.
            </p>
          </div>
          <div data-reveal className="grid gap-3">
            {[
              { icon: TriangleAlert, title: 'Urgencia', text: 'De 1, leve, a 5, crítico.', tone: '#FF453A' },
              { icon: Users, title: 'Confirmaciones', text: 'Cada “yo también lo vi” suma, con rendimiento decreciente.', tone: '#0A84FF' },
              { icon: Timer, title: 'Tiempo', text: 'El peso se reduce a la mitad cada 7 días.', tone: '#FF9F0A' },
            ].map(({ icon: Icon, title, text, tone }) => (
              <div key={title} className="flex items-start gap-4 rounded-[24px] bg-[#1c1c1e] p-5 ring-1 ring-white/5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${tone}22`, color: tone }}>
                  <Icon size={22} strokeWidth={1.75} />
                </span>
                <div>
                  <div className="text-[17px] font-semibold">{title}</div>
                  <div className="mt-1 text-[15px] leading-snug text-white/60">{text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#0a0a0b]">
        <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <div data-reveal className="max-w-3xl">
            <Eyebrow>Rendición de cuentas</Eyebrow>
            <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[52px]">
              Ningún caso se cierra sin la foto del después.
            </h2>
            <p className="mt-6 max-w-2xl text-[19px] leading-[1.5] text-white/65">
              La autoridad resuelve con evidencia. Cualquiera puede ver el antes y el después en el mismo reporte.
            </p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2">
            <SquarePhoto
              src="/demo/dano-2.jpg"
              caption="Vivienda colapsada · Manabí"
              label={<span className="glass rounded-full px-3 py-1.5 text-[13px] font-semibold">Antes</span>}
            />
            <SquarePhoto
              src="/landing/reconstruccion.jpg"
              caption="Reconstrucción · Pedernales, Manabí"
              delay={120}
              label={<span className="rounded-full bg-[#30D158] px-3 py-1.5 text-[13px] font-semibold text-black">Después · Evidencia</span>}
            />
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(10,132,255,0.28),transparent_65%)]" />
        <div className="relative mx-auto max-w-6xl px-6 py-28 text-center sm:py-40">
          <div data-reveal>
            <Logo size={64} />
            <h2 className="mx-auto mt-8 max-w-[16ch] text-[44px] font-semibold leading-[1] tracking-[-0.04em] sm:text-[72px]">
              Si lo viste, repórtalo.
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-[19px] leading-[1.5] text-white/65">
              Sin registro, desde el celular, en menos de un minuto. También puedes crear una cuenta para seguir tus reportes.
            </p>
            <div className="mx-auto mt-10 flex max-w-md flex-col gap-3">
              <Link
                to={primaryTo}
                className="inline-flex h-[56px] items-center justify-center gap-2 rounded-full bg-[#0A84FF] px-8 text-[17px] font-semibold transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                {primaryLabel}
                <ArrowRight size={20} strokeWidth={2} />
              </Link>
              <Link to="/autoridad/login" className="inline-flex h-11 items-center justify-center text-[15px] font-medium text-white/60">
                ¿Eres autoridad? Ingresa al panel
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-6 py-10" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 40px)' }}>
          <a
            href="tel:911"
            className="flex items-center gap-3 rounded-[20px] border border-[#FF9F0A]/30 bg-[#FF9F0A]/10 px-5 py-4 text-[15px] transition-transform duration-150 ease-out active:scale-[0.99]"
          >
            <Phone size={20} strokeWidth={1.75} className="shrink-0 text-[#FF9F0A]" />
            <span>
              ¿Hay personas en peligro? <span className="font-semibold text-[#FF9F0A]">Llama al ECU 911.</span> Fisura no reemplaza una emergencia.
            </span>
          </a>
          <div className="mt-8 flex flex-col gap-2 text-[13px] leading-relaxed text-white/40">
            <div className="flex items-center gap-2 text-white/70">
              <Logo size={20} />
              <span className="font-semibold">Fisura</span>
            </div>
            <p>
              Fotos de daños: Agencia de Noticias ANDES (CC BY-SA 2.0) y LocoWiki (CC BY-SA 4.0), vía Wikimedia Commons. Capturas de la app:
              ilustrativas.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
