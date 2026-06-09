import { useEffect, useRef } from 'react';
import Cookies from 'js-cookie';
import { clientFetch } from '@/utils/clientFetch';
import { useTaskStore } from '@/store/taskStore';
import { WebSocketClient } from '@/utils/socket';

export const useWebSocketConnection = (
  workflowId: string | null,
  setDetail: (detail: any) => void
) => {
  const socketRef = useRef<WebSocketClient | null>(null);
  const { postMessage } = useTaskStore();

  useEffect(() => {
    if (!workflowId) return;

    const initializeWebSocket = async () => {
      try {
        const metadataResponse = await clientFetch('/x/v1/user/metadata');
        const userId = metadataResponse?.data?.id;

        socketRef.current = new WebSocketClient(
          `/comfy/draft/ws?userId=${userId}&type=ONLINE_COMFYUI&lang=zh&token=${Cookies.get('auth_token')}`
        );

        socketRef.current.onMessage = async (message: any) => {
          const data = JSON.parse(message.data);

          if (data.status) {
            // 当收到消息且有taskId时，更新对应任务
            if (data.taskId) {
              useTaskStore.getState().updateTaskById(data.taskId);
            }
          }

          if (data.status === 'Running') {
            if (data.clientId === sessionStorage.getItem('LCLink')) {
              postMessage('customSocket', {
                url: `${data.wsUrl}&token=${Cookies.get('auth_token')}`,
              });
            }
          }

          if (data.status === 'Success') {
            const res = await clientFetch(`/x/v1/comfy/draft/${workflowId}/detail`);
            setDetail(res.data);
          }
        };
      } catch (error) {
        console.error('WebSocket初始化失败:', error);
      }
    };

    initializeWebSocket();

    return () => {
      if (socketRef.current && socketRef.current.close) {
        socketRef.current.close();
      }
    };
  }, [workflowId, setDetail, postMessage]);

  return socketRef.current;
};
