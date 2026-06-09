'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Trash2, Plus } from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';
import { clientFetch } from '@/utils/clientFetch';
import { useToast } from '@/components/ui/use-toast';
import { vConfirm } from '@/components/vConfirm';
import UploadModule from '@/components/common/upload';
import VUploadMultipleImages from '@/components/common/upload/vUploadMultipleImages';
import MarkdownEditor from '@/components/common/markdown/Index';
// import { vAlert } from '@/components/vAlert';
import ThrottleButton from '@/components/common/throttleButton';
import CliDownload from '@/components/common/CliDownload';
import { useDirtySnapshot, useLeaveGuard } from '@/hooks/useLeaveGuard';

interface Version {
  version: string;
  base_model: string;
  intro: string;
  public: boolean;
  cover_urls: string[];
  filePath: string;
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
  // 新增上传状态字段
  uploadProgress?: number;
  uploadInfo?: {
    fileName?: string;
    speed?: string;
    status?: string;
    type?: string;
  };
  disableUpload?: boolean;
  uploadSuccessful?: boolean;
}

interface FormData {
  name: string;
  type?: string;
  nameError?: boolean;
  versions: Version[];
}

const getPublishLeaveGuardData = (data: FormData) => ({
  name: data.name,
  type: data.type || '',
  versions: data.versions.map(version => ({
    version: version.version,
    base_model: version.base_model,
    intro: version.intro,
    public: version.public,
    cover_urls: version.cover_urls || [],
    sign: version.sign,
    path: version.path,
  })),
});

