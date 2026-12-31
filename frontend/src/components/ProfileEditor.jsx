import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Choose an image file.'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Choose an image smaller than 8 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected image could not be opened.'));
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 512 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('Image editing is unavailable in this browser.'));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const result = canvas.toDataURL('image/jpeg', 0.72);
        if (result.length > 350000) return reject(new Error('Choose a smaller image file.'));
        resolve(result);
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileEditor({ user, initials = 'T', onClose, onSave }) {
  const [name, setName] = useState(user?.name || '');
  const [avatarData, setAvatarData] = useState(user?.photoURL || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setAvatarData(user?.photoURL || '');
  }, [user]);

  async function chooseImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      setAvatarData(await resizeImage(file));
    } catch (imageError) {
      setError(imageError.message || 'Could not use that image.');
    }
    event.target.value = '';
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({ name, avatarData });
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Your profile could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4 py-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="profile-editor-title" className="w-full max-w-md rounded-3xl border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-6 shadow-2xl">
        <div className="flex items-center justify-between"><h2 id="profile-editor-title" className="font-serif text-2xl font-semibold">Edit profile</h2><button type="button" onClick={onClose} disabled={busy} aria-label="Close profile editor" className="grid size-9 place-items-center rounded-full hover:bg-[hsl(var(--accent))]"><X className="size-4" /></button></div>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-[hsl(var(--accent))] text-2xl font-semibold text-[hsl(var(--accent-foreground))]">{avatarData ? <img src={avatarData} alt="Profile preview" className="size-full object-cover" /> : initials || (name.trim().charAt(0).toUpperCase() || 'T')}</div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[hsl(var(--border))] px-3 py-2 text-sm font-semibold"><Camera className="size-4" /> Add picture<input type="file" accept="image/*" onChange={chooseImage} className="sr-only" /></label>
          </div>
          <label className="block text-sm font-medium">Name<input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[hsl(var(--input))] bg-transparent px-3" /></label>
          {error && <p role="alert" className="text-sm text-[hsl(var(--destructive))]">{error}</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-[hsl(var(--border))] px-4 py-2 text-sm font-semibold">Cancel</button><button type="submit" disabled={busy || !name.trim()} className="rounded-xl bg-[hsl(var(--primary))] px-4 py-2 text-sm font-semibold text-[hsl(var(--primary-foreground))] disabled:opacity-60">{busy ? 'Saving…' : 'Save changes'}</button></div>
        </form>
      </section>
    </div>
  );
}
