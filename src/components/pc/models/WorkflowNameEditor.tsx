import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTaskStore } from '@/store/taskStore';
import { clientFetch } from '@/utils/clientFetch';
import editTwotone from '@/assets/images/line-md--edit-twotone.svg';
import tdesignEnter from '@/assets/images/tdesign--enter.svg';

interface WorkflowNameEditorProps {
  workflowId: string | null;
}

export const WorkflowNameEditor: React.FC<WorkflowNameEditorProps> = ({ workflowId }) => {
  const [isEditName, setIsEditName] = useState(false);
  const { workflowJsonName, setWorkflowJsonName, getWorkflow } = useTaskStore();

  const handleSetWorkflowName = async (value: string) => {
    if (value.length > 0) {
      setWorkflowJsonName(value);
    } else {
      setWorkflowJsonName('未命名工作流');
    }

    if (workflowId) {
      await clientFetch(`/x/v1/comfy/draft/${workflowId}/rename`, {
        method: 'PUT',
        body: {
          name: value,
        },
      });
    }
  };

  const handleSaveClick = () => {
    const name = workflowJsonName?.trim() || '';
    if (name.length === 0) {
      handleSetWorkflowName('未命名工作流');
    } else {
      handleSetWorkflowName(name);
    }
    setIsEditName(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveClick();
    }
  };

  return (
    <div className="w-56 flex items-center gap-2">
      {isEditName ? (
        <span className="relative w-full h-6 flex items-center gap-1">
          <Input
            value={workflowJsonName || ''}
            onChange={e => setWorkflowJsonName(e.target.value)}
            onKeyPress={handleKeyPress}
            type="text"
            className="h-6"
            placeholder="请输入工作流名称"
            autoFocus
          />
          <Image
            src={tdesignEnter}
            onClick={handleSaveClick}
            alt="save"
            className="w-4 h-4 cursor-pointer"
          />
        </span>
      ) : (
        <span className="flex gap-2 items-center pl-2 w-full overflow-hidden text-ellipsis whitespace-nowrap">
          <span className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
            {workflowJsonName || '未命名工作流'}
          </span>
          <Image
            src={editTwotone}
            onClick={() => setIsEditName(true)}
            alt="edit"
            className="w-4 h-4 cursor-pointer"
          />
        </span>
      )}
      <Button className="text-white w-12 h-6" variant={'secondary'} onClick={() => getWorkflow()}>
        保存
      </Button>
    </div>
  );
};
