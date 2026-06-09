import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { vConfirm } from '@/components/vConfirm';
// import { vAlert } from '@/components/vAlert';
import VUploadMultipleImages, {
  VUploadMultipleImagesRef,
} from '@/components/common/upload/vUploadMultipleImages';
import MarkdownEditor from '@/components/common/markdown/Index';
import UploadModule from '@/components/common/upload';
import { useTaskStore } from '@/store/taskStore';
import { useRouter, useSearchParams } from 'next/navigation';
import { useWorkflowInfoStore } from '@/store/workflowInfoStore';
import { validateAndConfirmPublish } from '@/utils/publishValidation';
import { useDirtySnapshot, useLeaveGuard } from '@/hooks/useLeaveGuard';

interface Version {
  id?: string;
  version: string;
  base_model: string;
  intro: string;
  public: boolean;
  cover_urls: string[];
  sign: string;
  path: string;
  progress?: number;
  speed?: string;
  fileName?: string;
  versionError?: boolean;
  baseModelError?: boolean;
  imageError?: boolean;
  coverError?: boolean;
  filePathError?: boolean;
  isExternallyCompleted?: boolean;
  isUploading?: boolean;
}

interface FormData {
  name: string;
  type?: string;
  nameError?: boolean;
  versions: Version[];
}

interface PublishWorkflowDialogProps {
  isOpen: boolean;
  onClose: () => void;
  workflowId?: string;
  modelId?: string;
  onRun?: () => Promise<void>;
  onPublishSuccess?: () => void;
  frozen?: boolean;
  refreshDetail?: () => Promise<void>;
  iframeRef?: React.RefObject<HTMLIFrameElement>;
  detail?: any;
  isEdit?: boolean;
}

const getWorkflowLeaveGuardData = (data: FormData) => ({
  name: data.name,
  type: data.type || '',
  versions: data.versions.map(version => ({
    id: version.id || '',
    version: version.version,
    base_model: version.base_model,
    intro: version.intro,
    public: version.public,
    cover_urls: version.cover_urls || [],
    sign: version.sign,
    path: version.path,
  })),
});

