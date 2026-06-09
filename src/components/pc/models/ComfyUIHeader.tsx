import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { WorkflowNameEditor } from './WorkflowNameEditor';
import { ComfyUIToolbar } from './ComfyUIToolbar';
import { ComfyUIActionButtons } from './ComfyUIActionButtons';
import chevronLeft from '@/assets/images/chevron-left.svg';

interface ComfyUIHeaderProps {
  workflowId: string | null;
  detail: any;
  onUploadWorkflow: () => void;
  onConvertToBizyAir: () => void;
  onRunWorkflow: () => void;
  onPublish: () => void;
}

export const ComfyUIHeader: React.FC<ComfyUIHeaderProps> = ({
  workflowId,
  detail,
  onUploadWorkflow,
  onConvertToBizyAir,
  onRunWorkflow,
  onPublish,
}) => {
  const router = useRouter();

  const handleBack = () => {
    // 检查是否有浏览历史记录
    const hasHistory = window.history.length > 1;

    // 检查来源页面是否为同域
    const referrer = document.referrer;
    const currentOrigin = window.location.origin;
    const isSameOrigin = referrer && new URL(referrer).origin === currentOrigin;

    // 如果有历史记录且是同域，则返回上一页；否则跳转到 workbench
    if (hasHistory && isSameOrigin) {
      router.back();
    } else {
      router.push('/workbench');
    }
  };

  return (
    <div className="w-screen h-14 flex justify-between items-center pl-1 pr-6 box-border bg-slate-950 border-b border-slate-800">
      <div className="flex gap-2 items-center">
        <Button
          className="w-10 h-10 p-0 bg-slate-900 hover:bg-slate-950 text-white"
          variant="outline"
          onClick={handleBack}
        >
          <Image src={chevronLeft} alt="back" className="w-4 h-4 cursor-pointer" />
        </Button>
        <WorkflowNameEditor workflowId={workflowId} />
      </div>

      <ComfyUIToolbar onUploadWorkflow={onUploadWorkflow} onConvertToBizyAir={onConvertToBizyAir} />

      <ComfyUIActionButtons detail={detail} onRunWorkflow={onRunWorkflow} onPublish={onPublish} />
    </div>
  );
};
