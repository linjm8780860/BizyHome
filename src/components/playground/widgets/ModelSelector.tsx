import React, { useState } from 'react';
import { Settings2, ChevronDown, X } from 'lucide-react';
import Cookies from 'js-cookie';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { usePlaygroundStore } from '../store/playgroundStore';

export const ModelSelector: React.FC = () => {
  const { schema, models, isLoadingModels, setSchema } = usePlaygroundStore();
  const [isModelOpen, setIsModelOpen] = useState(false);

  if (!schema) return null;

  return (
    <Dialog open={isModelOpen} onOpenChange={setIsModelOpen}>
      <DialogTrigger asChild>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black border border-white/20 hover:bg-slate-900 transition-colors text-xs font-medium text-slate-200 max-w-[200px]">
          {schema.icon_url ? (
            <img
              src={schema.icon_url}
              alt=""
              className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
            />
          ) : (
            <Settings2 className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate">{schema.display_name}</span>
          <ChevronDown className="w-4 h-4 opacity-50 shrink-0" />
        </button>
      </DialogTrigger>
      <DialogContent
        className="w-full max-w-[900px] p-0 bg-transparent border-none shadow-2xl"
        hideCloseButton
      >
        <div className="flex flex-col relative rounded-lg overflow-hidden pb-3 md:pb-6 border border-slate-800 bg-slate-950">
          {/* 头部 */}
          <div className="sticky top-0 z-10 flex items-center justify-between pl-7 pr-6 pt-6 pb-5 bg-transparent">
            <DialogTitle className="text-[20px] font-medium text-white">选择模型</DialogTitle>
            <DialogClose className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:text-white">
              <X className="h-6 w-6 absolute top-[-5px] right-[-5px]" />
              <span className="sr-only">关闭</span>
            </DialogClose>
          </div>

          {isLoadingModels ? (
            <div className="py-12 text-center text-xs text-slate-400">加载模型中...</div>
          ) : (
            <div className="h-[70dvh] md:h-[470px] overflow-y-auto pr-2 pl-3 scrollbar-custom relative z-10">
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 px-4 select-none">
                {models
                  .filter(model => {
                    const abtest = Cookies.get('abtest');
                    if (model.gray) {
                      return abtest === 'bza-849c108f-3d91-4600-ae04-65e6d0bc1345';
                    }
                    return true;
                  })
                  .map(model => {
                    const isActive = schema.id === model.id;
                    return (
                      <button
                        key={model.id}
                        onClick={() => {
                          setSchema(model);
                          setIsModelOpen(false);
                        }}
                        className={cn(
                          'group relative flex items-center rounded-[10px] pl-4 pr-3 py-3 gap-5 cursor-pointer transition-all duration-150 text-left overflow-hidden border min-h-[103px]',
                          isActive
                            ? 'bg-slate-900 border-[#AB81FF]'
                            : 'bg-slate-900 border-transparent hover:border-slate-700'
                        )}
                      >
                        {/* 图标容器 */}
                        <div className="w-[67px] h-[67px] rounded-[11.1667px] bg-slate-700 flex items-center justify-center flex-shrink-0 relative overflow-hidden ">
                          {model.icon_url ? (
                            <img
                              src={model.icon_url}
                              alt={model.display_name}
                              className="w-[40px] h-[40px] object-contain transition-transform duration-300 group-hover:scale-110"
                            />
                          ) : (
                            <Settings2 className="w-6 h-6 text-slate-400" />
                          )}
                        </div>

                        {/* 内容区域 */}
                        <div className="flex flex-col flex-1 min-w-0">
                          {/* 标题和 NEW 标签 */}
                          <div className="flex items-center gap-2">
                            <span className="text-[18px] font-semibold text-white truncate">
                              {model.display_name}
                            </span>
                            {model.new_tag && (
                              <span className="h-5 px-2 rounded-[10px] bg-[#FEB92E] text-slate-900 text-xs font-medium flex items-center justify-center">
                                new
                              </span>
                            )}
                          </div>

                          {/* 描述 */}
                          <div className="text-[12px] font-medium text-[#94A3B8] truncate mb-1.5">
                            {model.description || '支持多种场景渲染'}
                          </div>

                          {/* 标签 */}
                          {model.labels && (
                            <div className="flex gap-2 flex-wrap">
                              {model.labels.split(',').map((label, idx) => {
                                const trimLab = label.trim();
                                if (!trimLab) return null;
                                return (
                                  <span
                                    key={idx}
                                    className="h-4 px-2 rounded-[10px] bg-slate-600 text-white text-[11px] font-medium flex items-center justify-center"
                                  >
                                    {trimLab}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
