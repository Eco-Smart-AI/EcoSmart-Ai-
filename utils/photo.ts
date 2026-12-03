import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/utils/auth';
import type { Result } from '@/utils/pickups';

export interface PickedPhoto {
  blob: Blob;
  previewUrl: string;
  type: string;
}

/** Open the phone camera (front or back) or the photo picker, from the browser. */
export function pickPhoto(opts: { camera?: 'user' | 'environment'; allowPdf?: boolean } = {}): Promise<PickedPhoto | null> {
  return new Promise((resolve) => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return resolve(null);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = opts.allowPdf ? 'image/*,application/pdf' : 'image/*';
    if (opts.camera) input.setAttribute('capture', opts.camera);
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      if (f.type === 'application/pdf') {
        return resolve({ blob: f, previewUrl: '', type: f.type });
      }
      const small = await shrink(f).catch(() => null);
      const blob = small || f;
      resolve({ blob, previewUrl: URL.createObjectURL(blob), type: blob.type || 'image/jpeg' });
    };
    input.click();
  });
}

/** Phone photos are big; send at most 1600px wide JPEG. */
function shrink(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const max = 1600;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(null);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => resolve(null);
    img.src = URL.createObjectURL(file);
  });
}

/** Upload into the private verification folder: verification/<user id>/<name>. */
export async function uploadVerificationPhoto(name: string, photo: PickedPhoto): Promise<Result<string>> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, message: 'Please sign in again.' };
  const ext = photo.type === 'application/pdf' ? 'pdf' : 'jpg';
  const path = `${u.user.id}/${name}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('verification')
    .upload(path, photo.blob, { contentType: photo.type || 'image/jpeg', upsert: false });
  if (error) return { ok: false, message: friendlyError(error) };
  return { ok: true, data: path };
}
