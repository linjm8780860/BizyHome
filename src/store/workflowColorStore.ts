import { create } from 'zustand';

// 节点颜色信息接口
interface NodeColorInfo {
  color: string | null;
  bgcolor: string | null;
}
// 工作流颜色存储接口
interface WorkflowColorStore {
  // 存储工作流ID对应的节点颜色信息
  workflowColors: Map<string, Map<number, NodeColorInfo>>;
  // 保存工作流的节点颜色信息
  saveWorkflowColors: (workflowId: string, nodeColors: Map<number, NodeColorInfo>) => void;
  // 获取工作流的节点颜色信息
  getWorkflowColors: (workflowId: string) => Map<number, NodeColorInfo> | undefined;
  // 清除工作流的颜色信息
  clearWorkflowColors: (workflowId: string) => void;
  // 清除所有颜色信息
  clearAllColors: () => void;
}
export const useWorkflowColorStore = create<WorkflowColorStore>((set, get) => ({
  workflowColors: new Map(),

  saveWorkflowColors: (workflowId: string, nodeColors: Map<number, NodeColorInfo>) => {
    set(state => {
      const newWorkflowColors = new Map(state.workflowColors);
      newWorkflowColors.set(workflowId, nodeColors);
      return { workflowColors: newWorkflowColors };
    });
  },

  getWorkflowColors: (workflowId: string) => {
    return get().workflowColors.get(workflowId);
  },

  clearWorkflowColors: (workflowId: string) => {
    set(state => {
      const newWorkflowColors = new Map(state.workflowColors);
      newWorkflowColors.delete(workflowId);
      return { workflowColors: newWorkflowColors };
    });
  },

  clearAllColors: () => {
    set({ workflowColors: new Map() });
  },
}));
