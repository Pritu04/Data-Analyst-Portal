import { auth } from './firebase';
import { SAMPLE_DATASETS } from './sampleDatasets';

export interface UploadedFileResult {
  fileName: string;
  storedName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function uploadPortalFile(file: File): Promise<UploadedFileResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to upload files.');
  }

  const token = await user.getIdToken();
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/files/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'Failed to upload file.');
  }

  return data as UploadedFileResult;
}

export async function downloadPortalFile(fileUrl: string, fallbackName: string): Promise<void> {
  if (fileUrl.startsWith('/api/datasets/')) {
    const slug = fileUrl.slice('/api/datasets/'.length).split('?')[0];
    try {
      const response = await fetch(fileUrl, { credentials: 'same-origin' });
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (response.ok && !contentType.includes('text/html')) {
        const blob = await response.blob();
        const headText = (await blob.slice(0, 64).text()).trim().toLowerCase();
        if (!headText.startsWith('<!doctype html') && !headText.startsWith('<html')) {
          triggerBlobDownload(blob, fallbackName || SAMPLE_DATASETS[slug]?.fileName || 'dataset.csv');
          return;
        }
      }
    } catch {
      // Fallback below when proxy intercepts direct fetch
    }

    const fallback = SAMPLE_DATASETS[slug];
    if (!fallback) {
      throw new Error('Dataset not found.');
    }
    const blob = new Blob([fallback.content], { type: fallback.contentType });
    triggerBlobDownload(blob, fallbackName || fallback.fileName);
    return;
  }

  if (fileUrl.startsWith('/api/files/')) {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Please sign in to download submitted files.');
    }
    const token = await user.getIdToken();
    const response = await fetch(fileUrl, {
      credentials: 'same-origin',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!response.ok || contentType.includes('text/html')) {
      throw new Error('Unable to download file.');
    }
    const blob = await response.blob();
    triggerBlobDownload(blob, fallbackName);
    return;
  }

  const a = document.createElement('a');
  a.href = fileUrl;
  a.download = fallbackName;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
