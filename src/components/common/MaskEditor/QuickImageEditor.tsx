'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Trash2, Undo, Redo, Maximize2, Save, X as CloseIcon, Scan, Loader2 } from 'lucide-react';
import {
  PanIcon,
  MaskPenIcon,
  PaintPenIcon,
  EraserIcon,
  CropIcon,
  FlipIcon,
  FlipHorizontalIcon,
  FlipVerticalIcon,
} from './IconComponents';
import { MessageBroker } from './managers/MessageBroker';
import { CanvasHistory } from './CanvasHistory';
import { QuickUIManager } from './managers/QuickUIManager';
import { ToolManager } from './managers/ToolManager';
import { PanAndZoomManager } from './managers/PanAndZoomManager';
import { KeyboardManager } from './managers/KeyboardManager';
import { BrushTool } from './tools/BrushTool';
import { PaintBucketTool } from './tools/PaintBucketTool';
import { ColorSelectTool } from './tools/ColorSelectTool';
import { CropTool } from './tools/CropTool';
import { FlipTool } from './tools/FlipTool';
import { Tools, EditorState } from './types';
import { combineImageAndMaskViaBackend } from './utils/uploadUtils';
import { showErrorToast } from '@/utils/toast';
import { EditorConfirmDialog } from './EditorConfirmDialog';
import './styles'; // 注入MaskEditor样式

interface QuickImageEditorProps {
  open: boolean;
  imageUrl: string;
  onClose: () => void;
  onSave: (dataUrl: string) => void;
  onFullscreen?: (editorState: EditorState) => void;
}

interface ToolButton {
  tool: Tools;
  icon: React.ReactNode;
  label: string;
  hasSettings?: boolean;
}

// QuickTooltip
interface QuickTooltipProps {
  content: string;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
}

const QuickTooltip: React.FC<QuickTooltipProps> = ({ content, children, side = 'top' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [delayHandler, setDelayHandler] = useState<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    const timeout = setTimeout(() => setIsVisible(true), 250); // 200ms 延迟
    setDelayHandler(timeout);
  };

  const handleMouseLeave = () => {
    if (delayHandler) {
      clearTimeout(delayHandler);
    }
    setIsVisible(false);
  };

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  const arrowClasses = {
    top: 'top-full left-1/2 -translate-x-1/2 border-t-slate-800',
    bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-slate-800',
    left: 'left-full top-1/2 -translate-y-1/2 border-l-slate-800',
    right: 'right-full top-1/2 -translate-y-1/2 border-r-slate-800',
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {isVisible && (
        <div
          className={`
            absolute ${positionClasses[side]} z-[100002]
            px-2 py-1 bg-slate-800 text-white text-xs rounded-md
            whitespace-nowrap pointer-events-none
          `}
        >
          {content}
          {/* 箭头 */}
          <div
            className={`
              absolute ${arrowClasses[side]}
              border-4 border-transparent
            `}
          />
        </div>
      )}
    </div>
  );
};

