const loadedPreviewUrls = new Set<string>();
const inflightPreviewUrls = new Set<string>();

export const hasLoadedHistoryPreview = (url: string): boolean => {
  return !!url && loadedPreviewUrls.has(url);
};

export const markHistoryPreviewLoaded = (url: string): void => {
  if (!url) return;
  loadedPreviewUrls.add(url);
};

export const preloadHistoryPreview = (url: string): void => {
  if (!url || typeof window === 'undefined') return;
  if (loadedPreviewUrls.has(url) || inflightPreviewUrls.has(url)) return;

  inflightPreviewUrls.add(url);

  const img = new window.Image();

  const cleanup = () => {
    inflightPreviewUrls.delete(url);
  };

  img.onload = () => {
    loadedPreviewUrls.add(url);
    cleanup();
  };

  img.onerror = () => {
    cleanup();
  };

  img.decoding = 'async';
  img.src = url;

  if (img.complete) {
    loadedPreviewUrls.add(url);
    cleanup();
  }
};
