import { useLayoutEffect, useRef, useState } from 'react';

interface UseHistoryPromptExpandStateOptions {
  prompt?: string;
  contentKey: string;
}

export const useHistoryPromptExpandState = ({
  prompt,
  contentKey,
}: UseHistoryPromptExpandStateOptions) => {
  const [hovered, setHovered] = useState(false);
  const hoveredRef = useRef(false);
  hoveredRef.current = hovered;

  const promptBodyRef = useRef<HTMLDivElement>(null);
  const [promptBodyKey, setPromptBodyKey] = useState(0);
  const prevExpandOpenRef = useRef(false);
  const [isClamped, setIsClamped] = useState(false);

  useLayoutEffect(() => {
    const el = promptBodyRef.current;
    if (!el || !prompt) {
      setIsClamped(false);
      return;
    }

    const measure = () => {
      if (hoveredRef.current) return;

      const computedStyle = getComputedStyle(el);
      const lineHeightValue = computedStyle.lineHeight;
      const lineHeightPx =
        lineHeightValue === 'normal'
          ? parseFloat(computedStyle.fontSize) * 1.625
          : parseFloat(lineHeightValue);
      const paddingY =
        parseFloat(computedStyle.paddingTop) + parseFloat(computedStyle.paddingBottom);
      const contentScrollHeight = el.scrollHeight - paddingY;
      const tolerance = Math.max(14, lineHeightPx * 0.22);
      const nextIsClamped = contentScrollHeight > lineHeightPx * 2 + tolerance;

      setIsClamped(prev => (prev === nextIsClamped ? prev : nextIsClamped));
    };

    measure();

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(measure);
    });
    resizeObserver.observe(el);

    return () => resizeObserver.disconnect();
  }, [contentKey, isClamped, prompt, promptBodyKey]);

  const expandOpen = !!prompt && isClamped && hovered;

  useLayoutEffect(() => {
    if (!expandOpen) {
      const el = promptBodyRef.current;
      if (el) {
        el.scrollTop = 0;
        void el.offsetHeight;
      }
    }

    if (prevExpandOpenRef.current && !expandOpen) {
      setPromptBodyKey(prev => prev + 1);
    }

    prevExpandOpenRef.current = expandOpen;
  }, [expandOpen]);

  return {
    expandOpen,
    hovered,
    isClamped,
    promptBodyKey,
    promptBodyRef,
    setHovered,
  };
};
