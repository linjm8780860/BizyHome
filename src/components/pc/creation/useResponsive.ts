import { useState, useEffect, useCallback, useLayoutEffect } from 'react';
import { debounce } from '@/utils/utils';

export function useContainerSize(
  ref: React.RefObject<HTMLElement | null>,
  initialSize?: { width: number; height: number }
) {
  const [size, setSize] = useState(initialSize || { width: 0, height: 0 });

  const updateSize = useCallback(() => {
    if (ref.current) {
      setSize({
        width: ref.current.clientWidth,
        height: ref.current.clientHeight,
      });
    }
  }, [ref]);

  const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    updateSize();
    const debouncedUpdate = debounce(updateSize, 200);

    window.addEventListener('resize', debouncedUpdate);
    const observer = new ResizeObserver(debouncedUpdate);
    if (ref.current) observer.observe(ref.current);

    return () => {
      window.removeEventListener('resize', debouncedUpdate);
      observer.disconnect();
    };
  }, [ref, updateSize]);

  return size;
}

export function useColumns(width: number) {
  if (width < 640) return 2;
  if (width < 1024) return 3;
  if (width < 1280) return 4;
  if (width < 1536) return 5;
  return 6;
}
