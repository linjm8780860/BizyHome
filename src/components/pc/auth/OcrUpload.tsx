import React from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OcrUploadProps {
  onFileSelect: (file: File) => void;
  isLoading?: boolean;
  demoImage: string;
  title: string;
  subTitle?: string;
  description: string;
  className?: string;
  initialImage?: string;
}

export default function OcrUpload({
  onFileSelect,
  isLoading,
  demoImage,
  title,
  subTitle,
  description,
  className,
  initialImage,
}: OcrUploadProps) {
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(initialImage || null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 预览
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      onFileSelect(file);
    }
    e.target.value = '';
  };

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div className={cn('space-y-4', className)}>
      <div className="space-y-3 px-1">
        <h4 className="text-[16px] font-medium text-slate-100">{title}</h4>
      </div>
      <div className="bg-[#0F172A] border border-slate-800 rounded-lg p-4 space-y-3">
        {subTitle && (
          <h5 className="text-[14px] font-medium text-slate-100 leading-relaxed">{subTitle}</h5>
        )}
        <p className="text-[12px] font-medium text-slate-500 leading-relaxed">{description}</p>
        <div className="flex items-center gap-4">
          <div className="relative group h-[131px] w-[212px] rounded-lg border border-dashed border-slate-500 bg-slate-800/40 hover:bg-slate-800/60 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden">
            {isLoading ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#6E29F6]" />
            ) : previewUrl ? (
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <>
                <Plus
                  className="w-7 h-7 stroke-[2.5] text-slate-500 group-hover:text-[#6E29F6] transition-colors"
                  aria-hidden
                />
                <p className="text-[12px] font-medium text-slate-500 group-hover:text-slate-400 text-center px-2">
                  点击添加文件或拖拽文件到此处
                </p>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/bmp,image/jpg"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
              onChange={handleFileChange}
              disabled={isLoading}
            />
          </div>
          <div className="hidden md:flex items-center justify-center">
            <img
              src={demoImage}
              alt="Demo"
              className="max-h-[131px] rounded shadow-sm opacity-80"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
