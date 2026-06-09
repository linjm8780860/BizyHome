'use client';

import React from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { usePlaygroundStore } from '../store/playgroundStore';
import { InputMaterialsWidget } from '../widgets/materials/InputMaterialsWidget';
import { PrompterWidget } from '../widgets/PrompterWidget';
import { cn } from '@/lib/utils';
import { PlaygroundToolbar } from './PlaygroundToolbar';
import { PromptTranslatorWidget } from '../widgets/prompter/PromptTranslatorWidget';
import { SubmitButton } from '../widgets/SubmitButton';
import { isComponentVisible } from '../utils/materials';

const PlaygroundShellSkeleton: React.FC = () => {
  return (
    <div className="w-full max-w-[66rem] mx-auto flex justify-center">
      <div className="relative flex flex-col items-start rounded-xl md:rounded-[28px] overflow-hidden px-1 pt-3 gap-2 w-full max-h-[294px] animate-pulse">
        <div className="flex-1 flex items-start w-full px-4 md:px-6 overflow-hidden pb-2">
          <div className="flex flex-row md:flex-row gap-4 md:gap-6 items-start w-full pt-1">
            <div className="flex-shrink-0 w-[130px] h-[100px] rounded-2xl bg-[#1C1F26]" />
            <div className="flex-1 rounded-2xl w-full h-[100px] bg-[#1C1F26]" />
          </div>
        </div>
        <div className="px-4 pb-6 pt-2 w-full animate-pulse">
          <div className="flex items-center w-full min-w-0 gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="h-[38px] w-[108px] rounded-xl bg-[#1C1F26]" />
              <div className="h-[38px] w-[120px] rounded-xl bg-[#1C1F26]" />
              <div className="h-[38px] w-[140px] rounded-xl bg-[#1C1F26]" />
            </div>
            <div className="flex items-center gap-2 shrink-0 pl-4 ml-auto">
              <div className="h-[38px] w-[38px] rounded-xl bg-[#1C1F26]" />
              <div className="h-[38px] w-[88px] rounded-xl bg-[#1C1F26]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PlaygroundShell: React.FC<{ isMini?: boolean; onExpand?: () => void }> = ({
  isMini = false,
  onExpand,
}) => {
  const {
    schema,
    formData,
    uiState,
    assets,
    setActiveLayoutId,
    addAsset,
    removeAsset,
    updateAsset,
    setPrompt,
  } = usePlaygroundStore();

  if (!schema) return <PlaygroundShellSkeleton />;

  const activeLayoutId = uiState.activeLayoutId;
  const inputMaterialsConfig = schema.payloads?.find(
    (p: any) => p.component === 'input_materials'
  )?.config;

  return (
    <MotionConfig transition={{ type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.2 }}>
      <div className="w-full mx-auto flex justify-center perspective-[1000px]">
        <motion.div
          layout
          initial={false}
          animate={{
            backgroundColor: isMini ? '#15151A' : '#000000',
            borderColor: isMini ? 'rgba(255,255,255,0.1)' : '#AF87FF',
            borderRadius: isMini ? '24px' : '28px',
          }}
          onClick={isMini ? onExpand : undefined}
          className={cn(
            'relative flex flex-col items-start overflow-hidden origin-bottom will-change-[width,height,transform] border',
            isMini
              ? 'max-w-4xl w-full min-h-[56px] shadow-[0_0_15px_rgba(175,135,255,0.05)] hover:border-white/20'
              : 'max-w-5xl w-full shadow-[0_0_15px_rgba(175,135,255,0.15)] max-h-[294px]'
          )}
        >
          {/* 1. Main Content Area */}
          <motion.div
            layout
            className={cn(
              'w-full flex items-start flex-1 overflow-hidden',
              isMini ? 'py-2 px-3' : 'py-2 pt-[9px] px-4 md:px-4'
            )}
          >
            <div
              className={cn(
                'flex w-full',
                isMini
                  ? 'flex-row gap-4 items-center pr-28'
                  : 'flex-col md:flex-row gap-2 md:gap-4 items-start'
              )}
            >
              {/* Left: Materials */}
              {inputMaterialsConfig && (
                <motion.div
                  layout="position"
                  className={cn(
                    'relative z-50 shrink-0 flex justify-start origin-left',
                    isMini ? 'items-center' : 'items-start md:self-stretch md:items-end'
                  )}
                  onClick={e => {
                    if (isMini) e.stopPropagation();
                  }}
                >
                  <InputMaterialsWidget
                    options={inputMaterialsConfig.supported_materials}
                    activeLayoutId={activeLayoutId}
                    onLayoutChange={setActiveLayoutId}
                    assets={assets}
                    onAddAsset={addAsset}
                    onRemoveAsset={removeAsset}
                    onUpdateAsset={updateAsset}
                    isMini={isMini}
                  />
                </motion.div>
              )}

              {/* Right: Prompter */}
              <motion.div
                layout="position"
                className={cn(
                  'flex-1 min-w-0 relative z-10 basis-[0px]',
                  isMini
                    ? 'w-full h-[22px] overflow-hidden'
                    : 'w-full max-h-[220px] overflow-y-auto overflow-x-hidden hide-scroll pt-1'
                )}
              >
                <PrompterWidget
                  widgetId="prompter"
                  schema={
                    schema.payloads?.find(
                      (p: any) =>
                        p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
                    )?.config
                  }
                  value={formData.prompt}
                  onChange={setPrompt}
                  hideHeader={true}
                  hideCounter={true}
                  className="w-full h-full flex-1 min-w-0"
                  smartPrompterClassName={cn(
                    'border-none shadow-none p-0 focus-within:ring-0 dark:bg-transparent text-white placeholder:text-slate-400 w-full h-full min-w-0 break-words',
                    isMini
                      ? '!min-h-0 pointer-events-none [&_.mention-pill]:pointer-events-auto [&_.tiptap]:overflow-hidden [&_.tiptap_p]:text-slate-300 [&_.tiptap_p]:text-[14px] [&_.tiptap_p]:leading-snug [&_.tiptap_p]:line-clamp-1'
                      : 'mt-1.5 min-h-[80px] text-sm leading-relaxed'
                  )}
                />
              </motion.div>
            </div>
          </motion.div>

          {/* 2. Bottom Toolbar */}
          <motion.div
            layout
            initial={false}
            animate={{
              opacity: isMini ? 0 : 1,
              maxHeight: isMini ? 0 : 86,
              paddingTop: isMini ? 0 : 8,
              paddingBottom: isMini ? 0 : 24,
            }}
            className={cn(
              'w-full origin-top overflow-hidden',
              isMini && 'pointer-events-none',
              'px-4'
            )}
          >
            <div className="w-full min-w-0 pr-[90px] overflow-hidden">
              {/* Left Group */}
              <div className="scrollbar-hidden overflow-x-auto overflow-y-hidden">
                <div className="flex w-max min-w-full items-center gap-2 flex-nowrap">
                  <PlaygroundToolbar isMini={isMini} />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Absolute Submit / Translate */}
          {isMini ? (
            <div className="absolute top-0 right-3 h-full flex items-center z-50 pointer-events-none">
              <motion.div
                layoutId="submit-btn"
                className="flex items-center gap-2 pointer-events-auto"
              >
                <div className="shrink-0" onClick={e => e.stopPropagation()}>
                  <SubmitButton />
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="absolute bottom-[23px] right-4 z-50">
              <motion.div layoutId="submit-btn" className="flex items-center gap-2">
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  className="overflow-hidden origin-right"
                >
                  <PromptTranslatorWidget />
                </motion.div>
                <div className="shrink-0">
                  <SubmitButton />
                </div>
              </motion.div>
            </div>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
};
