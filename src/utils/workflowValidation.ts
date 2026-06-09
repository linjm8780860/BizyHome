/**
 * 工作流验证工具函数
 * 校验逻辑在 bizydraft iframe 内执行（需完整 workflow，不通过 postMessage 传递）
 */

import { clientFetch } from './clientFetch';

type PostMessageFn = (method: string, params: Record<string, unknown>) => void;

/**
 * 获取工作流详情并验证节点类型
 * 校验在 iframe 内执行：iframe 自行 fetch(contentUrl) 获取 workflow，用 getSelectedInputNodes() 取选中节点
 * @param draftId 草稿ID
 * @param postMessage 向 iframe 发送消息的函数
 * @returns Promise<{ isValid: boolean; checksum?: string; runChecksum?: string }>
 */
export async function validateWorkflowWithChecksum(
  draftId: string | number | null,
  postMessage: PostMessageFn
): Promise<{ isValid: boolean; checksum?: string; runChecksum?: string }> {
  try {
    const response = await clientFetch(`/x/v1/comfy/draft/${draftId}/detail`);
    const { run_checksum, checksum: apiChecksum, content_url } = response.data || {};

    if (content_url) {
      const result = await new Promise<{ isValid: boolean; error?: string }>(resolve => {
        let settled = false;
        const handler = (event: MessageEvent) => {
          if (
            !settled &&
            event.data?.type === 'functionResult' &&
            event.data?.method === 'validateWorkflowNodes'
          ) {
            settled = true;
            window.removeEventListener('message', handler);
            resolve(event.data.result ?? { isValid: false });
          }
        };
        window.addEventListener('message', handler);
        postMessage('validateWorkflowNodes', { contentUrl: content_url });
        setTimeout(() => {
          if (!settled) {
            settled = true;
            window.removeEventListener('message', handler);
            resolve({ isValid: false, error: '校验超时' });
          }
        }, 10000);
      });
      if (!result.isValid) {
        return { isValid: false };
      }
    }

    return {
      isValid: true,
      checksum: apiChecksum,
      runChecksum: run_checksum,
    };
  } catch (error) {
    console.error('验证工作流失败:', error);
    return { isValid: false };
  }
}
