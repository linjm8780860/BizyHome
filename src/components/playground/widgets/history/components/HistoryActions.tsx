import React, { useState, useRef, useEffect } from 'react';
import { MoreHorizontal, Trash2, XCircle, Ban, Edit3, RotateCcw } from 'lucide-react';
import { PlaygroundTaskDetail } from '../../../types/api';
import { usePlaygroundHistoryStore } from '../../../store/usePlaygroundHistoryStore';
import { usePlaygroundStore } from '../../../store/playgroundStore';
import { playgroundService } from '@/services/playgroundService';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { vConfirm } from '@/components/vConfirm';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import {
  PLAYGROUND_PENDING_TASK_STATUSES,
  PlaygroundImplementType,
} from '@/components/playground/constants';

export const HistoryActions = ({ task }: { task: PlaygroundTaskDetail }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [interruptOpen, setInterruptOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isReproducing, setIsReproducing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const reproducingRef = useRef(false);
  const reproducingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const removeTask = usePlaygroundHistoryStore(state => state.removeTask);
  const updateTask = usePlaygroundHistoryStore(state => state.updateTask);
  const restoreFromTask = usePlaygroundStore(state => state.restoreFromTask);

  const scrollPlaygroundToBottom = () => {
    requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('playground-scroll-to-bottom'));
    });
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (reproducingTimerRef.current) {
        clearTimeout(reproducingTimerRef.current);
      }
    };
  }, []);

  const handleEdit = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);

    window.dispatchEvent(new CustomEvent('playground-expand-shell'));

    const success = await restoreFromTask(task);
    if (!success) {
      showErrorToast('重载失败，模型可能已下线');
      return;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    // showSuccessToast('参数已还原，可直接编辑');
  };

  const handleReproduce = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);

    if (reproducingRef.current) return;
    reproducingRef.current = true;
    setIsReproducing(true);

    try {
      const payload =
        typeof task.request_params === 'string'
          ? JSON.parse(task.request_params)
          : task.request_params;

      const res = await playgroundService.submitTask(payload);

      const { usePlaygroundHistoryStore } = await import(
        '../../../store/usePlaygroundHistoryStore'
      );
      usePlaygroundHistoryStore.getState().addNewTask({
        id: res.id,
        status: 'Pending',
        created_at: Date.now(),
        media_type: task.media_type,
        request_params: payload,
        playground: task.playground,
      } as any);

      // showSuccessToast('任务已重新提交');
      scrollPlaygroundToBottom();
    } catch (err: any) {
      console.error(err);
    } finally {
      reproducingTimerRef.current = setTimeout(() => {
        reproducingRef.current = false;
        setIsReproducing(false);
        reproducingTimerRef.current = null;
      }, 500);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);

    const isConfirm = await vConfirm('确定要彻底删除该创作记录吗？');
    if (!isConfirm) return;

    try {
      await playgroundService.deleteTask(task.id);
      removeTask(task.id);
      showSuccessToast('已删除记录');
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancel = async () => {
    setCancelOpen(false);
    setIsCancelling(true);

    try {
      const latestTask = await playgroundService.getTaskStatus(task.id);
      if (latestTask.status === 'Running') {
        updateTask(task.id, t => ({ ...t, status: 'Running' }));
        return;
      }
      if (!PLAYGROUND_PENDING_TASK_STATUSES.includes(latestTask.status)) {
        updateTask(task.id, t => ({ ...t, status: latestTask.status }));
        return;
      }

      await playgroundService.cancelTask(task.id);
      updateTask(task.id, t => ({ ...t, status: 'Canceled' }));
      showSuccessToast('任务已取消');
    } catch (err) {
      console.error(err);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleInterrupt = async () => {
    setInterruptOpen(false);

    try {
      await playgroundService.interruptTask(task.id);
      updateTask(task.id, t => ({ ...t, status: 'Canceled' }));
      showSuccessToast('任务已手工中止');
    } catch (err) {
      console.error(err);
    }
  };

  const isPending = PLAYGROUND_PENDING_TASK_STATUSES.includes(task.status);
  const isRunning = task.status === 'Running';
  const canInterrupt = isRunning && task.implement_type === PlaygroundImplementType.COMFY_TASK;

  return (
    <div className="flex items-center gap-2" ref={menuRef}>
      {!isPending && !isRunning && (
        <>
          <button
            type="button"
            onClick={handleEdit}
            className="h-8 px-3 flex items-center gap-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground text-xs font-medium transition-colors shadow-sm"
          >
            <Edit3 size={14} />
            <span>重新编辑</span>
          </button>
          <button
            type="button"
            onClick={handleReproduce}
            disabled={isReproducing}
            className="h-8 px-3 flex items-center gap-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground text-xs font-medium transition-colors shadow-sm disabled:opacity-50"
          >
            <RotateCcw size={14} className={isReproducing ? 'animate-spin' : ''} />
            <span>{isReproducing ? '提交中...' : '再次生成'}</span>
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setIsOpen(!isOpen);
              }}
              className={`w-8 h-8 flex items-center justify-center rounded-lg border border-border transition-colors 
                ${isOpen ? 'bg-muted text-foreground' : 'hover:bg-muted text-muted-foreground'} shadow-sm`}
              title="更多操作"
            >
              <MoreHorizontal size={16} />
            </button>

            {isOpen && (
              <div className="absolute left-full top-0 -translate-y-1 ml-1 w-36 bg-background border border-border/80 shadow-lg rounded-xl overflow-hidden z-50 text-sm py-1">
                <button
                  className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-destructive/5 text-left transition-colors text-[#ef4445]"
                  onClick={handleDelete}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>删除记录</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {isPending && (
        <Popover open={cancelOpen} onOpenChange={setCancelOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={isCancelling}
              className="h-8 px-3 flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-[#ef4445] text-xs font-medium transition-colors shadow-sm disabled:opacity-50"
            >
              <Ban size={14} />
              <span>{isCancelling ? '取消中...' : '取消任务'}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="center"
            side="top"
            sideOffset={8}
            className="w-max p-0.5 rounded-full bg-[#1c222b] border border-[#2a313d] text-white shadow-2xl animate-in fade-in zoom-in duration-200"
          >
            <div className="flex items-center px-4 py-1.5 gap-4">
              <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
                确定取消生成？
              </span>
              <div className="w-[1px] h-3 bg-[#2a313d]" />
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setCancelOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-200 transition-colors font-medium"
                >
                  不取消
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="text-xs text-sky-400 hover:text-sky-300 transition-colors font-bold"
                >
                  取消
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      )}

      {canInterrupt && (
        <Popover open={interruptOpen} onOpenChange={setInterruptOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="h-8 px-3 flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-[#ef4445] text-xs font-medium transition-colors shadow-sm"
            >
              <XCircle size={14} />
              <span>中止生成</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="center"
            side="top"
            sideOffset={8}
            className="w-max p-0.5 rounded-full bg-[#1c222b] border border-[#2a313d] text-white shadow-2xl animate-in fade-in zoom-in duration-200"
          >
            <div className="flex items-center px-4 py-1.5 gap-4">
              <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
                确定中止正在运行的任务吗？
              </span>
              <div className="w-[1px] h-3 bg-[#2a313d]" />
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setInterruptOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-200 transition-colors font-medium"
                >
                  再想想
                </button>
                <button
                  type="button"
                  onClick={handleInterrupt}
                  className="text-xs text-sky-400 hover:text-sky-300 transition-colors font-bold"
                >
                  确认中止
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
};
