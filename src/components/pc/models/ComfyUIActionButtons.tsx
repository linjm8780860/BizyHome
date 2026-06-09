import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
// import { useTaskStore } from '@/store/taskStore';
import { Loader, Plus } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';
import HomeHead from '@/components/pc/models/homeHead';
import iconPlay from '@/assets/images/solar--play-outline.svg';

interface ComfyUIActionButtonsProps {
  detail: any;
  onRunWorkflow: () => void;
  onPublish: () => void;
}

export const ComfyUIActionButtons: React.FC<ComfyUIActionButtonsProps> = ({
  detail,
  onRunWorkflow,
  onPublish,
}) => {
  const [runBtnClick, setRunBtnClick] = useState(false);

  const handleRunClick = () => {
    setRunBtnClick(true);
    setTimeout(() => {
      setRunBtnClick(false);
    }, 2000);
    onRunWorkflow();
  };

  return (
    <div className="flex gap-2 items-center justify-between">
      <Button
        disabled={runBtnClick}
        onClick={handleRunClick}
        className="rounded-full h-8 bg-purple-700 hover:bg-purple-600 text-white flex gap-2 items-center"
      >
        {runBtnClick ? (
          <Loader className="w-3 h-3 animate-spin stroke-white stroke-1" />
        ) : (
          <Image src={iconPlay} alt="play" className="w-3 h-3 cursor-pointer" />
        )}
        运行
      </Button>

      {!detail?.run_succeed_at ? (
        <VTooltip content="您需要先运行工作流才可以使用该功能">
          <Button className="rounded-full h-8 bg-purple-700/20 hover:bg-purple-700/20 text-white/50 flex gap-2 items-center border border-purple-700/60">
            <Plus className="w-3 h-3" />
            发布
          </Button>
        </VTooltip>
      ) : (
        <Button
          onClick={onPublish}
          className="rounded-full h-8 bg-purple-700/30 hover:bg-purple-600/60 text-white flex gap-2 items-center border border-purple-700"
        >
          <Plus className="w-3 h-3" />
          发布
        </Button>
      )}

      <HomeHead isMini={true} />
    </div>
  );
};
