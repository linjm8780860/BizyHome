'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { Label } from '@/components/ui/label';
import SelectDialog from '@/components/pc/dialog/SelectDialog';
import { ModelSelectConfig } from '@/components/pc/dialog/configs/ModelSelectConfig';
import { ActionType } from '@/components/pc/dialog/configs/BaseConfig';
import { useUserStore } from '@/store/userStore';
import { ChevronDown, X, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/common/ui/dialog';
import {
  type ModelItem,
  parseModelOptions,
  normalizeModelOptions,
  addModelToOptions,
  syncOptionsWithModelList,
  parseModelListFromOptions,
  findModelItemByVersionId,
} from '@/utils/modelOptions';
import { toast } from '@/components/ui/use-toast';

const SelectModelWidget = ({
  value = '',
  label,
  disabled = false,
  modelType,
  onChange,
  className = '',
  nodeId,
  widgetName,
  options,
  isLoadField = false,
  mobileMode = false,
}: any) => {
  // selectedValue 存储 modelVersionId（数字）
  const [selectedValue, setSelectedValue] = useState<number | string>(value);
  const [isLoading, setIsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [modelListDialogOpen, setModelListDialogOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [modelList, setModelList] = useState<ModelItem[]>([]);
  const [tempModelList, setTempModelList] = useState<ModelItem[]>([]); // 临时模型列表
  const [initialSelectedValue, setInitialSelectedValue] = useState<number | string | undefined>(
    undefined
  ); // 打开对话框时的原始选中值（modelVersionId）
  const [focusItemId, setFocusItemId] = useState<number | null>(null);
  const inputRefs = useRef<Map<number, HTMLInputElement>>(new Map());
  const { fetchDictData } = useUserStore();

  // 创建 ModelSelectConfig 实例
  const modelConfig = useMemo(() => new ModelSelectConfig(), []);

  // 初始化：从 options.values 解析出所有模型项，并设置当前选中的值
  useEffect(() => {
    if (!nodeId || !widgetName) return;

    // 解析和规范化 options
    const normalizedOptions = normalizeModelOptions(options);
    const initialModelList = parseModelListFromOptions(normalizedOptions);

    // value 直接是 modelVersionId（数字），不向后兼容
    let currentModelVersionId: number | undefined = undefined;
    // 解析 value：直接是 modelVersionId（数字）
    if (typeof value === 'number') {
      currentModelVersionId = value;
    } else if (value && typeof value === 'object' && 'modelVersionId' in value) {
      // 对象格式，提取 modelVersionId
      currentModelVersionId =
        typeof value.modelVersionId === 'number'
          ? value.modelVersionId
          : typeof value.modelVersionId === 'string'
            ? Number(value.modelVersionId)
            : undefined;
    } else if (typeof value === 'string') {
      // 字符串，尝试转换为数字（不向后兼容，但处理可能的字符串数字）
      const numValue = Number(value);
      currentModelVersionId = isNaN(numValue) ? undefined : numValue;
    }
    // 如果当前 modelVersionId 不在列表中，需要通过 model_version_map 反向查找 modelName
    if (currentModelVersionId !== undefined && currentModelVersionId !== null) {
      const existingItem = initialModelList.find(
        item => item.modelVersionId === currentModelVersionId
      );
      if (!existingItem) {
        // 通过 modelVersionId 查找 ModelItem
        const foundItem = findModelItemByVersionId(normalizedOptions, currentModelVersionId);
        if (foundItem) {
          initialModelList.push(foundItem);
        }
      }
    }

    // 更新 modelList
    setModelList(initialModelList);

    // 设置当前选中的值（使用 modelVersionId，数字）
    if (currentModelVersionId !== undefined && currentModelVersionId !== null) {
      setSelectedValue(currentModelVersionId);
    } else if (initialModelList.length > 0 && initialModelList[0].modelVersionId !== undefined) {
      // 如果没有当前值，选择第一个的 modelVersionId
      setSelectedValue(initialModelList[0].modelVersionId!);
    }
  }, [value, nodeId, widgetName, options, isLoadField]);

  const openDialog = async (item?: ModelItem) => {
    if (!disabled || isLoading) return;

    setIsLoading(true);

    try {
      // 获取字典数据
      fetchDictData();

      // 如果是在切换现有模型，记录正在编辑的项ID
      if (item) {
        setEditingItemId(item.id);
      } else {
        setEditingItemId(null);
      }

      // 初始化配置，如果是在切换现有模型，传入当前选中的模型
      await modelConfig.initialize({
        modelType: modelType || [],
        selectedBaseModels: item ? [item.modelName] : [],
      });

      setDialogOpen(true);
    } catch (error) {
      console.error('初始化配置失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (result: any) => {
    if (!nodeId || !widgetName) return;

    if (result.actionType === ActionType.APPLY_WIDGET) {
      const modelName = result.data?.model;
      const modelVersionId = result.data?.version?.id ? Number(result.data.version.id) : undefined;
      const thumbnail =
        result.data?.version?.thumbnail ||
        result.data?.thumbnail ||
        result.data?.version?.cover_image ||
        result.data?.cover_image;
      if (modelName) {
        if (editingItemId) {
          const editingItem = tempModelList.find(item => item.id === editingItemId);
          if (editingItem) {
            // 编辑时，检查新的 modelVersionId 是否与其他项重复（排除当前编辑的项）
            if (modelVersionId !== undefined && modelVersionId !== null) {
              const existingItem = tempModelList.find(
                item => item.id !== editingItemId && item.modelVersionId === modelVersionId
              );
              if (existingItem) {
                // 如果重复，聚焦到已存在的项
                setModelListDialogOpen(true);
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    setFocusItemId(existingItem.id);
                  });
                });
                setDialogOpen(false);
                setEditingItemId(null);
                return;
              }
            }
            // 更新编辑的项
            setTempModelList(prev =>
              prev.map(item =>
                item.id === editingItemId
                  ? {
                      ...item,
                      modelName: modelName,
                      displayName: item.displayName || modelName,
                      modelVersionId: modelVersionId,
                      thumbnail: thumbnail || item.thumbnail,
                    }
                  : item
              )
            );
          }
        } else {
          // 添加新模型时，根据 modelVersionId 去重
          if (modelVersionId !== undefined && modelVersionId !== null) {
            const existingItem = tempModelList.find(item => item.modelVersionId === modelVersionId);
            if (existingItem) {
              // 如果已存在相同的 modelVersionId，聚焦到已存在的项
              setModelListDialogOpen(true);
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  setFocusItemId(existingItem.id);
                });
              });
              setDialogOpen(false);
              setEditingItemId(null);
              return;
            }
          }

          const newId =
            modelVersionId !== undefined && modelVersionId !== null
              ? modelVersionId
              : Date.now() + Math.floor(Math.random() * 1000);

          const newItem: ModelItem = {
            id: newId,
            displayName: modelName,
            modelName: modelName,
            modelVersionId: modelVersionId,
            thumbnail: thumbnail,
          };

          const newTempModelList = [...tempModelList, newItem];
          setTempModelList(newTempModelList);
          setModelListDialogOpen(true);
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              setFocusItemId(newId);
            });
          });
        }
      }
    }
    setDialogOpen(false);
    setEditingItemId(null);
  };

  // 当对话框打开且需要聚焦时，自动聚焦到输入框
  useEffect(() => {
    if (modelListDialogOpen && focusItemId) {
      const focusInput = () => {
        const input = inputRefs.current.get(focusItemId);
        if (input) {
          input.focus();
          input.select();
          setFocusItemId(null);
          return true;
        }
        return false;
      };

      if (!focusInput()) {
        const timer = setTimeout(() => {
          if (!focusInput()) {
            setTimeout(focusInput, 100);
          }
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [modelListDialogOpen, focusItemId, tempModelList]);

  const handleModelSelect = (item: ModelItem) => {
    // 外部下拉框选中时，使用 modelVersionId（数字）作为选中值
    if (item.modelVersionId !== undefined && item.modelVersionId !== null) {
      setSelectedValue(item.modelVersionId);
    }

    if (isLoadField) {
      const parsedOptions = parseModelOptions(options);
      if (parsedOptions) {
        try {
          // 使用工具函数添加/更新模型映射
          const updatedOptions = addModelToOptions(parsedOptions, item);
          // 传递 displayName（字符串）和更新后的 options
          onChange?.({
            value: item.displayName,
            options: updatedOptions,
          });
        } catch (error) {
          // 捕获 displayName 重复错误并显示提示
          if (error instanceof Error) {
            toast({
              title: '操作失败',
              description: error.message,
              variant: 'destructive',
            });
          }
          return; // 如果出错，不执行后续的 onChange
        }
      } else {
        // 如果没有 options，只传递 displayName（向后兼容）
        onChange?.(item.displayName);
      }
    } else {
      // 其他 widget 传递对象，也需要更新 options
      const parsedOptions = parseModelOptions(options);
      let updatedOptions = parsedOptions;
      if (parsedOptions && item.modelVersionId !== undefined) {
        try {
          updatedOptions = addModelToOptions(parsedOptions, item);
        } catch (error) {
          // 如果更新失败，使用原始 options
          console.warn('更新 options 失败:', error);
        }
      }
      onChange?.({
        modelName: item.modelName,
        modelVersionId: item.modelVersionId,
        options: updatedOptions,
      });
    }
  };

  const handleDisplayNameChange = (itemId: number, newDisplayName: string) => {
    if (!nodeId || !widgetName) return;

    // 检查 displayName 是否重复（排除当前项）
    const currentItem = tempModelList.find(item => item.id === itemId);
    if (currentItem) {
      const otherItems = tempModelList.filter(item => item.id !== itemId);
      const isDuplicate = otherItems.some(item => item.displayName === newDisplayName);

      if (isDuplicate) {
        toast({
          title: '别名重复',
          description: `显示名称 "${newDisplayName}" 已存在，请使用不同的名称`,
          variant: 'destructive',
        });
        return; // 如果重复，不更新
      }
    }

    // 只更新临时列表
    setTempModelList(prev =>
      prev.map(item => (item.id === itemId ? { ...item, displayName: newDisplayName } : item))
    );
  };

  const handleDeleteModel = (e: React.MouseEvent, itemId: number) => {
    e.stopPropagation();
    e.preventDefault();
    if (!nodeId || !widgetName) return;

    const deletedItem = tempModelList.find(item => item.id === itemId);
    if (!deletedItem) return;

    const newTempModelList = tempModelList.filter(item => item.id !== itemId);
    setTempModelList(newTempModelList);
    // 删除模型时，不影响选中值
  };

  const selectableModels = modelList.filter(
    item => item.modelVersionId !== undefined && item.modelVersionId !== null
  );

  const handleModelValueChange = (nextValue: string) => {
    const modelVersionId = Number(nextValue);
    const selectedItem = modelList.find(item => item.modelVersionId === modelVersionId);
    if (selectedItem) {
      handleModelSelect(selectedItem);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <Label className="text-sm font-medium text-gray-200">{label}</Label>}
      <div className="flex flex-col items-center gap-2">
        <div className="flex-1 w-full min-w-0">
          {mobileMode ? (
            <div className="relative">
              <select
                value={
                  selectedValue !== undefined && selectedValue !== null ? String(selectedValue) : ''
                }
                disabled={disabled || isLoading}
                onChange={event => handleModelValueChange(event.target.value)}
                className={`h-12 w-full appearance-none rounded-xl border border-slate-700 bg-slate-950 px-4 pr-10 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/40 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
              >
                {(selectedValue === undefined ||
                  selectedValue === null ||
                  selectedValue === '') && (
                  <option value="" disabled>
                    请选择模型
                  </option>
                )}
                {selectableModels.map(item => (
                  <option key={item.id} value={String(item.modelVersionId)}>
                    {item.displayName || item.modelName}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          ) : (
            <Select
              value={
                selectedValue !== undefined && selectedValue !== null ? String(selectedValue) : ''
              }
              disabled={disabled || isLoading}
              onValueChange={handleModelValueChange}
            >
              <SelectTrigger
                disabled={disabled || isLoading}
                className={`w-full bg-gray-950 border-gray-700 text-gray-200 focus:border-purple-500 ${
                  disabled || isLoading ? 'opacity-50 cursor-not-allowed' : ''
                } ${className}`}
              >
                <SelectValue placeholder="请选择模型" />
              </SelectTrigger>
              <SelectContent>
                {selectableModels.map(item => (
                  <SelectItem key={item.id} value={String(item.modelVersionId)}>
                    {item.displayName || item.modelName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {disabled && !mobileMode && (
          <Button
            className="w-14 h-6 ml-auto bg-purple-600 hover:bg-purple-700 text-white text-xs"
            onClick={() => {
              // 打开对话框时，初始化临时列表和原始选中值
              setTempModelList([...modelList]);
              setInitialSelectedValue(selectedValue);
              setModelListDialogOpen(true);
            }}
            disabled={!disabled}
          >
            备选模型
          </Button>
        )}
      </div>

      {/* 模型列表弹窗 */}
      <Dialog
        open={modelListDialogOpen}
        onOpenChange={open => {
          if (open) {
            // 打开对话框时，初始化临时列表和原始选中值
            setTempModelList([...modelList]);
            setInitialSelectedValue(selectedValue);
          } else {
            // 关闭对话框时，重置临时状态
            setTempModelList([]);
            setInitialSelectedValue(undefined);
            setFocusItemId(null);
          }
          setModelListDialogOpen(open);
        }}
      >
        <DialogContent className="max-w-3xl h-[80vh] bg-gray-900 border-gray-700 flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-gray-200">管理备选模型</DialogTitle>
          </DialogHeader>
          {/* 说明文字 */}
          <div className="mt-4 mb-3 px-1 flex items-center justify-between pr-2">
            <p className="text-xs text-gray-400">
              第一个模型为默认值，不可删除，只能修改别名。同一个模型只能添加一个，不能重复添加。
            </p>
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  if (tempModelList.length < 20) {
                    setModelListDialogOpen(false);
                    openDialog();
                  }
                }}
                disabled={isLoading || tempModelList.length >= 20}
                className={`p-1.5 hover:bg-gray-700/50 rounded bg-purple-600 text-white-400 hover:bg-purple-700 transition-colors ${
                  isLoading || tempModelList.length >= 20 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title={tempModelList.length >= 20 ? '最多添加20个模型' : '添加模型'}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
          {/* 表格内容 - 可滚动区域 */}
          <div className="overflow-y-auto scrollbar-custom flex-1 px-1">
            <div className="space-y-2">
              {tempModelList.map((item, index) => {
                return (
                  <div
                    key={item.id}
                    className={`group grid grid-cols-[30px_1fr_2fr_40px] gap-3 items-center rounded-lg transition-all ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {/* Index 列 */}
                    <div className="text-sm text-gray-300 flex items-center">
                      {index === 0 ? (
                        <span className="text-gray-300/50 font-medium" title="默认值">
                          {index + 1}
                        </span>
                      ) : (
                        index + 1
                      )}
                    </div>

                    {/* 原名列 */}
                    <div className="text-sm text-gray-300 truncate" title={item.modelName}>
                      {index === 0 ? (
                        <span className="text-gray-300/50 font-medium" title="默认值">
                          {item.modelName}
                        </span>
                      ) : (
                        item.modelName
                      )}
                    </div>

                    {/* 别名输入框 */}
                    <div className="min-w-0">
                      <Input
                        ref={el => {
                          if (el) {
                            inputRefs.current.set(item.id, el);
                          } else {
                            inputRefs.current.delete(item.id);
                          }
                        }}
                        value={item.displayName}
                        onChange={e => handleDisplayNameChange(item.id, e.target.value)}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => e.stopPropagation()}
                        disabled={isLoading}
                        className="h-10 text-sm bg-gray-700/80 border-gray-600 text-white focus:border-purple-500 focus:ring-1 focus:ring-purple-50"
                        placeholder="输入别名"
                        title={item.displayName}
                      />
                    </div>

                    {/* 删除按钮 */}
                    <div className="flex items-center justify-center flex-shrink-0">
                      <button
                        type="button"
                        onClick={e => {
                          if (index === 0) {
                            return;
                          }
                          e.stopPropagation();
                          handleDeleteModel(e, item.id);
                        }}
                        disabled={isLoading || index === 0}
                        className={`p-2 hover:bg-gray-700/50 rounded text-gray-400 hover:text-red-400 transition-colors ${
                          index === 0 ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        title={index === 0 ? '默认值不能删除' : '删除'}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-4 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                // 取消：重置临时状态，关闭对话框
                setTempModelList([...modelList]);
                setInitialSelectedValue(selectedValue);
                setModelListDialogOpen(false);
              }}
              disabled={isLoading}
              className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:text-white"
            >
              取消
            </Button>
            <Button
              onClick={() => {
                // 确认前先验证所有 displayName 是否重复
                const displayNameSet = new Set<string>();
                const duplicateDisplayNames: string[] = [];

                tempModelList.forEach(item => {
                  if (displayNameSet.has(item.displayName)) {
                    if (!duplicateDisplayNames.includes(item.displayName)) {
                      duplicateDisplayNames.push(item.displayName);
                    }
                  } else {
                    displayNameSet.add(item.displayName);
                  }
                });

                if (duplicateDisplayNames.length > 0) {
                  toast({
                    title: '别名重复',
                    description: `显示名称 "${duplicateDisplayNames.join('", "')}" 重复，请使用不同的名称`,
                    variant: 'destructive',
                  });
                  return; // 如果有重复，不执行确认操作
                }

                // 确认：应用临时列表到正式列表，使用打开对话框时的原始选中值（modelVersionId）
                const finalModelList = [...tempModelList];
                const finalSelectedValue = initialSelectedValue;

                setModelList(finalModelList);
                if (finalSelectedValue !== undefined && finalSelectedValue !== null) {
                  setSelectedValue(finalSelectedValue);
                }

                // 使用工具函数同步 options（无论是否有选中值都需要更新）
                const parsedOptions = parseModelOptions(options) || normalizeModelOptions({});
                const updatedOptions = syncOptionsWithModelList(parsedOptions, finalModelList);

                // 调用 onChange 更新数据：传递 modelVersionId（数字）和更新后的 options
                if (finalSelectedValue !== undefined && finalSelectedValue !== null) {
                  const modelVersionId =
                    typeof finalSelectedValue === 'number'
                      ? finalSelectedValue
                      : Number(finalSelectedValue);
                  const selectedItem = finalModelList.find(
                    item => item.modelVersionId === modelVersionId
                  );
                  if (selectedItem) {
                    if (isLoadField) {
                      // 传递 displayName（字符串）和更新后的 options
                      onChange?.({
                        value: selectedItem.displayName,
                        options: updatedOptions,
                      });
                    } else {
                      onChange?.({
                        modelName: selectedItem.modelName,
                        modelVersionId: selectedItem.modelVersionId,
                        options: updatedOptions,
                      });
                    }
                  }
                } else if (isLoadField) {
                  // 传递 undefined 和更新后的 options
                  onChange?.({
                    value: undefined,
                    options: updatedOptions,
                  });
                } else {
                  onChange?.({
                    modelName: '',
                    modelVersionId: undefined,
                    options: updatedOptions,
                  });
                }

                setModelListDialogOpen(false);
              }}
              disabled={isLoading}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              确认
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {dialogOpen && (
        <SelectDialog
          open={dialogOpen}
          widgetType="model"
          dialogConfig={{
            modelType: modelType || [],
            selectedBaseModels: [],
          }}
          config={modelConfig}
          onSelect={handleSelect}
          onClose={() => {
            setModelListDialogOpen(true);
            setDialogOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default SelectModelWidget;
