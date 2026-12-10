import imageCompression from 'browser-image-compression';

export async function compressImage(file: File): Promise<File> {
  const options = { maxWidthOrHeight: 1600, maxSizeMB: 0.5, fileType: 'image/jpeg' as const };
  try {
    return await imageCompression(file, { ...options, useWebWorker: true });
  } catch {
    return imageCompression(file, { ...options, useWebWorker: false });
  }
}
