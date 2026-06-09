import { clientFetch } from './clientFetch';

/**
 * 获取工作流下载 URL（不传递 workflow，由 iframe 自行 fetch）
 * @param versionId 版本 ID
 * @param sign 签名
 * @returns 下载 URL
 */
export async function fetchWorkflowDownloadUrl(versionId: number, sign: string): Promise<string> {
  if (!versionId || !sign) {
    throw new Error('Missing required parameters: versionId and sign are required');
  }
  const result = await clientFetch(`/x/v1/files/temp-download/${sign}?version_id=${versionId}`, {
    method: 'GET',
  });
  if (result?.code !== 20000 || !result?.data?.url) {
    throw new Error(result?.message || 'Failed to get download URL');
  }
  return result.data.url;
}

/**
 * 获取工作流 JSON 内容
 * @param versionId 版本 ID
 * @param sign 签名
 * @returns 工作流 JSON 对象
 */
export async function fetchWorkflowJson(versionId: number, sign: string): Promise<any> {
  const downloadUrl = await fetchWorkflowDownloadUrl(versionId, sign);
  const response = await fetch(downloadUrl);

  if (!response.ok) {
    throw new Error(`Failed to fetch workflow: ${response.status}`);
  }

  // 尝试解析 JSON
  let workflowJson;
  try {
    workflowJson = await response.json();
  } catch {
    // 如果 Content-Type 不是 application/json，则获取文本内容并手动解析
    const textContent = await response.text();
    workflowJson = JSON.parse(textContent);
  }

  return workflowJson;
}
