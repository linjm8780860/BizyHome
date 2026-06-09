import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { buildWorkbenchReturnUrl } from '@/utils/workbenchNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import HomeHead from '@/components/pc/models/homeHead';
import editTwotone from '@/assets/images/line-md--edit-twotone.svg';
import tdesignEnter from '@/assets/images/tdesign--enter.svg';
import downloadCloud from '@/assets/images/download-cloud.svg';
import uploadCloud from '@/assets/images/upload-cloud.svg';
import reloadIcon from '@/assets/images/full-screen.svg';
import convertToBizyAirIcon from '@/assets/images/bizyair-node.svg';
import feedbackIcon from '@/assets/images/feedbackIcon.svg';
import qqIcon from '@/assets/images/QQ.svg';
import qqCode from '@/assets/images/qq-code.jpg';
import changeLog from '@/assets/images/changelog.svg';
import deleteIcon from '@/assets/images/material-symbols--delete-outline-rounded.svg';
import chevronLeft from '@/assets/images/chevron-left.svg';
import communityIcon from '@/assets/images/community.svg';
import VTooltip from '@/components/pc/models/vTooltip';
import { Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import RunWithQueueButton from '@/components/pc/models/RunWithQueueButton';
import { vConfirm } from '@/components/vConfirm';
import { useToast } from '@/components/ui/use-toast';
import { clientFetch } from '@/utils/clientFetch';
import { useTaskStore } from '@/store/taskStore';
import { isWorkflowValid } from '@/utils/utils';

interface ComfyUIHeaderProps {
  // 工作流基本信息
  workflowId: string | null;

  // 模式状态
  isEditAppMode: boolean;
  isEditWorkflowMode: boolean;
  isExportMode: boolean;

  // 业务回调 (需要 page 层面的状态或逻辑)
  convertToBizyAir: (isBizyAir: boolean) => void;
  callCustomSocket: () => void;
  handlePublishBtnClick: () => void;
  handleUpdateBtnClick: () => void;
  setShowExportDialog: (show: boolean) => void;
  clickCommunity: () => void;
  clickAssistant: () => void;
}

const ComfyUIHeader: React.FC<ComfyUIHeaderProps> = ({
  workflowId,
  isEditAppMode,
  isEditWorkflowMode,
  isExportMode,
  convertToBizyAir,
  callCustomSocket,
  handlePublishBtnClick,
  handleUpdateBtnClick,
  clickCommunity,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  // 从 taskStore 获取方法和状态
  const {
    loadWorkflow,
    getWorkflow,
    saveWorkflow,
    saveApiJson,
    clearCanvas,
    fitView,
    workflowJsonName,
    setWorkflowJsonName,
  } = useTaskStore();

  // 组件内部状态
  const [isEditName, setIsEditName] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [convertPopoverOpen, setConvertPopoverOpen] = useState(false);
  const [qqPopoverOpen, setQqPopoverOpen] = useState(false);

  const toBack = () => {
    const fromFolderId = searchParams?.get('from_folder_id');
    if (fromFolderId != null && fromFolderId !== '') {
      const folderId = parseInt(fromFolderId, 10);
      if (!Number.isNaN(folderId)) {
        router.push(buildWorkbenchReturnUrl(folderId));
        return;
      }
    }
    router.back();
  };

  const handleSetWorkflowName = async (value: string) => {
    if (value.length > 0) {
      setWorkflowJsonName(value);
    } else {
      setWorkflowJsonName('未命名工作流');
    }

    await clientFetch(`/x/v1/comfy/draft/${workflowId}/rename`, {
      method: 'PUT',
      body: {
        name: value,
      },
    });
  };

  const confirmWorkflowName = () => {
    const name = workflowJsonName?.trim() || '';
    handleSetWorkflowName(name.length === 0 ? '未命名工作流' : name);
    setIsEditName(false);
  };

  const saveWorkflowWithoutToast = () => {
    getWorkflow(workflowId);
  };

  const uploadWorkflow = async () => {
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
        if (file.size > 10 * 1024 * 1024) {
          toast({
            title: '文件大小超过10MB',
            description: '请检查文件大小',
            className: 'bg-red-500/60 text-white border-red-600',
            duration: 3000,
          });
          return;
        }
        const reader = new FileReader();
        reader.onload = e => {
          if (isWorkflowValid(e.target?.result as string)) {
            const json = JSON.parse(e.target?.result as string);
            loadWorkflow(json);
          } else {
            toast({
              title: '工作流格式错误',
              description: '请检查工作流格式',
              className: 'bg-red-500/60 text-white border-red-600',
              duration: 3000,
            });
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };
  return (
    <div className="w-screen h-14 flex justify-between items-center pl-1 pr-6 box-border bg-slate-950 border-b border-slate-800">
      <div className="flex gap-2 items-center flex-shrink-0">
        <Button
          className="w-10 h-10 p-0 bg-slate-900 hover:bg-slate-950 text-white"
          variant="outline"
          onClick={() => toBack()}
        >
          <Image src={chevronLeft} alt="user" className="w-4 h-4 cursor-pointer" />
        </Button>
        <div className="w-56">
          {isEditName ? (
            <span className="relative w-full h-6 flex items-center gap-1">
              <Input
                value={workflowJsonName || ''}
                onChange={e => setWorkflowJsonName(e.target.value)}
                type="text"
                className="h-6"
                placeholder="请输入工作流名称"
                onBlur={confirmWorkflowName}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    confirmWorkflowName();
                  }
                }}
              />
              <Image
                src={tdesignEnter}
                onClick={confirmWorkflowName}
                alt="save"
                className="w-4 h-4 cursor-pointer"
              />
            </span>
          ) : (
            <span className="flex gap-2 items-center pl-2 w-full overflow-hidden text-ellipsis whitespace-nowrap">
              <span className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
                {workflowJsonName || '未命名工作流'}
              </span>
              {!isEditWorkflowMode && (
                <span className="w-4 h-4 cursor-pointer" onClick={() => setIsEditName(true)}>
                  <Image src={editTwotone} alt="edit" className="w-4 h-4 cursor-pointer" />
                </span>
              )}
            </span>
          )}
          <Button
            className="text-white w-12 h-6"
            variant={'secondary'}
            onClick={() => saveWorkflowWithoutToast()}
          >
            保存
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-start overflow-x-auto scrollbar-custom min-w-0 flex-1 mx-2">
        <div className="min-w-[455px] flex items-center mx-auto">
          <VTooltip content={isExportMode ? '发布模式下不可用' : '上传'}>
            <Button
              onClick={() => uploadWorkflow()}
              className={`cursor-pointer rounded-full h-8 ${
                isExportMode
                  ? 'bg-slate-950/50 cursor-not-allowed'
                  : 'bg-slate-950 hover:bg-slate-800'
              }`}
              disabled={isExportMode}
            >
              <Image
                src={uploadCloud}
                alt="user"
                className={`w-4 h-4 ${isExportMode ? 'opacity-50' : ''}`}
              />
            </Button>
          </VTooltip>
          <VTooltip disabled={popoverOpen} content={isExportMode ? '发布模式下不可用' : '导出'}>
            <div>
              <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    className={`cursor-pointer rounded-full h-8 ${
                      isExportMode
                        ? 'bg-slate-950/50 cursor-not-allowed'
                        : 'bg-slate-950 hover:bg-slate-800'
                    }`}
                    disabled={isExportMode}
                  >
                    <Image
                      src={downloadCloud}
                      alt="user"
                      className={`w-4 h-4 cursor-pointer ${isExportMode ? 'opacity-50' : ''}`}
                    />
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
            </div>
          </VTooltip>
          <VTooltip content="清空">
            <Button
              onClick={() => clearCanvas()}
              className={`rounded-full h-8 ${
                isExportMode
                  ? 'bg-slate-950/50 cursor-not-allowed'
                  : 'bg-slate-950 hover:bg-slate-800'
              }`}
              disabled={isExportMode}
            >
              <Image
                src={deleteIcon}
                alt="user"
                className={`w-4 h-4 ${isExportMode ? 'opacity-50' : ''}`}
              />
            </Button>
          </VTooltip>
          <VTooltip content="重置">
            <Button onClick={fitView} className="rounded-full h-8 bg-slate-950 hover:bg-slate-800">
              <Image src={reloadIcon} alt="user" className="w-4 h-4 cursor-pointer" />
            </Button>
          </VTooltip>
          <VTooltip content={isExportMode ? '发布模式下不可用' : '社区'}>
            <Button
              className={`rounded-full h-8 ${
                isExportMode
                  ? 'bg-slate-950/50 cursor-not-allowed'
                  : 'bg-slate-950 hover:bg-slate-800'
              }`}
              onClick={() => clickCommunity()}
              disabled={isExportMode}
            >
              {/* onClick={() => isLoginPermit(() => clickCommunity())} */}
              <Image
                src={communityIcon}
                alt="user"
                className={`w-3.5 h-3.5 ${isExportMode ? 'opacity-50' : ''}`}
              />
            </Button>
          </VTooltip>
          <VTooltip
            disabled={convertPopoverOpen}
            content={isExportMode ? '发布模式下不可用' : '转换为BizyAir节点'}
          >
            <div>
              <Popover open={convertPopoverOpen} onOpenChange={setConvertPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    className={`cursor-pointer rounded-full h-8 mt-[3px] ${
                      isExportMode
                        ? 'bg-slate-950/50 cursor-not-allowed'
                        : 'bg-slate-950 hover:bg-slate-800'
                    }`}
                    disabled={isExportMode}
                  >
                    <Image
                      src={convertToBizyAirIcon}
                      alt="user"
                      className={`w-4 h-4 cursor-pointer ${isExportMode ? 'opacity-50' : ''}`}
                    />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[176px] p-2 bg-slate-800">
                  <div className="w-40 flex flex-col gap-2">
                    <Button
                      onClick={() => {
                        convertToBizyAir(true);
                        setConvertPopoverOpen(false);
                      }}
                      className="rounded-sm h-8 bg-slate-950 hover:bg-slate-900 text-white flex gap-2 items-center"
                    >
                      转换为BizyAir节点
                    </Button>
                    <Button
                      onClick={() => {
                        convertToBizyAir(false);
                        setConvertPopoverOpen(false);
                      }}
                      className="rounded-sm h-8 bg-slate-950 hover:bg-slate-900 text-white flex gap-2 items-center"
                    >
                      转换为ComfyUI节点
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </VTooltip>
          {/* <VTooltip content={isExportMode ? '发布模式下不可用' : 'BizyBot'}>
          <Button
            className={`rounded-full h-8 ${isExportMode
              ? 'bg-slate-950/50 cursor-not-allowed'
              : 'bg-slate-950 hover:bg-slate-800'
              }`}
            onClick={() => clickAssistant()}
            disabled={isExportMode}
          >
            <Image src={aiChatIcon} alt="user" className="w-4 h-4 cursor-pointer" />
          </Button>
        </VTooltip> */}
          <div className="w-px h-6 bg-purple-600 mx-3 flex-shrink-0"></div>
          <VTooltip content={isExportMode ? '发布模式下不可用' : '反馈意见'}>
            <Button
              className={`rounded-full h-8 ${
                isExportMode
                  ? 'bg-slate-950/50 cursor-not-allowed'
                  : 'bg-slate-950 hover:bg-slate-800'
              }`}
              onClick={() =>
                window.open(
                  'https://siliconflow.feishu.cn/share/base/form/shrcnhYZZpLLsLZpLiTqdvzqcCh',
                  '_blank'
                )
              }
              disabled={isExportMode}
            >
              <Image src={feedbackIcon} alt="user" className="w-4 h-4 cursor-pointer" />
            </Button>
          </VTooltip>
          <VTooltip content="ComfyUI新增插件公示">
            <Button
              className={`rounded-full h-8 ${isExportMode ? 'bg-slate-950/50 cursor-not-allowed' : 'bg-slate-950 hover:bg-slate-800'}`}
              disabled={isExportMode}
              onClick={() =>
                window.open(
                  'https://siliconflow.feishu.cn/wiki/N3DKwBJ8ZiCpG7kKzbxcxgc0nbe',
                  '_blank'
                )
              }
            >
              <Image src={changeLog} alt="user" className="w-4 h-4 cursor-pointer" />
            </Button>
          </VTooltip>
          <VTooltip content={isExportMode ? '发布模式下不可用' : '加入qq群'}>
            <div>
              <Popover open={qqPopoverOpen} onOpenChange={setQqPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    className={`rounded-full h-8 ${isExportMode ? 'bg-slate-950/50 cursor-not-allowed' : 'bg-slate-950 hover:bg-slate-800'}`}
                    disabled={isExportMode}
                  >
                    <Image src={qqIcon} alt="user" className="w-4 h-4 cursor-pointer" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <div className="p-2">
                    <Image src={qqCode} alt="QQ群二维码" width={200} height={200} />
                    <p className="text-center mt-2 text-sm">加入官方QQ群</p>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </VTooltip>
        </div>
      </div>
      <div className="flex gap-2 items-center justify-between flex-shrink-0">
        <RunWithQueueButton
          onRun={callCustomSocket}
          type="ONLINE_COMFYUI"
          loadingTime={2500}
          dropdownDirection="down"
          className="h-8"
        />

        {!isEditAppMode ? (
          <VTooltip content={isExportMode ? '请先继续或取消未完成的发布' : '发布'}>
            <div style={{ display: 'inline-block' }}>
              <Button
                onClick={handlePublishBtnClick}
                disabled={isExportMode || isEditWorkflowMode}
                className={`rounded-full h-8 flex gap-2 items-center
                  ${
                    isExportMode
                      ? 'bg-slate-950/50 cursor-not-allowed text-white'
                      : 'bg-purple-700 hover:bg-purple-600 text-white'
                  }`}
              >
                <Plus className="w-3 h-3" />
                发布
              </Button>
            </div>
          </VTooltip>
        ) : (
          <VTooltip content={isExportMode ? '请先继续或取消未完成的更新' : '更新'}>
            <Button
              onClick={handleUpdateBtnClick}
              disabled={isExportMode}
              className={`rounded-full h-8 flex gap-2 items-center
                  ${
                    isExportMode
                      ? 'bg-slate-950/50 cursor-not-allowed text-white'
                      : 'bg-purple-700 hover:bg-purple-600 text-white'
                  }`}
            >
              <Plus className="w-3 h-3" />
              更新
            </Button>
          </VTooltip>
        )}

        <HomeHead isMini={true} />
      </div>
    </div>
  );
};

export default ComfyUIHeader;