export default function PublishWorkflowDialog({
  isOpen,
  onClose,
  // workflowId,
  modelId,
  // onPublishSuccess,
  iframeRef,
  detail,
  isEdit = false,
}: PublishWorkflowDialogProps) {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const workflowId = searchParams?.get('id');
  const router = useRouter();
  const [activeTabValue, setActiveTabValue] = useState('0');
  const [showLoading, setShowLoading] = useState(false);
  const [hasDraftId, setHasDraftId] = useState<boolean>(false);
  const { checksum, md5Hash } = useWorkflowInfoStore();
  // 生成版本唯一ID（仅用于 React key）
  const generateVersionId = () =>
    `version-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  const [formData, setFormData] = useState<FormData>({
    name: '',
    versions: [
      {
        version: 'v1.0',
        base_model: '',
        intro: '',
        public: false,
        cover_urls: [],
        sign: '',
        path: '',
      },
    ],
  });
  const [baseModelOptions, setBaseModelOptions] = useState<any[]>([]);
  const formDataRef = useRef(formData);
  formDataRef.current = formData;
  const leaveGuardData = useMemo(() => getWorkflowLeaveGuardData(formData), [formData]);
  const { isDirty, resetBaseline } = useDirtySnapshot(leaveGuardData, isOpen);
  const isAnyVersionUploading = formData.versions.some(version => version.isUploading === true);
  const { guardedClose, markSaved } = useLeaveGuard({
    enabled: isOpen && (isDirty || isAnyVersionUploading) && !showLoading,
    router,
  });
  const { coverImageUrl, coverImageTrigger, setCoverImageUrl } = useTaskStore();
  const [collapsed, setCollapsed] = useState(false);
  const [latestWorkflow, setLatestWorkflow] = useState<any>(null);
  const [workflowUpdated, setWorkflowUpdated] = useState(false);
  // 每个版本的封面图片组件 ref，使用数组存储，索引对应版本索引
  const versionCoverRefs = useRef<(VUploadMultipleImagesRef | null)[]>([]);
  // 每个版本的唯一 ID（仅用于 React key），使用数组存储，索引对应版本索引
  const versionIds = useRef<string[]>([generateVersionId()]);

  // 获取基础模型类型
  const getBaseModel = async () => {
    const res = await clientFetch('/special/community/base_model_types');
    setBaseModelOptions(res.data);
  };
  // 监听store中的封面图片变化，添加到当前激活的版本
  useEffect(() => {
    if (coverImageUrl && formData.versions.length > 0) {
      const activeIndex = parseInt(activeTabValue, 10);
      const activeRef = versionCoverRefs.current[activeIndex];
      if (activeRef) {
        console.log('添加封面图片到版本', activeIndex, coverImageUrl);
        activeRef.addImage(coverImageUrl);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverImageTrigger]);

  // 监听checksum变化，更新版本中的sign
  useEffect(() => {
    if (checksum && formData.versions.length > 0) {
      console.log('checksum变化', checksum);
      // 只更新第一个版本的 sign
      updateVersion(0, 'sign', checksum);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checksum]);

  //关闭时清除全局封面状态
  useEffect(() => {
    if (!isOpen) {
      setCoverImageUrl(null);
    }
    return () => {
      setCoverImageUrl(null);
    };
  }, [isOpen, setCoverImageUrl]);

  // 获取工作流详情
  const getWorkflowDetail = async () => {
    if (modelId) {
      // 编辑模式：直接用modelId请求bizy_models接口
      try {
        const modelRes = await clientFetch(`/x/v1/bizy_models/${modelId}/detail?source=my`);
        const modelData = modelRes.data?.data || modelRes.data;
        const versions =
          modelData.versions && modelData.versions.length > 0
            ? modelData.versions.map((v: any, index: number) => ({
                id: v.id, // 保留后端返回的真实 id
                version: v.version || 'v1.0',
                base_model: v.base_model || '',
                intro: v.intro || '',
                public: v.public ?? false,
                cover_urls: v.cover_urls || [],
                // sign: v.sign || '',
                // 只有第一个版本使用当前的 checksum (如果有)，其他版本保持原有的 sign
                sign: index === 0 && checksum ? checksum : v.sign || '',
                path: v.path || '',
                isExternallyCompleted: true,
              }))
            : [
                {
                  version: 'v1.0',
                  base_model: '',
                  intro: '',
                  public: false,
                  cover_urls: [],
                  sign: '',
                  path: '',
                  isExternallyCompleted: false,
                },
              ];
        // 同步初始化 versionIds
        versionIds.current = versions.map(() => generateVersionId());
        const prev = formDataRef.current;
        const nextFormData: FormData = {
          ...prev,
          name: modelData.name || '',
          versions,
        };
        formDataRef.current = nextFormData;
        setFormData(nextFormData);
        setHasDraftId(true);
        resetBaseline(getWorkflowLeaveGuardData(nextFormData));
      } catch (error) {
        console.error('获取工作流详情失败:', error);
      }
    } else if (workflowId) {
      // 发布模式：用workflowId请求draft接口，自动回显当前画布的工作流文件
      const draftRes = await clientFetch(`/x/v1/comfy/draft/${workflowId}/detail`);
      const draftData = draftRes.data || {};
      if (draftData.content_key) {
        // 1. 回显
        let checksum = draftData.checksum || '';
        console.log('checksum变化 getWorkflowNotSave', draftData);
        if (!checksum && iframeRef?.current?.contentWindow) {
          console.log('checksum变化 getWorkflowNotSave', draftData);
          const workflowData: any = await new Promise(resolve => {
            const handleMessage = (event: MessageEvent) => {
              if (
                event.data &&
                event.data.type === 'functionResult' &&
                event.data.method === 'getWorkflowNotSave'
              ) {
                console.log('checksum变化 getWorkflowNotSave', event.data);
                window.removeEventListener('message', handleMessage);
                resolve(event.data.result);
              }
            };
            window.addEventListener('message', handleMessage);
            if (iframeRef.current?.contentWindow) {
              iframeRef.current.contentWindow.postMessage(
                {
                  type: 'callMethod',
                  method: 'getWorkflowNotSave',
                  params: {},
                },
                '*'
              );
            }
          });
          checksum = workflowData.checksum;
        }
        const prev = formDataRef.current;
        const nextFormData: FormData = {
          ...prev,
          versions: prev.versions.map((version, index) =>
            index === 0
              ? {
                  ...version,
                  sign: checksum,
                  path: 'workflow.json',
                  isExternallyCompleted: true,
                }
              : version
          ),
        };
        formDataRef.current = nextFormData;
        setFormData(nextFormData);
        resetBaseline(getWorkflowLeaveGuardData(nextFormData));
      }
      setHasDraftId(true);
    } else {
      setHasDraftId(false);
      resetBaseline();
    }
  };
  useEffect(() => {
    if (isOpen) {
      getWorkflowDetail();
      getBaseModel();
    }
    // eslint-disable-next-line
  }, [isOpen, workflowId, modelId]);

  // 监听 detail 变化，更新运行后的工作流内容
  useEffect(() => {
    if (detail && detail.latestWorkflow && detail.workflowUpdated) {
      setLatestWorkflow(detail.latestWorkflow);
      setWorkflowUpdated(true);
    }
  }, [detail]);

  // 进入/退出发布模式、编辑折叠时，使用iframeRef通信控制画布冻结
  const shouldFreeze = isOpen && (!isEdit || !collapsed);
  useEffect(() => {
    if (!iframeRef?.current?.contentWindow) return;
    const iframe = iframeRef.current;
    const msg = {
      type: 'callMethod',
      method: 'toggleExportMode',
      params: { enable: shouldFreeze, isworkflow: true },
    };
    iframe.contentWindow?.postMessage(msg, '*');
    return () => {
      iframe.contentWindow?.postMessage(
        {
          type: 'callMethod',
          method: 'toggleExportMode',
          params: { enable: false },
        },
        '*'
      );
    };
  }, [shouldFreeze, iframeRef]);
  useEffect(() => {
    if (!isOpen || !isEdit) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'collapsePublishWorkflowDialog') {
        setCollapsed(true);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isOpen, isEdit]);

  // 添加版本
  // const addVersion = () => {
  //   const newVersion: Version = {
  //     version: '',
  //     base_model: '',
  //     intro: '',
  //     public: false,
  //     cover_urls: [],
  //     sign: '',
  //     path: '',
  //   };
  //   setFormData(prev => ({
  //     ...prev,
  //     versions: [...prev.versions, newVersion],
  //   }));
  //   // 扩展 ref 数组和 versionIds 数组以匹配新的版本数量
  //   versionCoverRefs.current.push(null);
  //   versionIds.current.push(generateVersionId());
  //   setActiveTabValue(formData.versions.length.toString());
  // };
  // 删除版本
  const deleteVersion = async (index: number) => {
    if (formData.versions.length === 1) {
      toast({
        variant: 'destructive',
        title: '错误',
        description: '至少需要保留一个版本',
        duration: 1000,
      });
      return;
    }
    const res = await vConfirm('确定要删除这个版本吗？');
    if (res) {
      // 删除对应索引的 ref 和 versionId
      versionCoverRefs.current.splice(index, 1);
      versionIds.current.splice(index, 1);
      setFormData(prev => ({
        ...prev,
        versions: prev.versions.filter((_, i) => i !== index),
      }));
      setActiveTabValue('0');
    }
  };
  // 更新版本数据
  const updateVersion = (index: number, field: keyof Version, value: any) => {
    setFormData(prev => ({
      ...prev,
      versions: prev.versions.map((version, i) =>
        i === index ? { ...version, [field]: value, [`${field}Error`]: false } : version
      ),
    }));
  };

  // 验证表单
  const validateForm = () => {
    let isValid = true;
    if (!formData.name) {
      setFormData(prev => ({ ...prev, nameError: true }));
      toast({
        variant: 'destructive',
        title: '错误',
        description: '请输入工作流名称',
        duration: 1000,
      });
      isValid = false;
    }

    formData.versions.forEach((version, index) => {
      if (!version.version) {
        updateVersion(index, 'versionError', true);
        toast({
          variant: 'destructive',
          title: '错误',
          description: `请输入版本 ${index + 1} 的版本名称`,
          duration: 1000,
        });
        setActiveTabValue(index.toString());
        isValid = false;
      }
      if (!version.base_model) {
        updateVersion(index, 'baseModelError', true);
        toast({
          variant: 'destructive',
          title: '错误',
          description: `请选择版本 ${index + 1} 的基础模型`,
          duration: 1000,
        });
        setActiveTabValue(index.toString());
        isValid = false;
      }
      if (!version.cover_urls || version.cover_urls.length === 0) {
        updateVersion(index, 'coverError', true);
        toast({
          variant: 'destructive',
          title: '错误',
          description: `请上传版本 ${index + 1} 的封面图片`,
          duration: 1000,
        });
        setActiveTabValue(index.toString());
        isValid = false;
      }
      if (!version.sign) {
        updateVersion(index, 'filePathError', true);
        toast({
          variant: 'destructive',
          title: '错误',
          description: `请上传版本 ${index + 1} 的工作流文件`,
          duration: 1000,
        });
        setActiveTabValue(index.toString());
        isValid = false;
      }
    });
    return isValid;
  };
  // 保存/发布按钮点击事件
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    // 二次确认：校验运行状态 + 弹窗确认
    if (workflowId) {
      const mode = isEdit ? 'update' : 'publish';
      const result = await validateAndConfirmPublish(workflowId, toast, mode);
      if (result.action !== 'publish') return;

      if (result.contentUrl) {
        useTaskStore.getState().loadWorkflowFromUrl(result.contentUrl);
      }
    }

    setShowLoading(true);
    try {
      const publishSign = useWorkflowInfoStore.getState().publishRunChecksum;

      const submitData = {
        ...formData,
        type: formData.type || 'Workflow',
        sign: publishSign || checksum,
        md5_hash: md5Hash,
        versions: formData.versions.map((version, index) => {
          const isTargetVersion = index === 0 && hasDraftId;
          return {
            ...version,
            sign: isTargetVersion ? publishSign || version.sign : version.sign,
            draft_id: isTargetVersion ? Number(workflowId) : null,
            cover_urls: version.cover_urls.length ? version.cover_urls : undefined,
            md5_hash: md5Hash,
          };
        }),
      };

      let res: any;
      if (isEdit && modelId) {
        res = await clientFetch(`/x/v1/bizy_models/${modelId}`, {
          method: 'PUT',
          body: submitData,
        });
      } else {
        res = await clientFetch(`/x/v1/bizy_models`, {
          method: 'POST',
          body: submitData,
        });
      }

      setFormData({
        name: '',
        versions: [
          {
            version: 'v1.0',
            base_model: '',
            intro: '',
            public: false,
            cover_urls: [],
            sign: '',
            path: '',
          },
        ],
      });
      versionCoverRefs.current = [null];
      versionIds.current = [generateVersionId()];
      setActiveTabValue('0');

      if (res.code == 20000) {
        toast({
          title: isEdit ? '修改成功' : '发布成功',
          className: 'bg-green-500/60 text-white border-green-600',
          variant: 'default',
          duration: 1000,
        });
        setShowLoading(false);
        markSaved();
        resetBaseline();

        if (onClose) {
          void guardedClose(onClose, { bypass: true });
        }
        setTimeout(async () => {
          if (modelId) {
            const vConfirmRes = await vConfirm('工作流已修改成功!', {
              confirmText: '前往查看',
              isClickMode: false,
              showCancel: false,
              showClose: false,
            });
            if (vConfirmRes) {
              router.replace(`/community/models/my/${modelId}?type=my`);
            }
          } else {
            const vConfirmRes = await vConfirm('工作流发布成功!', {
              isClickMode: false,
              confirmText: '前往查看',
            });
            if (vConfirmRes) {
              const newId = (res as any)?.data?.id ?? (res as any)?.data?.data?.id;
              if (newId) {
                router.replace(`/community/models/my/${newId}?type=my`);
              }
            }
          }
        }, 1500);
      }
    } catch (e) {
      console.error('发布失败:', e);
      setShowLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleClose = () => {
    void guardedClose(onClose);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start pointer-events-none">
      {/* 折叠状态按钮 */}
      {collapsed && isEdit && (
        <div
          className="h-full w-16 bg-slate-800 shadow-lg rounded-l-xl flex flex-col items-center justify-center transition-all duration-300 border-l border-gray-700 pointer-events-auto mt-14"
          style={{ maxWidth: 65, height: 'calc(100% - 3.5rem)' }}
        >
          <button
            className="flex items-center justify-center w-8 h-8 mt-2 text-gray-300 hover:text-white focus:outline-none"
            onClick={() => setCollapsed(false)}
            title="展开"
          >
            <ChevronsRight size={22} className="mx-auto" />
          </button>
        </div>
      )}
      {/* 完整内容 - 使用 CSS 控制显示/隐藏，保持组件挂载 */}
      <div
        data-testid="comfy-publish-workflow-panel"
        className="bg-gray-900 shadow-lg overflow-hidden flex flex-col transition-all duration-300 pointer-events-auto mt-14"
        style={{
          width: 480,
          height: 'calc(100% - 3.5rem)',
          display: collapsed && isEdit ? 'none' : 'flex',
        }}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
          <h2 className="text-white font-medium transition-all duration-300">
            {isEdit ? '编辑工作流' : '发布工作流'}
          </h2>
          {isEdit ? (
            <button
              type="button"
              data-testid="comfy-publish-workflow-collapse"
              aria-label="折叠"
              className="text-gray-400 hover:text-white focus:outline-none"
              onClick={() => setCollapsed(true)}
              title="折叠"
            >
              <ChevronsLeft size={22} />
            </button>
          ) : (
            <button
              type="button"
              data-testid="comfy-publish-workflow-close"
              aria-label="关闭"
              className="text-gray-400 hover:text-white focus:outline-none"
              onClick={handleClose}
            >
              ×
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-4 bg-gray-900 scrollbar-custom">
          <div className="space-y-4">
            <div>
              <Label htmlFor="workflowName">工作流名称</Label>
              <Input
                id="workflowName"
                value={formData.name}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    name: e.target.value,
                    nameError: false,
                  }))
                }
                placeholder="请输入工作流名称"
                className={formData.nameError ? 'border-red-500 mt-2' : 'mt-2'}
              />
            </div>
            {/* 版本管理 - 使用自定义按钮 */}
            {formData.versions.length > 0 && (
              <div className="space-y-4 mt-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex-1 flex flex-wrap gap-2">
                    {formData.versions.map((version, index) => (
                      <button
                        key={versionIds.current[index] || index}
                        onClick={() => setActiveTabValue(index.toString())}
                        className={`${
                          activeTabValue === index.toString()
                            ? 'bg-[#7C3AED] text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        } border-none rounded-md px-3 py-2 text-sm font-medium transition-all whitespace-normal break-words relative flex items-center gap-2`}
                      >
                        <span>{version.version || `版本 ${index + 1}`}</span>
                        {formData.versions.length > 1 && (
                          <Trash2
                            onClick={e => {
                              e.stopPropagation();
                              deleteVersion(index);
                            }}
                            className="h-4 w-4 ml-1 cursor-pointer hover:text-red-500"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                  {/* <Button
                    variant="outline"
                    onClick={addVersion}
                    className="flex items-center gap-2 flex-shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    添加版本
                  </Button> */}
                </div>
                {formData.versions.map((version, index) => (
                  <div
                    key={versionIds.current[index] || index}
                    style={{
                      display: activeTabValue === index.toString() ? 'block' : 'none',
                    }}
                  >
                    <div className="p-6 space-y-6 bg-gray-900 rounded-lg border border-gray-800">
                      {/* 版本名称 */}
                      <div>
                        <Label>版本名称</Label>
                        <Input
                          value={version.version}
                          onChange={e => updateVersion(index, 'version', e.target.value)}
                          placeholder="请输入版本名称，如 v1.0"
                          className={version.versionError ? 'border-red-500 mt-2' : 'mt-2'}
                        />
                      </div>
                      {/* 基础模型 */}
                      <div>
                        <Label>基础模型</Label>
                        <div className="mt-2">
                          <Select
                            value={version.base_model}
                            onValueChange={value => {
                              updateVersion(index, 'base_model', value);
                              setFormData(prev => ({
                                ...prev,
                                versions: prev.versions.map((v, i) =>
                                  i === index ? { ...v, baseModelError: false } : v
                                ),
                              }));
                            }}
                          >
                            <SelectTrigger
                              className={version.baseModelError ? 'border-red-500' : ''}
                            >
                              <SelectValue placeholder="请选择基础模型" />
                            </SelectTrigger>
                            <SelectContent>
                              {baseModelOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      {/* 封面图片 */}
                      <div className="w-full overflow-hidden">
                        <Label>封面图片</Label>
                        <VUploadMultipleImages
                          ref={ref => {
                            versionCoverRefs.current[index] = ref;
                          }}
                          defaultImages={version.cover_urls || []}
                          onChange={images => {
                            updateVersion(index, 'cover_urls', images);
                            updateVersion(index, 'coverError', false);
                          }}
                          onUploadingChange={uploading => {
                            updateVersion(index, 'isUploading', uploading);
                          }}
                          uploadType="both"
                          maxCount={5}
                          className={`mt-2 ${version.coverError ? 'border-red-500 border-2 rounded' : ''}`}
                        />
                      </div>
                      {/* 介绍 */}
                      <div>
                        <Label>工作流介绍</Label>
                        <div className="mt-2">
                          <MarkdownEditor
                            value={version.intro}
                            onChange={value => updateVersion(index, 'intro', value)}
                          />
                        </div>
                      </div>
                      {/* 公开可见 */}
                      <Label className="flex items-center">
                        <Switch
                          checked={version.public}
                          onCheckedChange={checked => updateVersion(index, 'public', checked)}
                        />
                        <span className="ml-2">公开可见</span>
                      </Label>
                      {/* 工作流文件上传 */}
                      <div>
                        <Label>
                          工作流文件
                          {workflowUpdated && latestWorkflow && (
                            <span className="text-green-400 ml-2">工作流已更新</span>
                          )}
                        </Label>
                        <div className="mt-2">
                          <UploadModule
                            accept={'.json'}
                            modelType={'Workflow'}
                            isNoEdit={true}
                            isExternallyCompleted={version.isExternallyCompleted}
                            externalFileName={'workflow.json'}
                            onExternalCancel={() => {
                              updateVersion(index, 'isExternallyCompleted', false);
                              updateVersion(index, 'sign', '');
                              updateVersion(index, 'path', '');
                            }}
                            onSuccess={payload => {
                              updateVersion(index, 'sign', payload.sha256sum);
                              updateVersion(index, 'path', 'workflow.json');
                              updateVersion(index, 'isExternallyCompleted', true);
                              setHasDraftId(false);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {/* 底部操作按钮 */}
                <div className="flex justify-end items-center pt-6 border-t border-gray-800">
                  <Button
                    onClick={handleSubmit}
                    disabled={isAnyVersionUploading || showLoading}
                    className="flex items-center gap-2 min-w-[120px] rounded-full bg-purple-700 hover:bg-purple-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAnyVersionUploading
                      ? '上传中...'
                      : showLoading
                        ? isEdit
                          ? '保存中...'
                          : '发布中...'
                        : isEdit
                          ? '保存修改'
                          : '发布'}
                  </Button>
                </div>
              </div>
            )}
          </div>
          {/* 全屏 Loading 覆盖层 */}
          {showLoading && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-black/30 rounded-lg p-8 flex flex-col items-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                <p className="text-lg font-medium text-white">
                  {isEdit ? '正在保存...' : '正在发布工作流...'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
