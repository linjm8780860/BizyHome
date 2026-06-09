import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Trash2, CopyCheck, LogOut } from 'lucide-react';
import { vConfirm } from '@/components/vConfirm';

interface BatchOperationBarProps {
  isBatchMode: boolean;
  selectedCount: number;
  isSelectAll: boolean;
  onSelectAllChange: (checked: boolean) => void;
  onExitBatchMode: () => void;
  onEnterBatchMode: () => void;
  onDeleteSelected: () => void;
}

export default function BatchOperationBar({
  isBatchMode,
  selectedCount,
  isSelectAll,
  onSelectAllChange,
  onExitBatchMode,
  onEnterBatchMode,
  onDeleteSelected,
}: BatchOperationBarProps) {
  if (!isBatchMode) {
    return (
      <div
        onClick={onEnterBatchMode}
        className="flex items-center gap-2 px-3 h-[32px] rounded-[8px] cursor-pointer hover:bg-slate-800/60 transition-all group"
      >
        <CopyCheck className="w-4 h-4 text-slate-400 group-hover:text-slate-100" />
        <span className="text-slate-100 text-[14px] font-medium group-hover:text-slate-100">
          批量操作
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center h-[36px] rounded-xl bg-slate-800/50 border border-slate-700/30 px-3 gap-4 backdrop-blur-sm shadow-lg">
        <div className="flex items-center gap-2">
          <Checkbox
            id="select-all"
            checked={isSelectAll}
            onCheckedChange={checked => onSelectAllChange(!!checked)}
            className="w-4 h-4 rounded-md border-slate-500 data-[state=checked]:bg-[#6E29F6] data-[state=checked]:border-[#6E29F6]"
          />
          <Label
            htmlFor="select-all"
            className="text-slate-200 text-[14px] font-medium cursor-pointer whitespace-nowrap leading-none"
          >
            全选
          </Label>
        </div>

        <span className="text-[14px] text-slate-400 font-medium leading-none whitespace-nowrap">
          已选择 {selectedCount} 项
        </span>

        {selectedCount > 0 && (
          <button
            onClick={() => {
              vConfirm(`确定要删除选中的 ${selectedCount} 个工作流吗？此操作无法恢复。`, {
                confirmText: '确认删除',
                cancelText: '取消',
                confirmColor: 'bg-red-500',
              }).then(res => {
                if (res) onDeleteSelected();
              });
            }}
            className="text-red-400 hover:text-red-300 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <button
        onClick={onExitBatchMode}
        className="flex items-center gap-2 px-3 h-[32px] rounded-lg cursor-pointer hover:bg-slate-800/40 transition-all group text-slate-100 hover:text-red-400"
      >
        <LogOut className="w-4 h-4" />
        <span className="text-[14px] font-medium leading-none">退出批量操作</span>
      </button>
    </div>
  );
}
