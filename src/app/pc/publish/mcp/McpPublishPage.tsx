'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
// import { ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { clientFetch } from '@/utils/clientFetch';
import { McpFormData, InputNode, McpSubmitData } from './types';
import { validateForm, getVariableType, generateComboDescription, processIconUrl } from './utils';
import BasicInfo from './BasicInfo';
import ToolsConfig from './ToolsConfig';
import ApiConfig from './ApiConfig';
import { vAlert } from '@/components/vAlert';
import { useDirtySnapshot, useLeaveGuard } from '@/hooks/useLeaveGuard';

const getMcpLeaveGuardData = (data: McpFormData) => ({
  name: data.name,
  config_name: data.config_name,
  description: data.description,
  intro: data.intro,
  icon: data.icon,
  public: data.public,
  tool: {
    name: data.tool.name,
    intro: data.tool.intro,
    properties: data.tool.properties.map(prop => ({
      id: prop.id,
      input_node_id: prop.input_node_id,
      variable_desc: prop.variable_desc,
      required: prop.required,
    })),
  },
});

export default function McpPublishPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [iconUploading, setIconUploading] = useState(false);
  const [appData, setAppData] = useState<any>(null);
  // const [mcpData, setMcpData] = useState<any>(null);
  const source = searchParams.get('source');
  const mode = searchParams.get('mode');
  const mcpId = searchParams.get('mcp_id');
  const isEditMode = mode === 'edit' && mcpId;
  const [formData, setFormData] = useState<McpFormData>({
    name: '',
    config_name: '',
    description: '',
    intro: '',
    icon: 'bizyair',
    public: false,
    tool: {
      name: 'generate_image',
      intro: '',
      properties: [],
    },
  });
  const formDataRef = useRef(formData);
  formDataRef.current = formData;
  const leaveGuardData = useMemo(() => getMcpLeaveGuardData(formData), [formData]);
  const { isDirty, resetBaseline } = useDirtySnapshot(leaveGuardData);
  const { guardedBack, markSaved } = useLeaveGuard({
    enabled: (isDirty || iconUploading) && !loading,
    router,
  });

  // 获取应用数据和MCP数据
  useEffect(() => {
    const appId = searchParams?.get('id');
    if (appId) {
      getAppData(appId);
    }
    if (isEditMode && mcpId) {
      getMcpData(mcpId);
    }
  }, [searchParams, isEditMode, mcpId]);

  const getAppData = async (appId: string) => {
    const res = await clientFetch(`/x/v1/webapp/${appId}?source=${source}`);
    if (res.data) {
      setAppData(res.data);

      // 如果不是编辑模式，初始化表单数据
      if (!isEditMode) {
        const properties =
          res.data.input_nodes?.map((node: InputNode) => {
            let defaultDesc = node.field_tooltip || '';
            // 如果是combo类型，生成默认描述
            if (node.field_type === 'combo' && node.field_options) {
              const comboDesc = generateComboDescription(
                node.field_label,
                node.field_options,
                node.is_load_field || false
              );
              if (comboDesc) {
                defaultDesc = comboDesc;
              }
            }
            return {
              id: node.id,
              input_node_id: node.id,
              variable_desc: defaultDesc,
              required: false,
              variable_type: getVariableType(node.field_type),
              variable_name: node.variable_name,
              field_label: node.field_label,
            };
          }) || [];

        const prev = formDataRef.current;
        const nextFormData: McpFormData = {
          ...prev,
          name: res.data.name || '',
          public: res.data.public || false,
          icon: res.data.cover_urls?.[0] || 'bizyair',
          tool: {
            ...prev.tool,
            properties,
          },
        };
        formDataRef.current = nextFormData;
        setFormData(nextFormData);
        resetBaseline(getMcpLeaveGuardData(nextFormData));
      }
    }
  };

  const getMcpData = async (mcpId: string) => {
    const res = await clientFetch(`/x/v1/mcp_server/${mcpId}/detail`);
    if (res.data) {
      // setMcpData(res.data);
      // 获取第一个工具的数据（通常只有一个工具）
      const firstTool = res.data.tools?.[0] || {};
      // 用MCP数据预填充表单
      const nextFormData: McpFormData = {
        name: res.data.name || '',
        config_name: res.data.config_name?.replace('-mcp', '') || '',
        description: res.data.description || '',
        intro: res.data.intro || '',
        icon: res.data.icon || 'bizyair',
        public: res.data.public || false,
        tool: {
          name: firstTool.name || 'generate_image',
          intro: firstTool.intro || '',
          properties: firstTool.properties || [],
        },
      };
      setFormData(nextFormData);
      formDataRef.current = nextFormData;
      resetBaseline(getMcpLeaveGuardData(nextFormData));
    }
  };

  const handleSubmit = async () => {
    const errors = validateForm(formData);
    if (errors.length > 0) {
      toast({
        title: '表单验证失败',
        description: errors.join('\n'),
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const submitData: McpSubmitData = {
        bizy_model_id: appData?.bizy_model_id || 0,
        bizy_model_version_id: appData?.id || 0,
        name: formData.name.trim(),
        config_name: formData.config_name.trim() + '-mcp',
        description: formData.description.trim(),
        intro: formData.intro.trim(),
        icon: processIconUrl(formData.icon),
        tool: {
          name: formData.tool.name.trim(),
          intro: formData.tool.intro.trim(),
          properties: formData.tool.properties.map(prop => ({
            id: prop.id,
            input_node_id: prop.input_node_id,
            variable_desc: prop.variable_desc.trim(),
            required: prop.required,
          })),
        },
      };

      const endpoint = isEditMode ? `/x/v1/mcp_server/${mcpId}` : '/x/v1/mcp_server';
      const method = isEditMode ? 'PUT' : 'POST';

      const res = await clientFetch(endpoint, {
        method,
        body: submitData,
      });

      if (res.code === 20000) {
        const newMcpId = isEditMode ? mcpId : res.data?.mcp_id;
        toast({
          title: isEditMode ? '修改成功' : '创建成功',
          description: isEditMode ? 'MCP Server修改成功' : 'MCP Server创建成功',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 1000,
        });
        markSaved();
        resetBaseline();
        await vAlert(isEditMode ? '修改MCP Server成功' : '创建MCP Server成功', {
          confirmText: '前往查看',
          isClickMode: false,
        });
        const isPublic = appData?.public || false;
        if (isPublic) {
          router.push('/community/mcp');
        } else if (newMcpId) {
          router.push(`/community/mcp/${newMcpId}`);
        } else {
          router.push('/community/mcp');
        }
      } else {
        // 处理API错误响应
        toast({
          title: isEditMode ? '修改失败' : '创建失败',
          description: res.message || '操作失败，请重试',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('MCP操作失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 overflow-y-auto scrollbar-custom h-full">
      <div className="w-full max-w-4xl mx-auto">
        {/* 头部 */}
        <div className="flex items-center gap-4 mb-8">
          <h1 className="text-2xl font-bold text-white">{isEditMode ? '修改MCP' : '发布MCP'}</h1>
        </div>

        <div className="grid gap-6">
          {/* 基本信息 */}
          <div className="bg-[#020617] rounded-lg border border-[#475569] p-6">
            <h2 className="text-lg font-semibold text-white mb-6">基本信息</h2>
            <BasicInfo
              formData={formData}
              setFormData={setFormData}
              onIconUploadingChange={setIconUploading}
            />
          </div>

          {/* 工具定义 */}
          <div className="bg-[#020617] rounded-lg border border-[#475569] p-6">
            <h2 className="text-lg font-semibold text-white mb-6">工具定义</h2>
            <ToolsConfig formData={formData} setFormData={setFormData} />
          </div>

          {/* API配置 */}
          <div className="bg-[#020617] rounded-lg border border-[#475569] p-6">
            <h2 className="text-lg font-semibold text-white mb-6">API配置</h2>
            <ApiConfig formData={formData} setFormData={setFormData} />
          </div>

          {/* 提交按钮 */}
          <div className="flex justify-end gap-4 pt-6  border-slate-700">
            <Button
              variant="outline"
              onClick={() => guardedBack()}
              className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              取消
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading}
              className="bg-purple-700 hover:bg-purple-600 text-white"
            >
              {loading
                ? isEditMode
                  ? '修改中...'
                  : '创建中...'
                : isEditMode
                  ? '修改MCP Server'
                  : '创建MCP Server'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
