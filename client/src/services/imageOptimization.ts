export interface ImageSizeLimit {
  maxWidth: number;
  maxHeight: number;
}

/** Resize a banner without cropping it, then encode as WebP when that saves bytes. */
export async function optimizeBannerImage(file: File, limit: ImageSizeLimit): Promise<File> {
  const sourceUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Не удалось открыть изображение. Выберите другой файл.'));
      element.src = sourceUrl;
    });

    const scale = Math.min(1, limit.maxWidth / image.naturalWidth, limit.maxHeight / image.naturalHeight);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Браузер не смог обработать изображение.');
    context.drawImage(image, 0, 0, width, height);

    const webp = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Не удалось сжать изображение.'));
      }, 'image/webp', 0.82);
    });

    if (webp.type !== 'image/webp') return file;
    if (webp.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, '') || 'promo-banner';
    return new File([webp], `${name}.webp`, { type: 'image/webp', lastModified: Date.now() });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
