import JSZip from 'jszip';

export interface DownloadItem {
  filename: string;
  /** 远程拉取；与 `inlineText` 二选一 */
  url?: string;
  /** 不发起请求，直接以 UTF-8 文本写入 zip */
  inlineText?: string;
}

interface DownloadProgress {
  total: number;
  completed: number;
  failed: number;
}

/**
 * Download a single file content as Blob
 */
export const downloadFile = async (url: string): Promise<Blob> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.statusText}`);
  }
  return response.blob();
};

/**
 * Triggers a browser download for a single file URL by fetching it as a blob.
 * This prevents the file from opening in a new tab (default browser behavior for some types).
 */
export const downloadUrlAsFile = async (url: string, filename?: string): Promise<void> => {
  const blob = await downloadFile(url);
  const name = filename || url.split('/').pop() || 'download';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

/** 将纯文本保存为本地文件（不经过网络） */
export const downloadStringAsFile = (text: string, filename: string): void => {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

/**
 * Batch download files and create a ZIP archive
 * @param files List of files to download
 * @param zipName Name of the resulting ZIP file
 * @param onProgress Callback for download progress
 * @param concurrency Maximum number of concurrent downloads
 */
export const downloadFilesAsZip = async (
  files: DownloadItem[],
  zipName: string = 'download.zip',
  onProgress?: (progress: DownloadProgress) => void,
  concurrency: number = 3
): Promise<void> => {
  const zip = new JSZip();
  let completed = 0;
  let failed = 0;
  const total = files.length;

  // Helper to update progress
  const updateProgress = () => {
    if (onProgress) {
      onProgress({ total, completed, failed });
    }
  };

  // Process queue for concurrency
  const processQueue = async () => {
    const queue = [...files];
    const executing: Promise<void>[] = [];

    const runNext = async (): Promise<void> => {
      if (queue.length === 0) return;

      const item = queue.shift()!;
      try {
        let blob: Blob;
        if (item.inlineText !== undefined) {
          blob = new Blob([item.inlineText], { type: 'text/plain;charset=utf-8' });
        } else if (item.url) {
          blob = await downloadFile(item.url);
        } else {
          throw new Error('DownloadItem 需要 url 或 inlineText');
        }
        zip.file(item.filename, blob);
        completed++;
      } catch (error) {
        console.error(`Error downloading ${item.filename}:`, error);
        failed++;
        // Optionally add an error log file to the zip
        zip.file(`${item.filename}.error.txt`, `Failed to download: ${error}`);
      } finally {
        updateProgress();
      }

      // If there are more items, keep running
      if (queue.length > 0) {
        return runNext();
      }
    };

    // Start initial batch
    for (let i = 0; i < Math.min(concurrency, total); i++) {
      executing.push(runNext());
    }

    await Promise.all(executing);
  };

  await processQueue();

  if (completed === 0 && failed === total) {
    throw new Error('All downloads failed');
  }

  // Generate and download zip
  const content = await zip.generateAsync({ type: 'blob' });

  // Create download link
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = zipName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};
