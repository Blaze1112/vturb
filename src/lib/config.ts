export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
export const BUCKET = "vsl-videos";
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export function publicUrl(path: string | null | undefined) {
  if (!path) return undefined;
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}
