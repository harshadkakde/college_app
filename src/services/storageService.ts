import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';

export type StorageBucket =
  | 'notes'
  | 'syllabus'
  | 'notices'
  | 'assignments'
  | 'receipts'
  | 'profile-photos';

interface BucketPolicy {
  maxBytes: number;
  allowedMimes: string[];
}

const BUCKET_POLICIES: Record<StorageBucket, BucketPolicy> = {
  notes: {
    maxBytes: 25 * 1024 * 1024,
    allowedMimes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  syllabus: {
    maxBytes: 15 * 1024 * 1024,
    allowedMimes: ['application/pdf'],
  },
  notices: {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ['application/pdf', 'image/png', 'image/jpeg'],
  },
  assignments: {
    maxBytes: 25 * 1024 * 1024,
    allowedMimes: [
      'application/pdf',
      'application/zip',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  receipts: {
    maxBytes: 5 * 1024 * 1024,
    allowedMimes: ['application/pdf'],
  },
  'profile-photos': {
    maxBytes: 3 * 1024 * 1024,
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  },
};

export function validateStorageFile(bucket: StorageBucket, file: File): string | null {
  const policy = BUCKET_POLICIES[bucket];
  if (file.size <= 0) {
    return 'File cannot be empty.';
  }
  if (file.size > policy.maxBytes) {
    const mb = Math.round(policy.maxBytes / (1024 * 1024));
    return `File exceeds maximum allowed size of ${mb} MB for "${bucket}".`;
  }
  if (!policy.allowedMimes.includes(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}) for "${bucket}".`;
  }
  return null;
}

export const storageService = {
  async uploadPrivateFile(
    bucket: StorageBucket,
    objectPath: string,
    file: File
  ): Promise<{ ok: boolean; path?: string; error?: string }> {
    const validationError = validateStorageFile(bucket, file);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    if (!isSupabaseConfigured || !supabase) {
      return {
        ok: false,
        error: 'Supabase Storage is not configured in .env.local.',
      };
    }

    const { data, error } = await supabase.storage.from(bucket).upload(objectPath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true, path: data.path };
  },

  async getSignedUrl(
    bucket: StorageBucket,
    objectPath: string,
    expiresInSeconds = 300
  ): Promise<{ ok: boolean; url?: string; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase Storage is not configured in .env.local.' };
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(objectPath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      return { ok: false, error: error?.message ?? 'Unable to generate signed URL.' };
    }

    return { ok: true, url: data.signedUrl };
  },
};
