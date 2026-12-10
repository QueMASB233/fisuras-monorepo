import { ChevronLeft, MapPin, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CategoryChips } from '../components/report/CategoryChips';
import { PhotoCapture } from '../components/report/PhotoCapture';
import { UrgencyPicker } from '../components/report/UrgencyPicker';
import { Button } from '../components/ui/Button';
import { EmergencyBanner } from '../components/ui/EmergencyBanner';
import { useToast } from '../components/ui/Toast';
import { useProfile } from '../hooks/useProfile';
import { useSession } from '../hooks/useSession';
import { categoryLabel } from '../lib/constants';
import { haptic, reportErrorMessage } from '../lib/format';
import { getCurrentPosition, inEcuador, reverseGeocode, type Coords } from '../lib/geo';
import { compressImage } from '../lib/image';
import { supabase } from '../lib/supabase';
import type { CategoryId, PropertyType } from '../types/db';

type LocState = 'loading' | 'ready' | 'denied' | 'outside';

export function ReportPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAnonymous } = useSession();
  const { profile } = useProfile();
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locState, setLocState] = useState<LocState>('loading');
  const [province, setProvince] = useState<string | null>(null);
  const [canton, setCanton] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [propertyType, setPropertyType] = useState<PropertyType>('publico');
  const [urgency, setUrgency] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    void refreshLocation();
  }, []);

  useEffect(() => {
    if (titleTouched || !category) return;
    const label = categoryLabel(category);
    setTitle(canton ? `${label} en ${canton}` : label);
  }, [category, canton, titleTouched]);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => navigate('/', { state: { flyTo: done } }), 1400);
    return () => window.clearTimeout(timer);
  }, [done, navigate]);

  async function refreshLocation() {
    setLocState('loading');
    try {
      const position = await getCurrentPosition();
      const next = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      };
      setCoords(next);
      if (!inEcuador(next.lat, next.lng)) {
        setLocState('outside');
        return;
      }
      setLocState('ready');
      const place = await reverseGeocode(next.lat, next.lng);
      setProvince(place.province);
      setCanton(place.canton);
      setAddress(place.address);
    } catch {
      setCoords(null);
      setLocState('denied');
    }
  }

  async function submit() {
    if (!user || !coords || !category || !urgency) return;
    const cleanTitle = title.trim();
    if (cleanTitle.length < 3 || files.length < 1) return;
    if (!inEcuador(coords.lat, coords.lng)) {
      toast('La ubicación está fuera de Ecuador');
      return;
    }
    setSending(true);
    setProgress(8);
    const reportId = crypto.randomUUID();
    try {
      const urls: string[] = [];
      for (let index = 0; index < files.length; index += 1) {
        const compressed = await compressImage(files[index]);
        const path = `${user.id}/${reportId}/${index}.jpg`;
        const { error } = await supabase.storage.from('report-photos').upload(path, compressed, {
          contentType: 'image/jpeg',
          upsert: false,
        });
        if (error) throw new Error('No se pudo subir la foto');
        urls.push(supabase.storage.from('report-photos').getPublicUrl(path).data.publicUrl);
        setProgress(10 + ((index + 1) / files.length) * 70);
      }
      const reporter = isAnonymous ? null : profile?.display_name || user.email?.split('@')[0] || null;
      const { error } = await supabase.from('reports').insert({
        id: reportId,
        user_id: user.id,
        title: cleanTitle.slice(0, 120),
        description: description.trim() ? description.trim().slice(0, 1000) : null,
        category,
        property_type: propertyType,
        urgency,
        status: 'abierto',
        lat: coords.lat,
        lng: coords.lng,
        province,
        canton,
        address_hint: address,
        reporter_name: reporter,
        photo_urls: urls,
        confirmations_count: 0,
        resolution_photo_url: null,
      });
      if (error) throw new Error(error.message);
      setProgress(100);
      haptic();
      setDone({ lat: coords.lat, lng: coords.lng });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo publicar el reporte';
      toast(reportErrorMessage(message));
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="flex min-h-dvh flex-col bg-black text-white">
        <EmergencyBanner />
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#0A84FF]">
            <MapPin size={32} strokeWidth={1.75} />
          </div>
          <h1 className="mt-6 text-[34px] font-semibold leading-[1.08] tracking-[-0.022em]">Tu reporte ya está en el mapa</h1>
          <p className="mt-3 text-[17px] text-secondary">Gracias por avisar. Otras personas pueden confirmarlo.</p>
        </div>
      </div>
    );
  }

  const canNext =
    (step === 0 && files.length >= 1) ||
    (step === 1 && locState === 'ready' && coords && inEcuador(coords.lat, coords.lng)) ||
    (step === 2 && Boolean(category && urgency && title.trim().length >= 3 && locState === 'ready'));

  return (
    <div className="min-h-dvh bg-black pb-36 text-white">
      <div className="sticky top-0 z-20">
        <EmergencyBanner />
        <header className="glass px-4 pb-3" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))' }}>
          <button
            type="button"
            onClick={() => (step === 0 ? navigate('/') : setStep((value) => value - 1))}
            className="inline-flex h-11 items-center gap-1 text-[17px] text-[#0A84FF]"
          >
            <ChevronLeft size={22} strokeWidth={1.75} />
            Atrás
          </button>
          <h1 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.022em]">Reportar daño</h1>
          <p className="mt-1 text-[13px] tracking-[0.01em] text-secondary">Paso {step + 1} de 3</p>
        </header>
      </div>
      <div className="px-5 pt-6">
        {step === 0 && <PhotoCapture files={files} onChange={setFiles} />}
        {step === 1 && (
          <div className="rounded-[20px] bg-[#1c1c1e] p-4">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 shrink-0 text-[#0A84FF]" size={22} strokeWidth={1.75} />
              <div>
                {locState === 'loading' && <p className="text-[17px]">Buscando tu ubicación…</p>}
                {locState === 'ready' && coords && (
                  <>
                    <p className="text-[17px] font-semibold">
                      {[canton, province].filter(Boolean).join(', ') || 'Ubicación lista'}
                    </p>
                    <p className="mt-1 text-[13px] text-secondary">Precisión ±{Math.round(coords.accuracy)} m</p>
                  </>
                )}
                {locState === 'outside' && (
                  <p className="text-[17px]">Esta ubicación está fuera de Ecuador. Acércate al sitio para reportar.</p>
                )}
                {locState === 'denied' && (
                  <>
                    <p className="text-[17px] font-semibold">Activa la ubicación para reportar</p>
                    <p className="mt-2 text-[15px] text-secondary">
                      En el navegador, permite el acceso a tu ubicación y toca Actualizar ubicación.
                    </p>
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refreshLocation()}
              className="mt-4 inline-flex h-11 items-center gap-2 text-[17px] font-medium text-[#0A84FF]"
            >
              <RefreshCw size={18} strokeWidth={1.75} />
              Actualizar ubicación
            </button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-[13px] font-medium tracking-[0.01em] text-secondary">Categoría</p>
              <CategoryChips value={category} onChange={setCategory} />
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium tracking-[0.01em] text-secondary">Tipo</p>
              <div className="grid grid-cols-2 gap-2 rounded-full bg-[#2c2c2e] p-1">
                {(['publico', 'privado'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPropertyType(item)}
                    className={`h-11 rounded-full text-[15px] font-semibold ${propertyType === item ? 'bg-[#636366]' : 'text-secondary'}`}
                  >
                    {item === 'publico' ? 'Público' : 'Privado'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium tracking-[0.01em] text-secondary">Urgencia</p>
              <UrgencyPicker value={urgency} onChange={setUrgency} />
            </div>
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium tracking-[0.01em] text-secondary">Título</span>
              <input
                className="field"
                value={title}
                maxLength={120}
                onChange={(event) => {
                  setTitleTouched(true);
                  setTitle(event.target.value);
                }}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium tracking-[0.01em] text-secondary">Descripción, opcional</span>
              <textarea className="field" value={description} maxLength={1000} onChange={(event) => setDescription(event.target.value)} />
            </label>
          </div>
        )}
      </div>
      <div
        className="glass fixed inset-x-0 bottom-0 z-20 px-5 pt-3"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        {sending && (
          <div className="mb-3 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-[#0A84FF] transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
        <Button disabled={!canNext || sending} onClick={() => (step < 2 ? setStep((value) => value + 1) : void submit())}>
          {sending ? 'Enviando…' : step < 2 ? 'Siguiente' : 'Enviar reporte'}
        </Button>
      </div>
    </div>
  );
}
