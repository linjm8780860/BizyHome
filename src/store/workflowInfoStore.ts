import { create } from 'zustand';

interface WorkflowInfoState {
  checksum: string | null;
  contentKey: string | null;
  md5Hash: string | null;
  publishRunChecksum: string | null;
  setChecksum: (checksum: string | null) => void;
  setContentKey: (contentKey: string | null) => void;
  setMd5Hash: (md5Hash: string | null) => void;
  setPublishRunChecksum: (checksum: string | null) => void;
  setWorkflowInfo: (
    checksum: string | null,
    contentKey: string | null,
    md5Hash?: string | null
  ) => void;
  clearWorkflowInfo: () => void;
}

export const useWorkflowInfoStore = create<WorkflowInfoState>(set => ({
  checksum: null,
  contentKey: null,
  md5Hash: null,
  publishRunChecksum: null,
  setChecksum: (checksum: string | null) => set({ checksum }),
  setContentKey: (contentKey: string | null) => set({ contentKey }),
  setMd5Hash: (md5Hash: string | null) => set({ md5Hash }),
  setPublishRunChecksum: (checksum: string | null) => set({ publishRunChecksum: checksum }),
  setWorkflowInfo: (checksum: string | null, contentKey: string | null, md5Hash?: string | null) =>
    set(prev => ({
      checksum,
      contentKey,
      md5Hash: md5Hash === undefined ? prev.md5Hash : md5Hash,
    })),
  clearWorkflowInfo: () => set({ checksum: null, contentKey: null, md5Hash: null }),
}));
