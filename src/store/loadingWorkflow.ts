import { create } from 'zustand';

interface localFile {
  workflowJson: any;
  setWorkflowJson: (value: any) => void;
  workflowJsonName: string;
  setWorkflowJsonName: (value: string) => void;
}

export const useLocalFile = create<localFile>(set => ({
  workflowJson: {},
  setWorkflowJson: (value: any) => set({ workflowJson: value }),
  workflowJsonName: '',
  setWorkflowJsonName: (value: string) => set({ workflowJsonName: value }),
}));
