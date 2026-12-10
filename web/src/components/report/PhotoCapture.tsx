import { ImagePlus, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';

export function PhotoCapture({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);

  useEffect(() => {
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [previews]);

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          const next = [...files, ...picked].slice(0, 3);
          onChange(next);
          event.target.value = '';
        }}
      />
      <div className="grid grid-cols-3 gap-3">
        {previews.map((src, index) => (
          <div key={src} className="relative aspect-square overflow-hidden rounded-[20px] bg-[#1c1c1e]">
            <img src={src} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label="Quitar foto"
              onClick={() => onChange(files.filter((_, i) => i !== index))}
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
        {files.length < 3 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-[20px] bg-[#1c1c1e] text-secondary transition-transform duration-150 active:scale-[0.97]"
          >
            <ImagePlus size={28} strokeWidth={1.75} />
            <span className="text-[13px]">Foto</span>
          </button>
        )}
      </div>
      <p className="mt-3 text-[13px] tracking-[0.01em] text-secondary">De 1 a 3 fotos. La primera se ve en el mapa.</p>
    </div>
  );
}
