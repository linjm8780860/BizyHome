'use client';

import { Component, ReactNode, Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Bounds, Clone, OrbitControls, useGLTF } from '@react-three/drei';
import { ArrowDownToLine, Box, Trash2, X } from 'lucide-react';
import Cookies from 'js-cookie';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import VTooltip from '@/components/pc/models/vTooltip';
import { clientFetch } from '@/utils/clientFetch';
import { vConfirm } from '@/components/vConfirm';

interface ModelViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modelUrl: string;
  output_id: number;
  onModelDeleted?: (deletedOutputId?: number) => void;
  hideActions?: boolean;
}

class ModelErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { children: ReactNode }) {
    if (prevProps.children !== this.props.children && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}

// 预加载组件：用于触发外部 Suspense 而不影响 Canvas
function ModelPreloader({ modelUrl }: { modelUrl: string }) {
  useGLTF(modelUrl);
  return null;
}

function ModelScene({ modelUrl }: { modelUrl: string }) {
  const { scene } = useGLTF(modelUrl);
  return (
    <Bounds fit clip observe margin={1.2}>
      <Clone object={scene} />
    </Bounds>
  );
}

function ModelLoading() {
  return (
    <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70 bg-black/20 backdrop-blur-sm z-10">
      正在加载 3D 模型...
    </div>
  );
}

function ModelLoadError() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80 bg-[#111] z-10">
      <Box className="h-12 w-12 text-white/60" />
      <p className="text-sm">模型加载失败，当前文件暂时无法预览</p>
    </div>
  );
}

export default function ModelViewer({
  open,
  onOpenChange,
  modelUrl,
  output_id,
  onModelDeleted,
  hideActions = false,
}: ModelViewerProps) {
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // 延迟渲染 Canvas，避开弹窗动画的不稳定期
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => setIsReady(true), 150);
      return () => clearTimeout(timer);
    } else {
      setIsReady(false);
    }
  }, [open]);

  const handleClose = () => {
    onOpenChange(false);
  };

  const downloadModel = () => {
    window.open(
      `${process.env.NEXT_PUBLIC_API_URL}/x/v1/resolve/ComfyTaskOutput/${output_id}?token=${Cookies.get('auth_token')}`,
      '_blank'
    );
  };

  const deleteModel = async () => {
    setIsDeleteConfirmOpen(true);
    let isConfirm: boolean | undefined;
    try {
      isConfirm = await vConfirm('确定要删除该模型文件吗？', {
        cancelText: '再想想',
        confirmColor: 'bg-red-600',
        className: 'z-[1001]',
      });
    } finally {
      setIsDeleteConfirmOpen(false);
    }

    if (!isConfirm) return;

    const res = await clientFetch(`/w/v1/comfy/task/output/${output_id}`, {
      method: 'DELETE',
    }).catch(error => {
      console.error('删除模型失败:', error);
      return { code: -1, error: true };
    });

    handleClose();

    const isSuccess =
      !res.error &&
      (res.code === 0 ||
        res.status === 200 ||
        res.success === true ||
        res.ok === true ||
        (res.status >= 200 && res.status < 300) ||
        (!res.code && !res.status && !res.hasOwnProperty('success') && !res.error));

    if (isSuccess && onModelDeleted) {
      onModelDeleted(output_id);
    } else if (onModelDeleted) {
      onModelDeleted(output_id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`z-[999] max-w-[95vw] max-h-[95vh] p-0 border-none bg-transparent shadow-none overflow-hidden ${
          isDeleteConfirmOpen ? 'pointer-events-none' : ''
        }`}
        hideCloseButton={true}
        onOpenAutoFocus={e => e.preventDefault()}
      >
        <DialogTitle className="sr-only">3D 模型预览</DialogTitle>

        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-[60] text-white/70 hover:text-white transition-opacity focus:outline-none"
          title="关闭"
        >
          <X className="w-8 h-8" />
        </button>

        <div
          className="relative w-[95vw] h-[95vh] flex items-center justify-center"
          onClick={handleClose}
        >
          <div
            className="relative w-[min(84vw,1120px)] h-[min(80vh,760px)] rounded-xl overflow-hidden bg-[#0a0a0a] shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* 背景氛围层 */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_rgba(0,0,0,1)_65%)] pointer-events-none" />

            <ModelErrorBoundary fallback={<ModelLoadError />}>
              <div
                className={`relative w-full h-full transition-opacity duration-500 ${
                  isReady ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {isReady && (
                  <>
                    <Canvas
                      key={modelUrl}
                      camera={{ position: [0, 0, 4], fov: 45 }}
                      gl={{ antialias: true, alpha: true }}
                      style={{ background: '#111' }}
                    >
                      <color attach="background" args={['#111111']} />
                      <ambientLight intensity={1.2} />
                      <directionalLight position={[4, 4, 6]} intensity={2.5} />
                      <directionalLight position={[-4, -2, -4]} intensity={1.2} />
                      <hemisphereLight args={['#ffffff', '#222222', 1.1]} />
                      <Suspense fallback={null}>
                        <ModelScene modelUrl={modelUrl} />
                      </Suspense>
                      <OrbitControls makeDefault enablePan enableZoom />
                    </Canvas>

                    <Suspense fallback={<ModelLoading />}>
                      <ModelPreloader modelUrl={modelUrl} />
                    </Suspense>
                  </>
                )}
              </div>
            </ModelErrorBoundary>

            <div className="absolute left-4 bottom-4 rounded-full bg-black/45 px-3 py-1.5 text-xs text-white/80 backdrop-blur-sm pointer-events-none">
              拖拽旋转，滚轮缩放
            </div>
          </div>
          {!hideActions && (
            <div
              className="absolute bottom-4 right-4 flex space-x-2 z-[60]"
              onClick={e => e.stopPropagation()}
            >
              <VTooltip content="下载模型">
                <Button
                  className="bg-purple-700/90 hover:bg-purple-500/80"
                  variant={'secondary'}
                  onClick={downloadModel}
                >
                  <ArrowDownToLine className="h-5 w-5" />
                </Button>
              </VTooltip>
              <VTooltip content="删除模型">
                <Button
                  className="bg-red-600 hover:bg-red-600/80"
                  variant={'secondary'}
                  onClick={deleteModel}
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </VTooltip>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
