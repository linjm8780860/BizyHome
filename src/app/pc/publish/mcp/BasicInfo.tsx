'use client';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { HelpCircle } from 'lucide-react';
import MarkdownEditor from '@/components/common/markdown/Index';
import VTooltip from '@/components/pc/models/vTooltip';
import VUploadImage from '@/components/common/upload/vUploadImage';
import { McpFormData } from './types';

interface BasicInfoProps {
  formData: McpFormData;
  setFormData: (data: McpFormData) => void;
  onIconUploadingChange?: (isUploading: boolean) => void;
}

export default function BasicInfo({
  formData,
  setFormData,
  onIconUploadingChange,
}: BasicInfoProps) {
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="name" className="text-sm font-medium text-slate-200 bg-[#020617]">
          MCP名称 <span className="text-red-500 ml-1">*</span>
        </Label>
        <div className="relative mt-2">
          <Input
            id="name"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            placeholder="请输入MCP名称"
            maxLength={50}
            className="bg-[#0a0a0a] border-slate-600 text-white placeholder:text-slate-400 focus:border-purple-500 focus:ring-purple-500 pr-16"
          />
          <span className="absolute right-3 bottom-2 text-xs text-slate-400 pointer-events-none">
            {formData.name.length}/50
          </span>
        </div>
      </div>
      <div>
        <Label className="text-sm font-medium text-slate-200">Logo图标</Label>
        <VUploadImage
          modelValue={formData.icon}
          onChange={value => setFormData({ ...formData, icon: value })}
          onUploadingChange={onIconUploadingChange}
          uploadType="image"
          className="mt-2"
        />
      </div>

      <div>
        <Label htmlFor="description" className="text-sm font-medium text-slate-200">
          概要 <span className="text-red-500 ml-1">*</span>
        </Label>
        <div className="mt-2 min-h-[200px] border border-slate-600 rounded-md overflow-hidden">
          <MarkdownEditor
            value={formData.description}
            onChange={value => setFormData({ ...formData, description: value })}
            className="bg-[#0a0a0a]"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="intro" className="text-sm font-medium text-slate-200">
          简要描述 <span className="text-red-500 ml-1">*</span>
        </Label>
        <div className="relative mt-2">
          <Textarea
            id="intro"
            value={formData.intro}
            onChange={e => setFormData({ ...formData, intro: e.target.value })}
            placeholder="请输入简要描述"
            maxLength={100}
            className="bg-[#0a0a0a] border-slate-600 text-white placeholder:text-slate-400 focus:border-purple-500 focus:ring-purple-500 pr-16 pb-6"
          />
          <span className="absolute right-3 bottom-2 text-xs text-slate-400 pointer-events-none">
            {formData.intro.length}/100
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          id="public"
          checked={formData.public}
          onCheckedChange={checked => setFormData({ ...formData, public: checked })}
          disabled
          className="data-[state=checked]:bg-purple-700"
        />
        <Label
          htmlFor="public"
          className="flex items-center gap-2 text-sm font-medium text-slate-200"
        >
          是否公开
          <VTooltip content="MCP的可见性与AI应用保持一致">
            <HelpCircle className="w-4 h-4 text-slate-400 cursor-help" />
          </VTooltip>
        </Label>
      </div>
    </div>
  );
}
