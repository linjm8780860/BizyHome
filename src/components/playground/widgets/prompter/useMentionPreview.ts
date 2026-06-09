import { useState, useRef, useCallback, useEffect } from 'react';
import { UploadedAsset } from '../../types';

const SHOW_DELAY_MS = 60;
const HIDE_DELAY_MS = 140;

interface UseMentionPreviewProps {
  disabled?: boolean;
  assets: UploadedAsset[];
  editorContainerRef: React.RefObject<HTMLDivElement | null>;
}

interface UseMentionPreviewReturn {
  hoveredMentionId: string | null;
  hoveredMentionEl: HTMLElement | null;
  isPreviewVisible: boolean;
  getAssetByMentionId: (id: string) => UploadedAsset | undefined;
  onHoverPreview: (isHovering: boolean) => void;
  clearHideTimer: () => void;
  scheduleHide: () => void;
}

export const useMentionPreview = ({
  disabled = false,
  assets,
  editorContainerRef,
}: UseMentionPreviewProps): UseMentionPreviewReturn => {
  // 预览框状态
  const [hoveredMentionId, setHoveredMentionId] = useState<string | null>(null);
  const [hoveredMentionEl, setHoveredMentionEl] = useState<HTMLElement | null>(null);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const isHoveringPreviewRef = useRef(false);
  const showTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);

  const clearShowTimer = useCallback(() => {
    if (showTimerRef.current) {
      clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
  }, []);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleShow = useCallback(() => {
    clearShowTimer();
    showTimerRef.current = setTimeout(() => {
      setIsPreviewVisible(true);
      showTimerRef.current = null;
    }, SHOW_DELAY_MS);
  }, [clearShowTimer]);

  const scheduleHide = useCallback(() => {
    clearShowTimer();
    setIsPreviewVisible(false);
    hideTimerRef.current = setTimeout(() => {
      if (!isHoveringPreviewRef.current) {
        setHoveredMentionId(null);
        setHoveredMentionEl(null);
      }
      hideTimerRef.current = null;
    }, HIDE_DELAY_MS);
  }, [clearShowTimer]);

  // 查找 mention 元素对应的 asset
  const getAssetByMentionId = useCallback(
    (id: string) => {
      return assets.find(a => a.id === id);
    },
    [assets]
  );

  // 处理预览框的悬停状态
  const onHoverPreview = useCallback(
    (isHovering: boolean) => {
      isHoveringPreviewRef.current = isHovering;
      if (isHovering) {
        clearHideTimer();
        setIsPreviewVisible(true);
      } else {
        scheduleHide();
      }
    },
    [clearHideTimer, scheduleHide]
  );

  // 处理 mention 元素的鼠标事件
  useEffect(() => {
    if (!editorContainerRef.current || disabled) return;

    const container = editorContainerRef.current;

    const handleMouseEnter = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('mention-pill')) {
        const mentionId = target.getAttribute('data-id');
        if (mentionId) {
          clearShowTimer();
          clearHideTimer();
          setHoveredMentionId(mentionId);
          setHoveredMentionEl(target);
          setIsPreviewVisible(false);
          scheduleShow();
        }
      }
    };

    const handleMouseLeave = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('mention-pill')) {
        scheduleHide();
      }
    };

    container.addEventListener('mouseenter', handleMouseEnter, true);
    container.addEventListener('mouseleave', handleMouseLeave, true);

    return () => {
      container.removeEventListener('mouseenter', handleMouseEnter, true);
      container.removeEventListener('mouseleave', handleMouseLeave, true);
    };
  }, [disabled, clearHideTimer, clearShowTimer, scheduleHide, scheduleShow, editorContainerRef]);

  // 清理定时器
  useEffect(() => {
    return () => {
      if (showTimerRef.current) {
        clearTimeout(showTimerRef.current);
      }
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  return {
    hoveredMentionId,
    hoveredMentionEl,
    isPreviewVisible,
    getAssetByMentionId,
    onHoverPreview,
    clearHideTimer,
    scheduleHide,
  };
};
