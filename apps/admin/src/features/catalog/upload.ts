import type { UploadedImage } from '@avenzo/shared';
import { store } from '@/app/store';
import { authApi } from '@/features/auth/authApi';

/**
 * Uploads one image with real progress events (fetch cannot report upload
 * progress). Refreshes the session once if the access token has expired.
 */
export function uploadImage(
  file: File,
  onProgress: (pct: number) => void,
  retried = false,
): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${import.meta.env.VITE_API_URL ?? '/api/v1'}/admin/uploads`);
    xhr.withCredentials = true;
    const token = store.getState().auth.accessToken;
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) =>
      e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.onload = async () => {
      if (xhr.status === 401 && !retried) {
        const res = await store.dispatch(authApi.endpoints.refreshSession.initiate());
        if ('data' in res) return uploadImage(file, onProgress, true).then(resolve, reject);
      }
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* not JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as UploadedImage);
      else
        reject(
          new Error(
            (body as { error?: { message?: string } })?.error?.message ??
              'Upload failed. Please try again.',
          ),
        );
    };
    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}
