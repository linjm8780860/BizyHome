'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { MessageBroker } from './managers/MessageBroker';
import { CanvasHistory } from './CanvasHistory';
import { UIManager } from './managers/UIManager';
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
import './styles'; // 注入样式

interface MaskEditorProps {
  open: boolean;
  imageUrl: string;
  onClose: () => void;
  onSave: (dataUrl: string) => void;
  initialState?: EditorState;
}

export const MaskEditor: React.FC<MaskEditorProps> = ({
  open,
  imageUrl,
  onClose,
  onSave,
  initialState,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const managersRef = useRef<any>(null);
  const isInitializedRef = useRef(false);
  const [isLoadingImage, setIsLoadingImage] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const cleanup = useCallback(() => {
    if (!managersRef.current) return;

    try {
      const { uiManager, keyboardManager, canvasHistory } = managersRef.current;
      keyboardManager.removeListeners();
      canvasHistory.clearStates();

      // Call uiManager's destroy method for precise cleanup
      if (uiManager) {
        uiManager.destroy();
      }

      managersRef.current = null;
      isInitializedRef.current = false;
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }, []);

  const handleSave = useCallback(async () => {
    if (!managersRef.current || isSaving) return;

    const { uiManager, messageBroker } = managersRef.current;

    // 设置保存状态
    setIsSaving(true);
    messageBroker.publish('setSavingState', true);

    try {
      const maskCanvas = uiManager.getMaskCanvas();
      const rgbCanvas = uiManager.getRgbCanvas();
      const imgCanvas = uiManager.getImgCanvas();

      // 通过后端合并图像和遮罩
      const finalUrl = await combineImageAndMaskViaBackend(imgCanvas, maskCanvas, rgbCanvas);

      // 先清理，再调用回调
      cleanup();
      onSave(finalUrl);
      onClose();
    } catch (error) {
      console.error('Error saving mask editor:', error);
      const errorMessage = error instanceof Error ? error.message : '保存失败';
      showErrorToast(errorMessage);

      // 重置保存状态
      setIsSaving(false);
      messageBroker.publish('setSavingState', false);

      // 文件过大时不关闭编辑器，让用户继续编辑
      // 其他错误也保持打开，根据计划要求
    }
  }, [onSave, onClose, cleanup, isSaving]);

  const handleDestroy = useCallback(() => {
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

  useEffect(() => {
    if (!open || !rootRef.current || isInitializedRef.current) return;

    // 阻止背景页面滚动
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const initializeEditor = async () => {
      // 设置加载状态
      setIsLoadingImage(true);

      // 先创建 MessageBroker
      const messageBroker = new MessageBroker();

      // 创建必要的主题
      messageBroker.createPushTopic('historyStateChanged');
      messageBroker.createPushTopic('setSavingState');

      // 创建适配器对象
      const maskEditorAdapter = {
        getMessageBroker: () => messageBroker,
        save: handleSave,
        destroy: handleDestroy,
      };

      // 初始化所有管理器
      const canvasHistory = new CanvasHistory(maskEditorAdapter as any, 20);
      const brushTool = new BrushTool(maskEditorAdapter as any);
      const paintBucketTool = new PaintBucketTool(maskEditorAdapter as any);
      const colorSelectTool = new ColorSelectTool(maskEditorAdapter as any);
      const cropTool = new CropTool(maskEditorAdapter as any);
      const flipTool = new FlipTool(maskEditorAdapter as any);
      const panAndZoomManager = new PanAndZoomManager(maskEditorAdapter as any);
      const toolManager = new ToolManager(maskEditorAdapter as any);
      const keyboardManager = new KeyboardManager(maskEditorAdapter as any);
      const uiManager = new UIManager(rootRef.current!, maskEditorAdapter as any);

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
        // 1. 先创建布局
        await uiManager.setlayout();

        // 2. 初始化 UI 和加载图片
        await uiManager.initUI(imageUrl);

        // 2.5. 设置侧边栏图片
        uiManager.setSidebarImage();

        // 3. 等待工具初始化完成（需要 canvas 准备好）
        await Promise.all([
          paintBucketTool.initPaintBucketTool(),
          colorSelectTool.initColorSelectTool(),
          cropTool.initCropTool(),
          flipTool.initFlipTool(),
        ]);

        // 4. 保存初始状态或导入状态
        if (initialState && initialState.historyStates.length > 0) {
          // 如果提供了初始状态，导入它
          await canvasHistory.importStates(
            initialState.historyStates,
            initialState.currentStateIndex
          );

          // 恢复工具设置
          if (initialState.currentTool) {
            uiManager.setToolTo(initialState.currentTool);
          }
          if (initialState.brushSize) {
            messageBroker.publish('setBrushSize', initialState.brushSize);
          }
          if (initialState.paintColor) {
            messageBroker.publish('setRGBColor', initialState.paintColor);
          }
        } else {
          // 否则保存初始状态
          await canvasHistory.saveInitialState();
        }

        // 5. 添加键盘监听
        keyboardManager.addListeners();

        // 6. 确保默认工具被激活（如果没有从初始状态恢复工具）
        if (!initialState || !initialState.currentTool) {
          uiManager.setToolTo(Tools.MaskPen);
        }

        isInitializedRef.current = true;

        // 图片加载完成，隐藏加载状态
        setIsLoadingImage(false);
      } catch (error) {
        console.error('Failed to initialize mask editor:', error);
        if (error instanceof Error) {
          console.error('Error message:', error.message);
          console.error('Error stack:', error.stack);
        }
        setIsLoadingImage(false);
        cleanup();
        onClose?.();
      }
    };

    initializeEditor();

    return () => {
      // 恢复页面滚动
      document.body.style.overflow = originalOverflow;

      cleanup();
    };
  }, [open, imageUrl, handleSave, handleDestroy, cleanup, onClose, initialState]);

  if (!open) return null;

  return (
    <div
      ref={rootRef}
      id="maskEditor"
      style={{
        display: 'flex',
      }}
    >
      {/* 加载/保存指示器 */}
      {(isLoadingImage || isSaving) && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 256)',
            zIndex: 100000,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                border: '4px solid #475569',
                borderTopColor: '#3b82f6',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
            <p style={{ color: '#cbd5e1', fontSize: '14px' }}>
              {isSaving ? '保存图片中...' : '加载图片中...'}
            </p>
          </div>
        </div>
      )}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/* 关闭确认对话框 */}
      <EditorConfirmDialog
        open={showCloseConfirm}
        message="关闭弹窗不会保存当前已编辑内容，是否关闭？"
        onConfirm={handleConfirmClose}
        onCancel={handleCancelClose}
        zIndex={100001}
      />
    </div>
  );
};

export default MaskEditor;
