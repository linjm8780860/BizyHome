import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { useTaskStore } from '@/store/taskStore';
import { clientFetch } from '@/utils/clientFetch';

export const useWorkflowLoader = (
  iframeReady: boolean,
  iframeLoaded: boolean,
  setDetail: (detail: any) => void
) => {
  const [pendingWorkflow, setPendingWorkflow] = useState<any>(null);
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { loadWorkflow, setWorkflowJsonName, postMessage, postMessageSafely } = useTaskStore();

  // 当iframe准备好时，处理待加载的工作流
  useEffect(() => {
    if (iframeReady && iframeLoaded && pendingWorkflow) {
      loadWorkflow(pendingWorkflow);
      setPendingWorkflow(null);
    }
  }, [iframeReady, iframeLoaded, pendingWorkflow, loadWorkflow]);

  // 处理工作流加载逻辑
  const handleWorkflowLoad = async () => {
    if (!searchParams) return;

    const loadParam = searchParams.get('load');
    const idParam = searchParams.get('id');

    postMessage('clearCanvas', {});

    if (loadParam && idParam) {
      try {
        const res = await clientFetch(`/x/v1/comfy/draft/${idParam}/detail`);
        sessionStorage.setItem('workflowHash', res.data.checksum);
        setWorkflowJsonName(res.data.name);
        setDetail(res.data);

        const resJson = await fetch(res.data.content_url);
        const workflowJsonData = await resJson.json();

        if (workflowJsonData) {
          const waitForIframeReady = async () => {
            if (iframeReady) {
              console.log('iframe 已准备好，直接加载工作流');
              loadWorkflow(workflowJsonData);
            } else {
              console.log('iframe 未准备好，设置为待加载工作流');
              await postMessageSafely('clearCanvas', {}, true);
              setPendingWorkflow(workflowJsonData);
            }
          };

          setTimeout(waitForIframeReady, 200);
        } else {
          toast({
            title: '工作流加载失败',
            description: '请稍后再试',
            className: 'bg-red-500/60 text-white border-red-600',
            duration: 3000,
          });
          console.log(
            `%c${res.data.content_url} 加载失败`,
            'color: #FFFFFF; font-size: 18px; font-weight: bold; background-color: #2a2a2a; padding: 4px 8px; border-radius: 4px; border-left: 4px solid #ff4444;'
          );
          setTimeout(() => {
            postMessage('clearCanvas', {});
          }, 300);
        }
      } catch (error) {
        console.error('处理工作流时发生错误:', error);
        toast({
          title: '工作流加载失败',
          description: '请稍后再试',
          className: 'bg-red-500/60 text-white border-red-600',
          duration: 3000,
        });
        postMessage('clearCanvas', {});
      }
    }
  };

  return {
    pendingWorkflow,
    handleWorkflowLoad,
  };
};
