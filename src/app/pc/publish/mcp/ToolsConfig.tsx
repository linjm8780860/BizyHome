'use client';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { HelpCircle } from 'lucide-react';
import VTooltip from '@/components/pc/models/vTooltip';
import { McpFormData, ToolProperty } from './types';

interface ToolsConfigProps {
  formData: McpFormData;
  setFormData: (data: McpFormData) => void;
}

export default function ToolsConfig({ formData, setFormData }: ToolsConfigProps) {
  const updateProperty = (index: number, field: keyof ToolProperty, value: any) => {
    const newProperties = [...formData.tool.properties];
    newProperties[index] = { ...newProperties[index], [field]: value };
    setFormData({
      ...formData,
      tool: { ...formData.tool, properties: newProperties },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="tool_name" className="text-sm font-medium text-slate-200">
          方法名称<span className="text-red-500 ml-1">*</span>
        </Label>
        <div className="relative mt-2">
          <Input
            id="tool_name"
            value={formData.tool.name}
            onChange={e =>
              setFormData({
                ...formData,
                tool: { ...formData.tool, name: e.target.value },
              })
            }
            placeholder="generate_image"
            maxLength={100}
            className="bg-[#0a0a0a] border-slate-600 text-white placeholder:text-slate-400 focus:border-purple-500 focus:ring-purple-500 pr-20"
          />
          <span className="absolute right-3 bottom-2 text-xs text-slate-400 pointer-events-none">
            {formData.tool.name.length}/100
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-1">只能包含小写字母和下划线</p>
      </div>

      <div>
        <Label
          htmlFor="tool_intro"
          className="text-sm font-medium text-slate-200 flex items-center gap-1"
        >
          方法描述 <span className="text-red-500 ml-1">*</span>
          <VTooltip content="向AI解释方法是能做什么，描述的准确性会影响AI在选取了工具时的判断">
            <HelpCircle className="w-3 h-3 text-slate-400 hover:text-slate-200 cursor-help" />
          </VTooltip>
        </Label>
        <div className="relative mt-2">
          <Textarea
            id="tool_intro"
            value={formData.tool.intro}
            onChange={e =>
              setFormData({
                ...formData,
                tool: { ...formData.tool, intro: e.target.value },
              })
            }
            placeholder="请输入方法描述"
            maxLength={300}
            className="bg-[#0a0a0a] border-slate-600 text-white placeholder:text-slate-400 focus:border-purple-500 focus:ring-purple-500 pr-16 pb-6"
          />
          <span className="absolute right-3 bottom-2 text-xs text-slate-400 pointer-events-none">
            {formData.tool.intro.length}/300
          </span>
        </div>
      </div>

      <div>
        <Label className="text-sm font-medium text-slate-200">方法参数</Label>
        <div className="space-y-4 mt-3">
          {formData.tool.properties.map((property, index) => (
            <div key={index} className="p-4 bg-[#101729] rounded-lg border border-slate-600">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-1 text-xs border border-slate-500 rounded bg-slate-700 text-slate-300">
                    {property.variable_type}
                  </span>
                  <span className="font-medium text-slate-200">{property.field_label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={property.required}
                    onCheckedChange={checked => updateProperty(index, 'required', checked)}
                    className="data-[state=checked]:bg-purple-700"
                  />
                  <Label className="text-xs text-slate-300">必填</Label>
                </div>
              </div>

              <div>
                <Label className="text-sm text-slate-300 flex items-center gap-1">
                  参数描述 <span className="text-red-500 ml-1">*</span>
                  <VTooltip content="向AI解释参数的作用、取值范围，描述的准确性会影响AI对参数取值的判断">
                    <HelpCircle className="w-3 h-3 text-slate-400 hover:text-slate-200 cursor-help" />
                  </VTooltip>
                </Label>
                <div className="relative mt-2">
                  <Textarea
                    value={property.variable_desc}
                    onChange={e => updateProperty(index, 'variable_desc', e.target.value)}
                    placeholder="请输入参数描述"
                    maxLength={1000}
                    className="bg-[#101729] border-slate-500 text-white placeholder:text-slate-400 focus:border-purple-500 focus:ring-purple-500 pr-20 pb-6"
                  />
                  <span className="absolute right-3 bottom-2 text-xs text-slate-400 pointer-events-none">
                    {property.variable_desc.length}/1000
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
