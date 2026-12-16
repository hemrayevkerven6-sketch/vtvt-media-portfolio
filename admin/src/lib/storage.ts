import { supabase } from './supabase';

export const PRIVATE_BUCKET = 'note-media';
export const PUBLIC_BUCKET = 'public-media';

function extension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/gif') return 'gif';
  return 'jpg';
}

export const PRIVATE_PREFIX = 'note-media:';

export function isPrivateCover(url?: string | null): boolean {
  return Boolean(url && url.startsWith(PRIVATE_PREFIX));
}

export function coverPath(url: string): string {
  return url.slice(PRIVATE_PREFIX.length);
}

export async function resolveCoverUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  if (isPrivateCover(url)) return signedUrl(coverPath(url));
  return url;
}

export async function uploadImage(file: File, userId: string, noteId: string) {
  const path = `${userId}/${noteId}/${crypto.randomUUID()}.${extension(file)}`;
  const { error } = await supabase.storage.from(PRIVATE_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  return { path, url: await signedUrl(path) };
}

export async function signedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(PRIVATE_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24 * 7);
  if (error) throw error;
  return data.signedUrl;
}

export async function copyToPublic(path: string, userId: string, noteId: string): Promise<string> {
  const fileName = path.split('/').pop();
  if (!fileName) throw new Error('Invalid media path');
  const publicPath = `${userId}/${noteId}/${fileName}`;

  const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).download(path);
  if (error) throw error;

  const { error: uploadError } = await supabase.storage
    .from(PUBLIC_BUCKET)
    .upload(publicPath, data, { upsert: true, contentType: data.type || 'image/jpeg' });
  if (uploadError) throw uploadError;

  return supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(publicPath).data.publicUrl;
}

/** Re-sign private images so the editor always shows fresh URLs. */
export async function refreshPrivateImages(html: string): Promise<string> {
  if (!html.includes('data-path')) return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const images = Array.from(doc.querySelectorAll('img[data-path]'));
  await Promise.all(
    images.map(async (image) => {
      const path = image.getAttribute('data-path');
      if (!path) return;
      try {
        image.setAttribute('src', await signedUrl(path));
      } catch {
        /* keep the existing src if signing fails */
      }
    }),
  );
  return doc.body.innerHTML;
}

/** Copy every private image to the public bucket and rewrite the HTML. */
export async function publishNoteImages(
  html: string,
  userId: string,
  noteId: string,
): Promise<{ html: string; copied: number }> {
  if (!html.includes('data-path')) return { html, copied: 0 };
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const images = Array.from(doc.querySelectorAll('img[data-path]'));
  let copied = 0;
  for (const image of images) {
    const path = image.getAttribute('data-path');
    if (!path) continue;
    const url = await copyToPublic(path, userId, noteId);
    image.setAttribute('src', url);
    copied += 1;
  }
  return { html: doc.body.innerHTML, copied };
}

export async function uploadPublic(file: File, userId: string, folder = 'covers'): Promise<string> {
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${extension(file)}`;
  const { error } = await supabase.storage.from(PUBLIC_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(path).data.publicUrl;
}
