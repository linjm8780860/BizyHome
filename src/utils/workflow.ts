import { calculateHash } from '@/components/common/upload/computeHash';
import { imageToOss } from '@/components/common/upload/imageToOss';
import { clientFetch } from '@/utils/clientFetch';
import { useWorkflowInfoStore } from '@/store/workflowInfoStore';
import { useWorkflowColorStore } from '@/store/workflowColorStore';

export async function saveWorkflowAndGetOssInfo(
  workflow: any,
  workflowId: string,
  type: number = 0
) {
  console.log('saveWorkflowAndGetOssInfo', workflow, workflowId);
  // 获取工作流颜色存储
  const { getWorkflowColors } = useWorkflowColorStore.getState();

  // 在保存前恢复原始节点颜色
  const originalColors = getWorkflowColors(workflowId);
  if (originalColors && workflow.nodes && workflow.nodes.length) {
    workflow.nodes.forEach((node: any) => {
      const nodeColors = originalColors.get(node.id);
      if (nodeColors) {
        node.color = nodeColors.color || undefined;
        node.bgcolor = nodeColors.bgcolor || undefined;
      }
    });
    console.log('已恢复原始节点颜色');
  }

  delete workflow.extra;
  let node_num = 0;
  if (workflow.nodes && workflow.nodes.length) {
    node_num = workflow.nodes.length;
  }
  const hashObj = await calculateHash(
    new File([JSON.stringify(workflow)], 'workflow.json', { type: 'application/json' })
  );
  const checksum = hashObj.sha256sum;

  if (checksum == sessionStorage.getItem('workflowHash')) {
    // 已经是最新的，不需要重复上传
    const result = {
      content_key: 'workflow.json',
      checksum,
      node_num,
      isNew: false,
    };
    useWorkflowInfoStore.getState().setWorkflowInfo(checksum, result.content_key);
    return result;
  }
  sessionStorage.setItem('workflowHash', checksum);
  const file = new File([JSON.stringify(workflow)], 'workflow.json', {
    type: 'application/json',
  });
  const res = await imageToOss(file, 'drafts');
  await clientFetch(`/x/v1/comfy/draft/${workflowId}/save`, {
    method: 'PUT',
    body: {
      content_key: res.ossTokenFile.object_key,
      node_num,
      checksum,
      type,
    },
  });
  console.log(res, 'res2222');

  const result = {
    content_key: res.ossTokenFile.object_key || '',
    checksum,
    node_num,
    isNew: true,
    md5_hash: res.md5Hash || null,
  };
  // 设置工作流信息到Store中
  useWorkflowInfoStore
    .getState()
    .setWorkflowInfo(checksum, result.content_key, res.md5Hash || null);
  return result;
}
