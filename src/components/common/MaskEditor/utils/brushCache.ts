import type { Brush } from '../types';

// Simple debounce implementation
function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return function (...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Simple storage helpers
function getStorageValue(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error('Failed to get storage value:', error);
    return null;
  }
}

function setStorageValue(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error('Failed to set storage value:', error);
  }
}

export const saveBrushToCache = debounce(function (key: string, brush: Brush): void {
  try {
    const brushString = JSON.stringify(brush);
    setStorageValue(key, brushString);
  } catch (error) {
    console.error('Failed to save brush to cache:', error);
  }
}, 300);

export function loadBrushFromCache(key: string): Brush | null {
  try {
    const brushString = getStorageValue(key);
    if (brushString) {
      const brush = JSON.parse(brushString) as Brush;
      console.log('Loaded brush from cache:', brush);
      return brush;
    } else {
      console.log('No brush found in cache.');
      return null;
    }
  } catch (error) {
    console.error('Failed to load brush from cache:', error);
    return null;
  }
}
