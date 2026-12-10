import { useState } from 'react';
import { PhotoCapture } from '../report/PhotoCapture';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';

export function ResolveDialog({
  open,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (file: File, note: string) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState('');
  return (
    <Sheet
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Resolver con evidencia</h2>
      <p className="mt-1 text-[15px] text-secondary">La foto del después es obligatoria.</p>
      <div className="mt-4">
        <PhotoCapture files={files.slice(0, 1)} onChange={(next) => setFiles(next.slice(0, 1))} />
      </div>
      <textarea
        className="field mt-4"
        placeholder="Qué se hizo"
        value={note}
        maxLength={1000}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className="mt-4">
        <Button disabled={busy || files.length === 0 || note.trim().length < 3} onClick={() => onSubmit(files[0], note.trim())}>
          {busy ? 'Guardando…' : 'Marcar resuelto'}
        </Button>
      </div>
    </Sheet>
  );
}
