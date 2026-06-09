import React from 'react';
import { Sparkles, FolderUp } from 'lucide-react';

interface CreateWorkflowDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateBlank: (create_mode: string) => void;
  onOpenLocal: () => void;
}

export default function CreateWorkflowDialog({
  isOpen,
  onClose,
  onCreateBlank,
  onOpenLocal,
}: CreateWorkflowDialogProps) {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 flex justify-center items-center z-50 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-96" onClick={e => e.stopPropagation()}>
        <h2 className="text-center text-2xl font-bold text-white">创建新的工作流</h2>
        <p className="text-center text-sm text-slate-400 mt-4">选择你想要的开始的方式</p>
        <div className="flex justify-center items-center gap-4 mt-8">
          <div
            onClick={() => onCreateBlank('DEFAULT')}
            className="flex flex-col items-center gap-2 cursor-pointer hover:scale-105 transition-all duration-300 p-10 bg-purple-900/20 rounded-xl border border-slate-700 hover:border-purple-500 hover:shadow-[0_0_15px_rgba(168,85,247,0.4)]"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-purple-800 to-purple-400 flex justify-center items-center rounded-xl">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-sm font-bold text-white mt-2">新建工作流</h3>
          </div>
          <div
            onClick={onOpenLocal}
            className="flex flex-col items-center gap-2 cursor-pointer hover:scale-105 transition-all duration-300 p-10 bg-blue-900/20 rounded-xl border border-slate-700 hover:border-blue-500 hover:shadow-[0_0_15px_rgba(59,130,246,0.4)]"
          >
            <div className="w-24 h-24 bg-gradient-to-bl from-blue-800 to-blue-400 flex justify-center items-center rounded-xl">
              <FolderUp className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-sm font-bold text-white mt-2">打开本地工作流</h3>
          </div>
        </div>
      </div>
    </div>
  );
}
