import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTaskStore } from '@/store/taskStore';
import { vConfirm } from '@/components/vConfirm';
import VTooltip from '@/components/pc/models/vTooltip';
import uploadCloud from '@/assets/images/upload-cloud.svg';
import downloadCloud from '@/assets/images/download-cloud.svg';
import deleteIcon from '@/assets/images/material-symbols--delete-outline-rounded.svg';
import reloadIcon from '@/assets/images/full-screen.svg';
import communityIcon from '@/assets/images/community.svg';
import convertToBizyAirIcon from '@/assets/images/bizyair-node.svg';
import aiChatIcon from '@/assets/images/ai-chat.svg';

interface ComfyUIToolbarProps {
  onUploadWorkflow: () => void;
  onConvertToBizyAir: () => void;
}

export const ComfyUIToolbar: React.FC<ComfyUIToolbarProps> = ({
  //   onUploadWorkflow,
  onConvertToBizyAir,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const {
    saveWorkflow,
    saveApiJson,
    clearCanvas,
    fitView,
    clickCommunity,
    clickAssistant,
    loadWorkflow,
  } = useTaskStore();

  const handleUploadWorkflow = async () => {
    const res = await vConfirm('该操作会清空现在的画布，确定上传吗？', {
      cancelText: '再想想',
    });
    if (!res) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      if (e.target?.files?.[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = e => {
          const json = JSON.parse(e.target?.result as string);
          loadWorkflow(json);
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  return (
    <div className="flex items-center gap-1">
      <VTooltip content="上传">
        <Button
          onClick={handleUploadWorkflow}
          className="cursor-pointer rounded-full h-8 bg-slate-950 hover:bg-slate-800"
        >
          <Image src={uploadCloud} alt="upload" className="w-4 h-4 cursor-pointer" />
        </Button>
      </VTooltip>

      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button className="cursor-pointer rounded-full h-8 bg-slate-950 hover:bg-slate-800">
            <Image src={downloadCloud} alt="download" className="w-4 h-4 cursor-pointer" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[176px] p-2 bg-slate-800">
          <div className="w-40 flex flex-col gap-2">
            <Button
              onClick={() => {
                saveWorkflow();
                setPopoverOpen(false);
              }}
              className="rounded-sm h-8 bg-slate-950 hover:bg-slate-900 text-white flex gap-2 items-center"
            >
              导出工作流
            </Button>
            <Button
              onClick={() => {
                saveApiJson();
                setPopoverOpen(false);
              }}
              className="rounded-sm h-8 bg-slate-950 hover:bg-slate-900 text-white flex gap-2 items-center"
            >
              导出工作流API
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <VTooltip content="清空">
        <Button
          onClick={() => clearCanvas()}
          className="rounded-full h-8 bg-slate-950 hover:bg-slate-800"
        >
          <Image src={deleteIcon} alt="clear" className="w-4 h-4 cursor-pointer" />
        </Button>
      </VTooltip>

      <VTooltip content="重置">
        <Button onClick={fitView} className="rounded-full h-8 bg-slate-950 hover:bg-slate-800">
          <Image src={reloadIcon} alt="fit" className="w-4 h-4 cursor-pointer" />
        </Button>
      </VTooltip>

      <VTooltip content="社区">
        <Button
          className="rounded-full h-8 bg-slate-950 hover:bg-slate-800"
          onClick={() => clickCommunity()}
        >
          <Image src={communityIcon} alt="community" className="w-3.5 h-3.5 cursor-pointer" />
        </Button>
      </VTooltip>

      <VTooltip content="转换为BizyAir节点">
        <Button
          className="rounded-full h-8 bg-slate-950 hover:bg-slate-800"
          onClick={onConvertToBizyAir}
        >
          <Image src={convertToBizyAirIcon} alt="convert" className="w-4 h-4 cursor-pointer" />
        </Button>
      </VTooltip>

      <VTooltip content="BizyBot">
        <Button
          className="rounded-full h-8 bg-slate-950 hover:bg-slate-800"
          onClick={() => clickAssistant()}
        >
          <Image src={aiChatIcon} alt="chat" className="w-4 h-4 cursor-pointer" />
        </Button>
      </VTooltip>
    </div>
  );
};
