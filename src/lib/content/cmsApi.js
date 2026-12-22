import { supabase, isSupabaseConfigured } from '../supabase.js';

const CMS_BUCKET = 'cms-media';

/**
 * The home.events section row (Upcoming Events tab). Along with
 * the site popup and closed days rows below, the only page_sections content
 * still read at runtime; all other page copy is static.
 */
export async function fetchHomeEventsSection({ preview = false } = {}) {
  if (!supabase) return null;
  let query = supabase
    .from('page_sections')
    .select('*')
    .eq('page_key', 'home')
    .eq('section_key', 'events');
  if (!preview) query = query.eq('status', 'published');
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data ?? null;
}

/**
 * The site popup row (Site Popup tab). Returns the published payload, or
 * `undefined` when there is no published row, so the caller can tell
 * "never configured" apart from a stored payload.
 */
export async function fetchSitePopup() {
  if (!supabase) return undefined;
  const { data, error } = await supabase
    .from('page_sections')
    .select('payload')
    .eq('page_key', 'site')
    .eq('section_key', 'popup')
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  return data?.payload ?? undefined;
}

export const CLOSURES_PAGE_KEY = 'tickets';
export const CLOSURES_SECTION_KEY = 'closures';

/** Free text listing upcoming closed days (Closed Days tab); '' when unset. */
export async function fetchClosureNotice() {
  if (!supabase) return '';
  const { data, error } = await supabase
    .from('page_sections')
    .select('payload')
    .eq('page_key', CLOSURES_PAGE_KEY)
    .eq('section_key', CLOSURES_SECTION_KEY)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  return data?.payload?.text ?? '';
}

export async function fetchPublishedContent(type, { pageKey } = {}) {
  if (!supabase) return [];
  let query = supabase
    .from('content_entries')
    .select('*')
    .eq('status', 'published')
    .order('sort_order', { ascending: true })
    .order('published_at', { ascending: false });
  if (type) query = query.eq('content_type', type);
  if (pageKey) query = query.eq('page_key', pageKey);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function fetchContentBySlug(slug) {
  if (!supabase) return null;
  const { data, error } = await supabase.from('content_entries').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * A CMS-built page by slug. Staff pass `preview` to see drafts; RLS is what
 * actually enforces it, the filter just keeps the public query honest.
 */
export async function fetchCustomPageBySlug(slug, { preview = false } = {}) {
  if (!supabase || !slug) return null;
  let query = supabase.from('custom_pages').select('*').eq('slug', slug);
  if (!preview) query = query.eq('status', 'published');
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data ?? null;
}

/** Published pages only — used by the Learn more target picker. */
export async function fetchPublishedCustomPages() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('custom_pages')
    .select('id, slug, title, status')
    .eq('status', 'published')
    .order('title');
  if (error) throw error;
  return data ?? [];
}

export async function fetchCurriculumModules() {
  if (!supabase) return [];
  const { data: modules, error } = await supabase
    .from('curriculum_modules')
    .select('*, curriculum_checkpoints(*)')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw error;
  return (modules ?? []).map((m) => ({
    ...m,
    curriculum_checkpoints: (m.curriculum_checkpoints ?? []).sort((a, b) => a.sort_order - b.sort_order),
  }));
}

export async function fetchCurriculumModule(slug) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('curriculum_modules')
    .select('*, curriculum_checkpoints(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...data,
    curriculum_checkpoints: (data.curriculum_checkpoints ?? []).sort((a, b) => a.sort_order - b.sort_order),
  };
}

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const AUDIO_MAX_BYTES = 25 * 1024 * 1024;
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;

/**
 * Upload a file to cms-media and record it in media_assets.
 * @param {File} file
 * @param {string} altText
 * @param {{ acceptPrefix?: string, maxBytes?: number, kindLabel?: string }} [options]
 */
export async function uploadCmsMedia(file, altText = '', options = {}) {
  if (!supabase || !isSupabaseConfigured) throw new Error('Supabase not configured');
  const acceptPrefix = options.acceptPrefix ?? 'image/';
  const maxBytes = options.maxBytes ?? IMAGE_MAX_BYTES;
  const kindLabel = options.kindLabel ?? 'file';

  if (!file?.type?.startsWith(acceptPrefix)) {
    throw new Error(`Only ${kindLabel} files are allowed`);
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`${kindLabel.charAt(0).toUpperCase() + kindLabel.slice(1)} must be under ${mb}MB`);
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error: uploadError } = await supabase.storage.from(CMS_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage.from(CMS_BUCKET).getPublicUrl(path);
  const publicUrl = urlData.publicUrl;

  const { data: { user } } = await supabase.auth.getUser();
  const { data: asset, error: assetError } = await supabase
    .from('media_assets')
    .insert({
      storage_path: path,
      public_url: publicUrl,
      alt_text: altText,
      mime_type: file.type,
      file_size: file.size,
      uploaded_by: user?.id ?? null,
    })
    .select('*')
    .single();
  if (assetError) throw assetError;
  return asset;
}

export async function uploadCmsImage(file, altText = '') {
  return uploadCmsMedia(file, altText, {
    acceptPrefix: 'image/',
    maxBytes: IMAGE_MAX_BYTES,
    kindLabel: 'image',
  });
}

export async function uploadCmsAudio(file, label = '') {
  return uploadCmsMedia(file, label, {
    acceptPrefix: 'audio/',
    maxBytes: AUDIO_MAX_BYTES,
    kindLabel: 'audio',
  });
}

export async function uploadCmsVideo(file, label = '') {
  return uploadCmsMedia(file, label, {
    acceptPrefix: 'video/',
    maxBytes: VIDEO_MAX_BYTES,
    kindLabel: 'video',
  });
}

export function getPublicMediaUrl(path) {
  if (!supabase || !path) return path;
  if (path.startsWith('http')) return path;
  const { data } = supabase.storage.from(CMS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
