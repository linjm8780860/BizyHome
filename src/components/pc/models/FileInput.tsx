import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface FileInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onFileChange?: (file: File | null) => void;
  preview?: boolean;
}

const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>(
  ({ className, onFileChange, preview = true, accept, ...props }, ref) => {
    const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // 处理文件选择
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;
      setSelectedFile(file);

      if (file && onFileChange) {
        onFileChange(file);
      }

      // 如果是图片且需要预览
      if (file && preview && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setPreviewUrl(null);
      }
    };

    // 清除选择的文件
    const clearFile = () => {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setSelectedFile(null);
      setPreviewUrl(null);
      if (onFileChange) {
        onFileChange(null);
      }
    };

    // 是否为图片文件
    const isImageFile = selectedFile?.type.startsWith('image/');

    // 是否显示预览
    const showPreview = preview && isImageFile && previewUrl;

    return (
      <div className={cn('flex flex-col gap-2', className)}>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1"
          >
            {selectedFile ? '更换文件' : '选择文件'}
          </Button>

          {selectedFile && (
            <Button
              type="button"
              variant="outline"
              onClick={clearFile}
              className="text-red-500 border-red-200 hover:bg-red-50"
            >
              清除
            </Button>
          )}
        </div>

        {selectedFile && (
          <div className="text-sm text-gray-500 truncate">
            已选: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
          </div>
        )}

        {showPreview && (
          <div className="mt-2 relative w-full h-32 bg-gray-100 rounded-md overflow-hidden">
            <img src={previewUrl!} alt="Preview" className="w-full h-full object-contain" />
          </div>
        )}

        <input
          type="file"
          className="sr-only"
          onChange={handleFileChange}
          ref={e => {
            // 同时更新两个ref
            if (typeof ref === 'function') {
              ref(e);
            } else if (ref) {
              ref.current = e;
            }
            fileInputRef.current = e;
          }}
          accept={accept}
          {...props}
        />
      </div>
    );
  }
);

FileInput.displayName = 'FileInput';

export { FileInput };
