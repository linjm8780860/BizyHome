import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronsDown, Loader2 } from 'lucide-react';
import { usePlaygroundHistoryStore } from '../../store/usePlaygroundHistoryStore';

export const BackToBottomButton: React.FC = () => {
  const [isAtBottom, setIsAtBottom] = useState(true);
  const pollingTaskIds = usePlaygroundHistoryStore(state => state.pollingTaskIds);
  const sessionTotalTasks = usePlaygroundHistoryStore(state => state.sessionTotalTasks);
  const runningCount = pollingTaskIds.size;
  const completedCount = Math.max(0, sessionTotalTasks - runningCount);

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && typeof customEvent.detail.isAtBottom === 'boolean') {
        setIsAtBottom(customEvent.detail.isAtBottom);
      }
    };
    window.addEventListener('playground-scroll', handleScroll);
    return () => window.removeEventListener('playground-scroll', handleScroll);
  }, []);

  if (isAtBottom) return null;

  return (
    <AnimatePresence>
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.2 }}
        type="button"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('playground-scroll-to-bottom'));
        }}
        className="absolute -top-[48px] right-2 md:right-4 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#1E1E2E] border border-white/10 shadow-xl text-xs font-medium transition-colors hover:bg-[#334156] cursor-pointer text-slate-300 pointer-events-auto whitespace-nowrap z-50"
      >
        {runningCount > 0 && (
          <div className="flex items-center gap-1.5 pr-2.5 mr-0.5 border-r border-white/10 text-slate-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
            <span>
              {completedCount}/{sessionTotalTasks} 生成中...
            </span>
          </div>
        )}
        <div
          className={`flex items-center gap-1.5 ${isAtBottom ? 'opacity-40' : 'text-slate-300'}`}
        >
          回到底部
          <ChevronsDown className="w-3.5 h-3.5 opacity-60" />
        </div>
      </motion.button>
    </AnimatePresence>
  );
};