export default function PublishModule({
  isModel = false,
  isEdit = false,
}: {
  isModel?: boolean;
  isEdit?: boolean;
}) {
  const searchParams = useSearchParams();
  const workflowId = searchParams?.get('workflowid');
  const modelId = searchParams?.get('id');
  const { toast } = useToast();
  const router = useRouter();
  const [activeTabValue, setActiveTabValue] = useState('0');
  const [showLoading, setShowLoading] = useState(false);
  const [hasDraftId, setHasDraftId] = useState<boolean>(false);
  const [showMoreButton, setShowMoreButton] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const lastSubmitTimeRef = useRef<number>(0);

  // 生成版本唯一ID
  const generateVersionId = () =>
    `version-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const versionIds = useRef<string[]>([generateVersionId()]);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    versions: [
      {
        version: 'v1.0',
        base_model: '',
        intro: '',
        public: false,
        cover_urls: [],
        filePath: '',
        sign: '',
        path: '',
      },
    ],
  });
  const formDataRef = useRef(formData);
  formDataRef.current = formData;

  // 基础模型选项
  const [baseModelOptions, setBaseModelOptions] = useState<any[]>([]);
  const [modelOptions, setModelOptions] = useState<any[]>([]);
  const leaveGuardData = useMemo(() => getPublishLeaveGuardData(formData), [formData]);
  const { isDirty, resetBaseline } = useDirtySnapshot(leaveGuardData);
  const isAnyVersionUploading = formData.versions.some(version => version.isUploading === true);
  const { markSaved } = useLeaveGuard({
    enabled: (isDirty || isAnyVersionUploading) && !showLoading,
    router,
  });

  const getModel = async () => {
    const res = await clientFetch('/special/community/model_types');
    setModelOptions(res.data);
  };

  const getBaseModel = async () => {
    const res = await clientFetch('/special/community/base_model_types');
    setBaseModelOptions(res.data);
  };
  // 检查容器高度的函数
  const checkContainerHeight = useCallback(() => {
    if (!tabsContainerRef.current || !formData.versions) return;

    const container = tabsContainerRef.current;
    const containerHeight = container.scrollHeight;

    // 如果容器内容高度超过一行高度（大约40px），则显示更多按钮
    const singleLineHeight = 40;
    const needsMoreButton = containerHeight > singleLineHeight;
    setShowMoreButton(needsMoreButton);
  }, [formData.versions]);

  const getWorkflowDetail = async () => {
    if (workflowId) {
      try {
        const res = await clientFetch(`/x/v1/comfy/draft/${workflowId}/detail`);
        const prev = formDataRef.current;
        const nextFormData: FormData = {
          ...prev,
          name: res.data.name,
          versions: prev.versions.map((version, index) =>
            index === 0
              ? {
                  ...version,
                  sign: res.data.checksum,
                  path: res.data.name,
                  isExternallyCompleted: true,
                }
              : version
          ),
        };
        formDataRef.current = nextFormData;
        setFormData(nextFormData);
        setHasDraftId(true);
        resetBaseline(getPublishLeaveGuardData(nextFormData));
      } catch (error) {
        console.error('获取工作流详情失败:', error);
      }
    } else {
      setHasDraftId(false);
      resetBaseline();
    }
    if (modelId) {
      const res = await clientFetch(`/x/v1/bizy_models/${modelId}/detail?source=my`);
      if (res.data.versions && res.data.versions.length > 0) {
        versionIds.current = res.data.versions.map(() => generateVersionId());
      }
      const prev = formDataRef.current;
      const nextFormData: FormData = {
        ...prev,
        ...res.data,
        versions:
          res.data.versions?.map((version: any) => ({
            ...version,
            isExternallyCompleted: true,
          })) || prev.versions,
      };
      formDataRef.current = nextFormData;
      setFormData(nextFormData);
      resetBaseline(getPublishLeaveGuardData(nextFormData));
    }
  };

  useEffect(() => {
    getWorkflowDetail();
    getBaseModel();
    getModel();
  }, [workflowId, modelId]);

  // 监听容器高度变化
  useEffect(() => {
    if (formData.versions) {
      // 延迟检查，确保DOM已渲染
      setTimeout(() => {
        checkContainerHeight();
      }, 100);
    }

    // 使用 ResizeObserver 监听容器大小变化
    const resizeObserver = new ResizeObserver(() => {
      checkContainerHeight();
    });

    if (tabsContainerRef.current) {
      resizeObserver.observe(tabsContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [checkContainerHeight, formData.versions]);

  // 添加版本
  const addVersion = () => {
    const newVersion: Version = {
      version: '',
      base_model: '',
      intro: '',
      public: false,
      cover_urls: [],
      filePath: '',
      sign: '',
      path: '',
    };

    versionIds.current.push(generateVersionId());
    setFormData(prev => ({
      ...prev,
      versions: [...prev.versions, newVersion],
    }));
    setActiveTabValue(formData.versions.length.toString());

    // 添加版本时强制展开容器
    setIsExpanded(true);
  };

  // 展开/收起处理函数
  const handleToggleExpansion = () => {
    setIsExpanded(!isExpanded);
  };

  // 删除版本
  const deleteVersion = async (index: number) => {
    if (formData.versions.length === 1) {
      toast({
        variant: 'destructive',
        title: '错误',
        description: '至少需要保留一个版本',
      });
      return;
    }
    const res = await vConfirm('确定要删除这个版本吗？');
    if (res) {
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
        description: '请输入模型名称',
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
        });
        setActiveTabValue(index.toString());
        isValid = false;
      }

      if (!version.sign) {
        updateVersion(index, 'filePathError', true);
        toast({
          variant: 'destructive',
          title: '错误',
          description: `请上传版本 ${index + 1} 的${isModel ? '模型文件' : '工作流文件'}`,
        });
        setActiveTabValue(index.toString());
        isValid = false;
      }
    });

    return isValid;
  };

  // 提交表单
  const handleSubmit = async () => {
    const now = Date.now();
    if (now - lastSubmitTimeRef.current < 1500) {
      return;
    }
    lastSubmitTimeRef.current = now;
    if (!validateForm()) {
      return;
    }

    setShowLoading(true);

    try {
      const submitData = {
        ...formData,
        type: formData.type || 'Workflow',
        versions: formData.versions.map((version, index) => ({
          ...version,
          // 只有第一个版本才关联 draft_id
          draft_id: index === 0 && hasDraftId ? Number(workflowId) : null,
          cover_urls: version.cover_urls.length ? version.cover_urls : undefined,
        })),
      };

      // 这里应该调用实际的API
      let res: any;
      if (modelId) {
        await clientFetch(`/x/v1/bizy_models/${modelId}`, {
          method: 'PUT',
          body: submitData,
        });
      } else {
        res = await clientFetch(`/x/v1/bizy_models`, {
          method: 'POST',
          body: submitData,
        });
      }

      // 发布成功后等待2秒再隐藏loading，然后显示确认对话框
      setTimeout(async () => {
        setShowLoading(false);
        markSaved();
        resetBaseline();

        if (modelId) {
          const res = await vConfirm(`${isModel ? '模型' : '工作流'}已发布成功!`, {
            confirmText: '前往查看',
            cancelText: '关闭',
            isClickMode: false,
          });
          if (res) {
            router.push(`/community/models/my/${modelId}`);
          }
        } else {
          const vConfirmRes = await vConfirm(`${isModel ? '模型' : '工作流'}已发布成功!`, {
            isClickMode: false,
            confirmText: '前往查看',
            cancelText: '关闭',
          });
          if (vConfirmRes) {
            router.push(`/community/models/my/${res.data.id}`);
          }
        }
      }, 2000);
    } catch (error) {
      setShowLoading(false);
      console.error('提交失败:', error);
    }
  };

  // const isPublishDisabled = formData.versions.some(
  //   version => version.progress !== undefined && version.progress < 100
  // );

  return (
    <div className="p-4 h-full overflow-y-auto scrollbar-custom bg-[#020617] ">
      <div className="w-full max-w-5xl mx-auto mb-[100px] ">
        <Card className="bg-[#020617]">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              {isModel ? (isEdit ? '编辑模型' : '发布模型') : '发布工作流'}
              {isModel && <CliDownload variant="outline" size="sm" className="flex-shrink-0" />}
            </CardTitle>
          </CardHeader>
          <CardContent className="bg-[#020617]">
            <div className="space-y-4">
              <div>
                <Label htmlFor="modelName">{isModel ? '模型名称' : '工作流名称'}</Label>
                <Input
                  id="modelName"
                  value={formData.name}
                  onChange={e =>
                    setFormData(prev => ({
                      ...prev,
                      name: e.target.value,
                      nameError: false,
                    }))
                  }
                  placeholder={isModel ? '请输入模型名称' : '请输入工作流名称'}
                  className={formData.nameError ? 'border-red-500 mt-2' : 'mt-2'}
                />
              </div>
            </div>
            {isModel && (
              <div className="mt-4">
                <Label>模型类型</Label>
                <div className="mt-2">
                  <Select
                    value={formData.type}
                    onValueChange={value => {
                      setFormData(prev => ({ ...prev, type: value }));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="请选择模型类型" />
                    </SelectTrigger>
                    <SelectContent>
                      {modelOptions.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            {/* 版本管理 - 使用display控制显示 */}
            {formData.versions.length > 0 && (
              <div className="space-y-4 mt-8">
                <div className="flex items-start gap-2 mb-4">
                  <div
                    ref={tabsContainerRef}
                    className={`flex-1 transition-all duration-300 ${
                      isExpanded ? 'h-auto' : 'h-[40px] overflow-hidden'
                    }`}
                  >
                    <div className="bg-transparent border-none p-0 h-auto flex-wrap gap-2 max-w-full justify-start flex">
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
                  </div>
                  {showMoreButton && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleToggleExpansion}
                      className="text-xs bg-slate-800 hover:bg-slate-700 flex-shrink-0"
                    >
                      {isExpanded ? '收起' : `更多版本 (${formData.versions.length - 5}+)`}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={addVersion}
                    className="flex items-center gap-2 flex-shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    添加版本
                  </Button>
                </div>

                {formData.versions.map((version, index) => (
                  <div
                    key={versionIds.current[index] || index}
                    style={{
                      display: activeTabValue === index.toString() ? 'block' : 'none',
                    }}
                  >
                    <Card className="bg-[#020617]">
                      <CardContent className="p-6 space-y-6">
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
                                // version.baseModelError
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
                        <div className="flex flex-col gap-2">
                          <Label>封面图片</Label>
                          <VUploadMultipleImages
                            maxCount={5}
                            defaultImages={version.cover_urls || []}
                            onChange={images => {
                              updateVersion(index, 'cover_urls', images);
                              updateVersion(index, 'coverError', false);
                            }}
                            onUploadingChange={uploading => {
                              updateVersion(index, 'isUploading', uploading);
                            }}
                            uploadType="both"
                            showEditButton={true}
                            className={`mt-2 ${version.coverError ? 'border-red-500 border-2 rounded' : ''}`}
                          />
                        </div>

                        {/* 介绍 */}
                        <div>
                          <Label>{isModel ? '模型介绍' : '工作流介绍'}</Label>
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
                          <Label>{isModel ? '模型文件' : '工作流文件'}</Label>
                          <div className="mt-2">
                            <UploadModule
                              key={`upload-${versionIds.current[index] || index}`}
                              accept={
                                isModel
                                  ? '.safetensors, .pth, .bin, .pt, .ckpt, .gguf, .sft, .onnx'
                                  : '.json'
                              }
                              modelType={isModel ? formData.type : 'Workflow'}
                              isExternallyCompleted={version.isExternallyCompleted}
                              externalFileName={version.path}
                              onStart={() => {
                                updateVersion(index, 'isUploading', true);
                                updateVersion(index, 'disableUpload', true);
                                updateVersion(index, 'uploadProgress', 0);
                                updateVersion(index, 'uploadInfo', {});
                              }}
                              onProgress={p => {
                                // 仅在 0 < 进度 < 100 时视为上传中，避免中断(0)时误判
                                if (typeof p === 'number') {
                                  updateVersion(index, 'isUploading', p > 0 && p < 100);
                                  updateVersion(index, 'uploadProgress', p);
                                }
                              }}
                              onUploadInfo={info => {
                                updateVersion(index, 'uploadInfo', info);
                              }}
                              onExternalCancel={() => {
                                // 重置外部完成状态
                                updateVersion(index, 'isExternallyCompleted', false);
                                updateVersion(index, 'sign', '');
                                updateVersion(index, 'path', '');
                                updateVersion(index, 'isUploading', false);
                                updateVersion(index, 'disableUpload', false);
                                updateVersion(index, 'uploadProgress', 0);
                                updateVersion(index, 'uploadInfo', {});
                                updateVersion(index, 'uploadSuccessful', false);
                              }}
                              onSuccess={payload => {
                                updateVersion(index, 'sign', payload.sha256sum);
                                updateVersion(index, 'path', payload.object_key);
                                updateVersion(index, 'isExternallyCompleted', true);
                                updateVersion(index, 'isUploading', false);
                                updateVersion(index, 'uploadSuccessful', true);
                                updateVersion(index, 'uploadProgress', 100);
                                setHasDraftId(false);
                              }}
                              onError={error => {
                                updateVersion(index, 'isUploading', false);
                                updateVersion(index, 'disableUpload', false);
                                // 如果是中断错误，清除所有上传状态
                                if (error?.code === 'interrupted') {
                                  updateVersion(index, 'uploadProgress', 0);
                                  updateVersion(index, 'uploadInfo', {});
                                  updateVersion(index, 'uploadSuccessful', false);
                                  updateVersion(index, 'sign', '');
                                  updateVersion(index, 'path', '');
                                  updateVersion(index, 'isExternallyCompleted', false);
                                }
                              }}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ))}

                {/* 底部操作按钮 */}
                <div className="flex justify-between items-center pt-6 border-t">
                  <ThrottleButton
                    onClick={handleSubmit}
                    disabled={isAnyVersionUploading || showLoading}
                    className="flex items-center gap-2 min-w-[120px] rounded-full bg-purple-700 hover:bg-purple-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAnyVersionUploading ? '上传中...' : '确定'}
                  </ThrottleButton>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      {/* 全屏 Loading 覆盖层 */}
      {showLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-black/30 rounded-lg p-8 flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="text-lg font-medium text-white">
              {isModel ? '正在发布模型...' : '正在发布工作流...'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