export const QuickImageEditor: React.FC<QuickImageEditorProps> = ({
  imageUrl,
  onClose,
  onSave,
  onFullscreen,
}) => {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const managersRef = useRef<any>(null);
  const isInitializedRef = useRef(false);
  const initTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const quickEditorCanvasWrapperRef = useRef<HTMLDivElement>(null);

  const [currentTool, setCurrentTool] = useState<Tools>(Tools.MaskPen);
  const [brushSize, setBrushSize] = useState(10);
  const [paintColor, setPaintColor] = useState('#FF0000');

  // Use refs to track latest tool and color without closure issues during async initialization
  const currentToolRef = useRef<Tools>(Tools.MaskPen);
  const paintColorRef = useRef<string>('#FF0000');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [showMaskSettings, setShowMaskSettings] = useState(false);
  const [showPaintSettings, setShowPaintSettings] = useState(false);
  const [showFlipSettings, setShowFlipSettings] = useState(false);
  const [showEraserSettings, setShowEraserSettings] = useState(false);
  const [isLoadingImage, setIsLoadingImage] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const toolButtons: ToolButton[] = [
    { tool: Tools.Pan, icon: <PanIcon size={36} />, label: '抓手' },
    { tool: Tools.MaskPen, icon: <MaskPenIcon size={36} />, label: '遮罩', hasSettings: true },
    { tool: Tools.PaintPen, icon: <PaintPenIcon size={36} />, label: '画笔', hasSettings: true },
    { tool: Tools.Eraser, icon: <EraserIcon size={36} />, label: '橡皮擦', hasSettings: true },
    { tool: Tools.Crop, icon: <CropIcon size={36} />, label: '剪裁' },
    { tool: Tools.Flip, icon: <FlipIcon size={36} />, label: '翻转', hasSettings: true },
  ];

  const handleToolClick = useCallback(
    (tool: Tools) => {
      if (!managersRef.current || isSaving || isLoadingImage) {
        console.warn('[QuickImageEditor] Cannot change tool while busy');
        return;
      }

      // 如果点击的是已选中的工具，切换设置面板的显示状态
      if (currentTool === tool) {
        if (tool === Tools.MaskPen) {
          setShowMaskSettings(!showMaskSettings);
          setShowPaintSettings(false);
          setShowFlipSettings(false);
          setShowEraserSettings(false);
        } else if (tool === Tools.PaintPen) {
          setShowPaintSettings(!showPaintSettings);
          setShowMaskSettings(false);
          setShowFlipSettings(false);
          setShowEraserSettings(false);
        } else if (tool === Tools.Eraser) {
          setShowEraserSettings(!showEraserSettings);
          setShowMaskSettings(false);
          setShowPaintSettings(false);
          setShowFlipSettings(false);
        } else if (tool === Tools.Flip) {
          setShowFlipSettings(!showFlipSettings);
          setShowMaskSettings(false);
          setShowPaintSettings(false);
          setShowEraserSettings(false);
        }
        return;
      }

      // 切换到新工具
      const { uiManager, messageBroker } = managersRef.current;
      uiManager.setToolTo(tool);
      setCurrentTool(tool);
      currentToolRef.current = tool;

      // 根据工具类型设置面板显示状态
      if (tool === Tools.Flip) {
        // 翻转工具：切换时立即打开设置面板
        setShowFlipSettings(true);
        setShowMaskSettings(false);
        setShowPaintSettings(false);
        setShowEraserSettings(false);
      } else {
        // 其他工具：关闭所有设置面板
        setShowMaskSettings(false);
        setShowPaintSettings(false);
        setShowFlipSettings(false);
        setShowEraserSettings(false);
      }

      // 根据工具类型设置正确的图层和颜色
      if (tool === Tools.MaskPen) {
        messageBroker.publish('setActiveLayer', 'mask'); // 遮罩工具使用mask图层
        messageBroker.publish('setRGBColor', '#FFFFFF'); // 遮罩默认使用白色
      } else if (tool === Tools.PaintPen) {
        messageBroker.publish('setActiveLayer', 'rgb'); // 画笔工具使用RGB图层
        messageBroker.publish('setRGBColor', paintColor); // 使用选择的颜色
      } else if (tool === Tools.Eraser) {
        // 橡皮擦：默认擦除当前所在的图层，如果刚打开则默认擦除 mask
        const activeLayer = uiManager.activeLayer || 'mask';
        messageBroker.publish('setActiveLayer', activeLayer);
      }

      // 恢复Canvas交互
      const canvasContainer = canvasContainerRef.current;
      if (canvasContainer) {
        canvasContainer.style.pointerEvents = 'auto';
        // 不立即显示画笔，让 setToolTo 和 pointerenter 事件自然触发
        // 这样只有鼠标真正在 canvas 上时才会显示画笔，避免出现幽灵光标
      }
    },
    [
      currentTool,
      showMaskSettings,
      showPaintSettings,
      showFlipSettings,
      showEraserSettings,
      paintColor,
      isSaving,
      isLoadingImage,
    ]
  );

  const handleBrushSizeChange = useCallback((value: number[]) => {
    if (!managersRef.current) return;
    const { messageBroker } = managersRef.current;
    setBrushSize(value[0]);
    messageBroker.publish('setBrushSize', value[0]);
  }, []);

  const handleColorChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!managersRef.current) return;
    const { messageBroker } = managersRef.current;
    const color = e.target.value;
    setPaintColor(color);
    paintColorRef.current = color;
    messageBroker.publish('setRGBColor', color);
  }, []);

  const handleFlipHorizontal = useCallback(() => {
    if (!managersRef.current) return;
    const { messageBroker } = managersRef.current;
    messageBroker.publish('flipHorizontal');
    setShowFlipSettings(false);
  }, []);

  const handleFlipVertical = useCallback(() => {
    if (!managersRef.current) return;
    const { messageBroker } = managersRef.current;
    messageBroker.publish('flipVertical');
    setShowFlipSettings(false);
  }, []);

  // 处理点击外部关闭设置面板
  const handleDocumentClick = useCallback((e: MouseEvent) => {
    // 检查点击是否在设置面板内
    const target = e.target as Element;
    const settingsPanel = target.closest('.quick-settings-panel');
    const toolButton = target.closest('.tool-button-container');

    // 如果点击在设置面板或工具按钮内，不关闭
    if (settingsPanel || toolButton) return;

    // 点击在外部，关闭所有设置面板
    setShowMaskSettings(false);
    setShowPaintSettings(false);
    setShowFlipSettings(false);
    setShowEraserSettings(false);
  }, []);

  // 监听全局点击事件
  useEffect(() => {
    console.log('Settings state changed:', {
      showMaskSettings,
      showPaintSettings,
      showFlipSettings,
      showEraserSettings,
    });
    if (showMaskSettings || showPaintSettings || showFlipSettings || showEraserSettings) {
      console.log('Adding document click listener');
      document.addEventListener('click', handleDocumentClick);
      return () => {
        console.log('Removing document click listener');
        document.removeEventListener('click', handleDocumentClick);
      };
    }
  }, [
    showMaskSettings,
    showPaintSettings,
    showFlipSettings,
    showEraserSettings,
    handleDocumentClick,
  ]);

  // 处理设置面板状态变化时的Canvas交互
  useEffect(() => {
    if (managersRef.current) {
      const { messageBroker } = managersRef.current;
      const canvasContainer = canvasContainerRef.current;

      if (canvasContainer) {
        const isSettingsOpen =
          showMaskSettings || showPaintSettings || showFlipSettings || showEraserSettings;

        if (isSettingsOpen) {
          // 设置面板打开时，禁用Canvas交互并强制隐藏画笔
          canvasContainer.style.pointerEvents = 'none';
          messageBroker.publish('setBrushVisibility', false);
          messageBroker.publish('setBrushPreviewGradientVisibility', false);
        } else {
          // 设置面板关闭时，恢复Canvas交互
          canvasContainer.style.pointerEvents = 'auto';

          // 不立即显示画笔，让 pointerenter 或 pointermove 事件自然触发
          // 这样只有鼠标真正在 canvas 上时才会显示画笔，避免出现幽灵光标
        }
      }
    }
  }, [showMaskSettings, showPaintSettings, showFlipSettings, showEraserSettings, currentTool]);

  const handleUndo = useCallback(() => {
    if (!managersRef.current || isSaving || isLoadingImage) return;
    const { messageBroker } = managersRef.current;
    messageBroker.publish('undo');
  }, [isSaving, isLoadingImage]);

  const handleRedo = useCallback(() => {
    if (!managersRef.current || isSaving || isLoadingImage) return;
    const { messageBroker } = managersRef.current;
    messageBroker.publish('redo');
  }, [isSaving, isLoadingImage]);

  const handleResetZoom = useCallback(() => {
    if (!managersRef.current || isSaving || isLoadingImage) return;
    const { messageBroker } = managersRef.current;
    messageBroker.publish('resetZoom');
  }, [isSaving, isLoadingImage]);

  const handleClearAll = useCallback(() => {
    if (!managersRef.current || isSaving || isLoadingImage) return;
    const { uiManager, messageBroker } = managersRef.current;

    // 清空所有 canvas，但保存这个操作到历史记录
    const maskCanvas = uiManager.getMaskCanvas();
    const rgbCanvas = uiManager.getRgbCanvas();
    const maskCtx = maskCanvas.getContext('2d');
    const rgbCtx = rgbCanvas.getContext('2d');

    if (maskCtx && rgbCtx) {
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      rgbCtx.clearRect(0, 0, rgbCanvas.width, rgbCanvas.height);
      messageBroker.publish('saveState');
    }
  }, [isSaving, isLoadingImage]);

  const handleSave = useCallback(async () => {
    if (!managersRef.current || isSaving || isLoadingImage) return;

    setIsSaving(true);
    try {
      const { uiManager } = managersRef.current;
      const maskCanvas = uiManager.getMaskCanvas();
      const rgbCanvas = uiManager.getRgbCanvas();
      const imgCanvas = uiManager.getImgCanvas();

      // 通过后端合并图像和遮罩
      const finalUrl = await combineImageAndMaskViaBackend(imgCanvas, maskCanvas, rgbCanvas);

      onSave(finalUrl);
    } catch (error) {
      console.error('Error saving quick editor:', error);
      const errorMessage = error instanceof Error ? error.message : '保存失败';
      showErrorToast(errorMessage);
    } finally {
      setIsSaving(false);
    }
  }, [onSave, isSaving, isLoadingImage]);

  const handleFullscreen = useCallback(async () => {
    if (!onFullscreen || !managersRef.current || isSaving || isLoadingImage) return;

    try {
      const { canvasHistory } = managersRef.current;

      // 导出历史状态
      const historyStates = await canvasHistory.exportStates();
      const currentStateIndex = canvasHistory.getCurrentStateIndex();

      // 获取当前工具和设置
      const editorState: EditorState = {
        historyStates,
        currentStateIndex,
        currentTool,
        brushSize,
        paintColor,
      };

      // 调用回调函数并传递状态
      onFullscreen(editorState);
    } catch (error) {
      console.error('Error exporting editor state:', error);
      // 即使导出失败，也尝试打开全屏编辑器（不带状态）
      onFullscreen({
        historyStates: [],
        currentStateIndex: 0,
        currentTool: Tools.MaskPen,
        brushSize: 10,
        paintColor: '#FF0000',
      });
    }
  }, [onFullscreen, currentTool, brushSize, paintColor, isSaving, isLoadingImage]);

  const cleanup = useCallback(() => {
    if (!managersRef.current) return;

    try {
      const { keyboardManager, canvasHistory } = managersRef.current;
      keyboardManager?.removeListeners();
      canvasHistory?.clearStates();

      // Call uiManager's destroy method for precise cleanup
      if (managersRef.current.uiManager) {
        managersRef.current.uiManager.destroy();
      }

      managersRef.current = null;
      isInitializedRef.current = false;
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }, []);

  // 处理关闭请求（带确认）
  const handleClose = useCallback(() => {
    if (!managersRef.current || !managersRef.current.canvasHistory) {
      cleanup();
      onClose();
      return;
    }

    // 检查是否有编辑内容
    const currentIndex = managersRef.current.canvasHistory.getCurrentStateIndex();
    const hasEdits = currentIndex > 0;

    if (hasEdits) {
      setShowCloseConfirm(true);
    } else {
      cleanup();
      onClose();
    }
  }, [cleanup, onClose]);

  // 确认关闭
  const handleConfirmClose = useCallback(() => {
    setShowCloseConfirm(false);
    cleanup();
    onClose();
  }, [cleanup, onClose]);

  // 取消关闭
  const handleCancelClose = useCallback(() => {
    setShowCloseConfirm(false);
  }, []);

  // 处理点击背景关闭
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        handleClose();
      }
    },
    [handleClose]
  );

  // 初始化编辑器的函数
  const initializeEditor = useCallback(async () => {
    if (isInitializedRef.current || !canvasContainerRef.current) {
      return;
    }

    // 设置加载状态
    setIsLoadingImage(true);

    // 创建 MessageBroker
    const messageBroker = new MessageBroker();

    // 创建必要的主题
    messageBroker.createPushTopic('historyStateChanged');

    // 创建适配器对象
    const maskEditorAdapter = {
      getMessageBroker: () => messageBroker,
      save: handleSave,
      destroy: onClose,
    };

    // 初始化所有管理器
    const canvasHistory = new CanvasHistory(maskEditorAdapter as any, 20);
    const brushTool = new BrushTool(maskEditorAdapter as any);
    const paintBucketTool = new PaintBucketTool(maskEditorAdapter as any);
    const colorSelectTool = new ColorSelectTool(maskEditorAdapter as any);
    const cropTool = new CropTool(maskEditorAdapter as any);
    const flipTool = new FlipTool(maskEditorAdapter as any);
    const panAndZoomManager = new PanAndZoomManager(maskEditorAdapter as any);
    panAndZoomManager.isCompactMode = true; // 设置精简模式
    const toolManager = new ToolManager(maskEditorAdapter as any);
    const keyboardManager = new KeyboardManager(maskEditorAdapter as any);
    const uiManager = new QuickUIManager(canvasContainerRef.current!, maskEditorAdapter as any);

    managersRef.current = {
      messageBroker,
      canvasHistory,
      uiManager,
      toolManager,
      panAndZoomManager,
      keyboardManager,
      brushTool,
      paintBucketTool,
      colorSelectTool,
      cropTool,
      flipTool,
    };

    try {
      // 1. 先创建精简布局
      await uiManager.setlayout();

      // 2. 初始化 UI 和加载图片
      await uiManager.initUI(imageUrl);

      // 3. 等待工具初始化完成
      await Promise.all([
        paintBucketTool.initPaintBucketTool(),
        colorSelectTool.initColorSelectTool(),
        cropTool.initCropTool(),
        flipTool.initFlipTool(),
      ]);

      // 4. 保存初始状态
      await canvasHistory.saveInitialState();

      // 5. 添加键盘监听
      keyboardManager.addListeners();

      // 6. 监听历史状态变化
      messageBroker.subscribe(
        'historyStateChanged',
        (state: { canUndo: boolean; canRedo: boolean }) => {
          setCanUndo(state.canUndo);
          setCanRedo(state.canRedo);
        }
      );

      // 7. 确保正确工具被激活 (Respect user selection during loading)
      const finalTool = currentToolRef.current;
      uiManager.setToolTo(finalTool);

      // 8. 设置正确的图层和颜色
      if (finalTool === Tools.PaintPen) {
        messageBroker.publish('setActiveLayer', 'rgb');
        messageBroker.publish('setRGBColor', paintColorRef.current);
      } else if (finalTool === Tools.Eraser) {
        // 橡皮擦：初始化时默认擦除 mask
        messageBroker.publish('setActiveLayer', 'mask');
      } else {
        // 默认 MaskPen 或其他工具
        messageBroker.publish('setActiveLayer', 'mask');
        messageBroker.publish('setRGBColor', '#FFFFFF');
      }

      // 9. 初始化画笔大小
      messageBroker.publish('setBrushSize', brushSize);

      // 10. 更新画笔预览样式
      messageBroker.publish('updateBrushPreview');

      isInitializedRef.current = true;

      // 图片加载完成，隐藏加载状态
      setIsLoadingImage(false);
    } catch (error) {
      console.error('Failed to initialize quick editor:', error);
      setIsLoadingImage(false);
      cleanup();
      onClose();
    }
  }, [imageUrl, handleSave, onClose, cleanup, brushSize]);

  // 使用回调 ref 来捕获元素挂载
  const setCanvasContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (node && !isInitializedRef.current) {
        canvasContainerRef.current = node;
        // 清除之前的 timeout
        if (initTimeoutRef.current) {
          clearTimeout(initTimeoutRef.current);
        }
        // 延迟初始化以确保 DOM 完全渲染
        initTimeoutRef.current = setTimeout(() => {
          initializeEditor();
        }, 100);
      }
    },
    [initializeEditor]
  );

  // 清理 timeout
  useEffect(() => {
    return () => {
      if (initTimeoutRef.current) {
        clearTimeout(initTimeoutRef.current);
      }
      cleanup();
    };
  }, [cleanup]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[99] flex items-center justify-center bg-black/50"
        onClick={handleBackdropClick}
      >
        <div
          className="max-w-[800px] max-h-[105vh] w-full bg-slate-900 rounded-xl flex flex-col"
          onClick={e => e.stopPropagation()}
        >
          {/* 顶部标题栏 */}
          <div className="flex items-center justify-between p-4">
            <h2 className="text-lg font-semibold text-slate-200">快速图片编辑</h2>
            <button
              onClick={handleClose}
              className="text-slate-400 hover:text-slate-200 transition-colors"
            >
              <CloseIcon size={20} />
            </button>
          </div>

          {/* 工具栏 */}
          <div className="flex items-center gap-2 px-4 pb-4">
            {/* 工具按钮 */}
            {toolButtons.map(({ tool, icon, label, hasSettings }) => {
              const isActive = currentTool === tool;
              const showSettings =
                (tool === Tools.MaskPen && showMaskSettings) ||
                (tool === Tools.PaintPen && showPaintSettings) ||
                (tool === Tools.Eraser && showEraserSettings) ||
                (tool === Tools.Flip && showFlipSettings);

              return (
                <div
                  key={tool}
                  className="relative tool-button-container flex items-center justify-center h-9"
                >
                  <QuickTooltip content={label}>
                    <button
                      className={`
                      h-9 w-9 rounded-md flex items-center justify-center
                      transition-all duration-200
                      ${
                        isActive
                          ? 'bg-slate-600 text-white'
                          : 'text-slate-200 hover:bg-slate-700 hover:text-white'
                      }
                      ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}
                    `}
                      onClick={() => handleToolClick(tool)}
                      disabled={isSaving || isLoadingImage}
                    >
                      {icon}
                    </button>
                  </QuickTooltip>

                  {/* 设置面板 */}
                  {hasSettings && showSettings && (
                    <div className="absolute top-full left-0 mt-2 z-[100] quick-settings-panel">
                      <div
                        className="bg-slate-800 rounded-lg shadow-xl p-4 w-64"
                        onClick={e => e.stopPropagation()}
                      >
                        {/* 翻转工具面板 */}
                        {tool === Tools.Flip && (
                          <div className="space-y-3">
                            <h3 className="text-sm font-medium text-slate-200 mb-3">
                              选择翻转方向
                            </h3>
                            <button
                              onClick={handleFlipHorizontal}
                              disabled={isSaving || isLoadingImage}
                              className={`w-full px-4 py-3 bg-slate-700 text-slate-200 rounded-lg hover:bg-slate-600 transition-colors flex items-center gap-3 ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <FlipHorizontalIcon size={20} />
                              <span>水平翻转</span>
                            </button>
                            <button
                              onClick={handleFlipVertical}
                              disabled={isSaving || isLoadingImage}
                              className={`w-full px-4 py-3 bg-slate-700 text-slate-200 rounded-lg hover:bg-slate-600 transition-colors flex items-center gap-3 ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              <FlipVerticalIcon size={20} />
                              <span>垂直翻转</span>
                            </button>
                          </div>
                        )}

                        {/* 画笔、涂抹和橡皮擦工具面板 */}
                        {(tool === Tools.MaskPen ||
                          tool === Tools.PaintPen ||
                          tool === Tools.Eraser) && (
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium text-slate-200">
                                {tool === Tools.Eraser ? '橡皮擦大小' : '画笔大小'}
                              </label>
                              <div className="mt-2">
                                <input
                                  type="range"
                                  min="1"
                                  max="100"
                                  value={brushSize}
                                  disabled={isSaving || isLoadingImage}
                                  onChange={e => handleBrushSizeChange([parseInt(e.target.value)])}
                                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                                <div className="text-xs text-slate-400 mt-1 text-center">
                                  {brushSize}px
                                </div>
                              </div>
                            </div>
                            {tool === Tools.PaintPen && (
                              <div>
                                <label className="text-sm font-medium text-slate-200">颜色</label>
                                <div className="flex items-center gap-2 mt-2">
                                  <input
                                    type="color"
                                    value={paintColor}
                                    disabled={isSaving || isLoadingImage}
                                    onChange={handleColorChange}
                                    className="w-12 h-8 rounded cursor-pointer bg-slate-700 border border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                  />
                                  <span className="text-xs text-slate-400 font-mono">
                                    {paintColor}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* 分隔线 */}
            <div className="w-px h-6 bg-slate-600 mx-2" />

            {/* 清空按钮 */}
            <QuickTooltip content="清空所有编辑">
              <button
                className={`h-9 w-9 rounded-md flex items-center justify-center text-slate-200 hover:bg-slate-700 hover:text-white transition-all duration-200 ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={handleClearAll}
                disabled={isSaving || isLoadingImage}
              >
                <Trash2 size={20} />
              </button>
            </QuickTooltip>

            {/* 撤销/重做 */}
            <QuickTooltip content="撤销">
              <button
                className="h-9 w-9 rounded-md flex items-center justify-center text-slate-200 hover:bg-slate-700 hover:text-white transition-all duration-200 disabled:opacity-30 disabled:text-slate-400 disabled:cursor-not-allowed"
                onClick={handleUndo}
                disabled={!canUndo || isSaving || isLoadingImage}
              >
                <Undo size={20} />
              </button>
            </QuickTooltip>
            <QuickTooltip content="重做">
              <button
                className="h-9 w-9 rounded-md flex items-center justify-center text-slate-200 hover:bg-slate-700 hover:text-white transition-all duration-200 disabled:opacity-30 disabled:text-slate-400 disabled:cursor-not-allowed"
                onClick={handleRedo}
                disabled={!canRedo || isSaving || isLoadingImage}
              >
                <Redo size={20} />
              </button>
            </QuickTooltip>

            {/* 重置缩放 */}
            <QuickTooltip content="重置缩放">
              <button
                className={`h-9 w-9 rounded-md flex items-center justify-center text-slate-200 hover:bg-slate-700 hover:text-white transition-all duration-200 ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                onClick={handleResetZoom}
                disabled={isSaving || isLoadingImage}
              >
                <Scan size={20} />
              </button>
            </QuickTooltip>

            {/* 分隔线 */}
            <div className="w-px h-6 bg-slate-600 mx-2" />

            {/* 全屏按钮 */}
            {onFullscreen && (
              <QuickTooltip content="全屏编辑">
                <button
                  className={`h-9 w-9 rounded-md flex items-center justify-center text-slate-200 hover:bg-slate-700 hover:text-white transition-all duration-200 ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                  onClick={handleFullscreen}
                  disabled={isSaving || isLoadingImage}
                >
                  <Maximize2 size={20} />
                </button>
              </QuickTooltip>
            )}
          </div>

          {/* Canvas 区域 */}
          <div
            ref={quickEditorCanvasWrapperRef}
            className="flex-1 overflow-hidden bg-slate-900 relative min-h-[400px]"
          >
            {/* 加载指示器 */}
            {isLoadingImage && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-900 z-20">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 border-4 border-slate-600 border-t-blue-500 rounded-full animate-spin"></div>
                  <p className="text-slate-300 text-sm">加载图片中...</p>
                </div>
              </div>
            )}
            <div
              ref={setCanvasContainerRef}
              id="quickImageEditor"
              className="w-full h-full min-h-[400px]"
            />
          </div>

          {/* 底部按钮 */}
          <div className="flex justify-end gap-3 p-4">
            <button
              onClick={handleClose}
              disabled={isSaving || isLoadingImage}
              className={`px-4 py-2 bg-slate-700 text-slate-200 rounded-md hover:bg-slate-600 transition-colors flex items-center gap-2 ${isSaving || isLoadingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <CloseIcon size={16} />
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || isLoadingImage}
              className={`px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-500 transition-colors flex items-center gap-2 ${isSaving || isLoadingImage ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save size={16} />
                  保存
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 关闭确认对话框 */}
      <EditorConfirmDialog
        open={showCloseConfirm}
        message="关闭弹窗不会保存当前已编辑内容，是否关闭？"
        onConfirm={handleConfirmClose}
        onCancel={handleCancelClose}
        zIndex={100}
      />
    </>
  );
};

export default QuickImageEditor;
