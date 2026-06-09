'use client';

import MarkdownEditor from '@/components/common/markdown/Index';
// import { McpDetailData } from '@/types/mcp';

interface McpDescriptionProps {
  description: string;
}

export default function McpDescription({ description }: McpDescriptionProps) {
  return (
    <div className="border border-slate-700 rounded-lg py-4 px-6 mb-6">
      <h2 className="text-2xl font-semibold text-slate-100">说明</h2>
      <div className="prose prose-invert max-w-none pt-2">
        <MarkdownEditor previewMode={true} value={description} onChange={() => {}} />
      </div>
    </div>
  );
}
