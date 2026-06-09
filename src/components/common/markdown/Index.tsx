import React, { useState, useRef, useCallback, useEffect } from 'react';
import MDEditor, { commands, ICommand } from '@uiw/react-md-editor';
import { Maximize, Image, Video } from 'lucide-react';
import { formatToWebp, imageToOss } from '../upload/imageToOss';
import { useToast } from '@/components/ui/use-toast';
import '@uiw/react-md-editor/markdown-editor.css';
import '@uiw/react-markdown-preview/markdown.css';

// 工具栏按钮类型定义
export type ToolbarButton =
  | 'bold'
  | 'italic'
  | 'strikethrough'
  | 'title'
  | 'divider'
  | 'link'
  | 'quote'
  | 'code'
  | 'comment'
  | 'image'
  | 'table'
  | 'imageUpload'
  | 'videoUpload';

// Markdown 编辑器接口
interface MarkdownEditorProps {
  editorId?: string;
  value?: string;
  onChange?: (value: string) => void;
  onUploadStart?: (isUploading: boolean) => void;
  className?: string;
  height?: number;
  theme?: 'light' | 'dark';
  autoDetectCode?: boolean;
  preview?: 'edit' | 'live' | 'preview';
  hideToolbar?: boolean;
  toolbarHeight?: number;
  // 新增：自定义工具栏配置
  toolbarButtons?: ToolbarButton[];
  // 新增：是否显示默认的图片按钮
  showDefaultImage?: boolean;
  // 新增：预览模式控制
  previewMode?: boolean;
  // 新增：最大长度限制
  maxLength?: number;
  // 新增：是否排除 HTML 标签和 Markdown 语法的字符数
  excludeHtmlTags?: boolean;
}

// 常量配置
const MAX_SIZE = 20 * 1024 * 1024; // 20MB (图片)
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB (视频)
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov'];

// 计算有效内容长度：排除HTML标签和MD语法，但保留换行、图片、视频
// 返回一个对象，plainLength 为有效字数，formatLength 为被排除/不计入显示的特殊字符数量（即：原始总长度 - 有效字数）
const getPlainTextLength = (text: string): { plainLength: number; formatLength: number } => {
  let plainText = text;
  let length = 0;

  // 先处理图片和视频，给它们分配固定长度
  const imageMatches = plainText.match(/!\[([^\]]*)\]\([^)]+\)/g) || [];
  const videoMatches = plainText.match(/<video[^>]*>[\s\S]*?<\/video>/g) || [];

  // 图片和视频各算3个字符
  length += imageMatches.length * 3;
  length += videoMatches.length * 3;

  // 移除图片标记
  plainText = plainText.replace(/!\[([^\]]*)\]\([^)]+\)/g, '');

  // 移除视频标签
  plainText = plainText.replace(/<video[^>]*>[\s\S]*?<\/video>/g, '');

  // 移除其他 HTML 标签
  plainText = plainText.replace(/<[^>]*>/g, '');

  // 移除 Markdown 语法
  // 移除标题标记 (# ## ### 等)
  plainText = plainText.replace(/^#{1,6}\s+/gm, '');

  // 移除粗体和斜体标记 (**text** __text__ *text* _text_)
  plainText = plainText.replace(/\*\*([^*]+)\*\*/g, '$1');
  plainText = plainText.replace(/__([^_]+)__/g, '$1');
  plainText = plainText.replace(/\*([^*]+)\*/g, '$1');
  plainText = plainText.replace(/_([^_]+)_/g, '$1');

  // 移除删除线标记 (~~text~~)
  plainText = plainText.replace(/~~([^~]+)~~/g, '$1');

  // 移除代码块标记 (```code``` 和 `code`)
  plainText = plainText.replace(/```[\s\S]*?```/g, '');
  plainText = plainText.replace(/`([^`]+)`/g, '$1');

  // 移除链接标记 ([text](url))
  plainText = plainText.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // 移除引用标记 (> text)
  plainText = plainText.replace(/^>\s*/gm, '');

  // 移除列表标记 (- * + 1. 等)
  plainText = plainText.replace(/^[\s]*[-*+]\s+/gm, '');
  plainText = plainText.replace(/^[\s]*\d+\.\s+/gm, '');

  // 移除水平线标记 (--- *** ___)
  plainText = plainText.replace(/^[\s]*[-*_]{3,}[\s]*$/gm, '');

  // 移除表格标记 (| 分隔符)
  plainText = plainText.replace(/\|/g, '');

  // 计算剩余文本长度，换行算1个字符
  const lines = plainText.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    length += line.length;
    // 除了最后一行，每行后面都有一个换行符
    if (i < lines.length - 1) {
      length += 1; // 换行算1个字符
    }
  }
  // 如果原始文本以换行符结尾，也要计算
  if (text.endsWith('\n')) {
    length += 1;
  }

  // formatLength (标签等不计入字符的长度) = 原总长度 - 有效字符长度
  // Math.max 避免正则清除过程中偶尔因替换带来比之前字符数多的极少数异常情况
  const formatLength = Math.max(0, text.length - length);

  return { plainLength: length, formatLength };
};

// 默认工具栏配置
const DEFAULT_TOOLBAR: ToolbarButton[] = [
  'bold',
  'italic',
  'strikethrough',
  'title',
  'divider',
  'link',
  'quote',
  'code',
  'divider',
  'divider',
  'table',
  'divider',
  'imageUpload',
  'videoUpload',
];

const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value = '',
  onChange,
  onUploadStart,
  className = '',
  height = 300,
  theme = 'dark',
  preview = 'edit',
  hideToolbar = false,
  toolbarButtons = DEFAULT_TOOLBAR,
  maxLength = 5000,
  previewMode = false,
  excludeHtmlTags = true,
}) => {
  const [text, setText] = useState(value);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // 同步外部 value 变化
  useEffect(() => {
    setText(value);
  }, [value]);

  // 禁用自动数字列表补全
  useEffect(() => {
    const handleInput = (e: Event) => {
      const target = e.target as HTMLTextAreaElement;
      if (!target || target.tagName !== 'TEXTAREA') return;

      const { value, selectionStart } = target;

      // 检测是否发生了自动补全
      const lines = value.split('\n');
      const cursorLine = value.substring(0, selectionStart).split('\n').length - 1;
      const currentLine = lines[cursorLine] || '';

      const autoListPattern = /^\s*\d+\.\s*$/;

      if (autoListPattern.test(currentLine)) {
        // 检查上一行是否以数字开头但不是标准列表
        if (cursorLine > 0) {
          const prevLine = lines[cursorLine - 1] || '';
          const nonStandardNumber = /^\s*\d+[^\s.]/.test(prevLine);

          if (nonStandardNumber) {
            // 这是一个不需要的自动补全，删除它
            const linesBeforeCurrent = lines.slice(0, cursorLine);
            const linesAfterCurrent = lines.slice(cursorLine + 1);
            const newValue = [...linesBeforeCurrent, '', ...linesAfterCurrent].join('\n');
            const newCursor = linesBeforeCurrent.join('\n').length + 1;

            target.value = newValue;
            target.selectionStart = target.selectionEnd = newCursor;
            // 更新状态，避免循环依赖
            setText(newValue);
            onChange?.(newValue);
            return;
          }
        }
      }
    };
    // 使用捕获阶段，优先级更高
    document.addEventListener('input', handleInput, true);

    return () => {
      document.removeEventListener('input', handleInput, true);
    };
  }, [onChange]);

  // 粘贴时拦截并判断，如果超长直接拒绝，避免全量合并去进行几十万字的正则截断导致卡死
  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      if (!maxLength) return;

      const pastedText = e.clipboardData?.getData('text/plain') ?? '';
      if (!pastedText) return;

      const target = e.target as HTMLTextAreaElement;
      const { value, selectionStart, selectionEnd } = target;

      // 1. 获取当前编辑器的有效长度和格式标签长度
      const currentLengthObj = excludeHtmlTags
        ? getPlainTextLength(value)
        : { plainLength: value.length, formatLength: 0 };
      const currentLength = currentLengthObj.plainLength;
      const currentFormatLength = currentLengthObj.formatLength;

      // 2. 获取被用户光标选中即将被替换/覆盖的文字长度
      const selectedText = value.slice(selectionStart, selectionEnd);
      const selectedLengthObj = excludeHtmlTags
        ? getPlainTextLength(selectedText)
        : { plainLength: selectedText.length, formatLength: 0 };
      const selectedLength = selectedLengthObj.plainLength;
      const selectedFormatLength = selectedLengthObj.formatLength;

      // 3. 获取来自剪贴板的即将粘贴进来的文本有效长度和标签长度
      const pastedLengthObj = excludeHtmlTags
        ? getPlainTextLength(pastedText)
        : { plainLength: pastedText.length, formatLength: 0 };
      const pastedLength = pastedLengthObj.plainLength;
      const pastedFormatLength = pastedLengthObj.formatLength;

      // 4. 预测合并后的总有效长度
      const expectedTotalLength = currentLength - selectedLength + pastedLength;

      // 5. 预测合并后的不可见格式字符长度
      const expectedFormatLength = currentFormatLength - selectedFormatLength + pastedFormatLength;
      // 特殊标签限制
      const maxFormatLength = Math.max(maxLength * 20, 100000);

      if (expectedTotalLength > maxLength) {
        e.preventDefault(); // 阻止原生粘贴行为
        toast({
          title: '内容过长',
          description: `粘贴的内容将超出最大长度限制 (最多 ${maxLength} 字符)，请分段粘贴或删减内容。`,
          variant: 'destructive',
        });
        return;
      }

      if (excludeHtmlTags && expectedFormatLength > maxFormatLength) {
        e.preventDefault();
        toast({
          title: '含过多复杂格式',
          description: `粘贴的内容包含过多不可见的格式或标签，请清除格式（纯文本粘贴）或分段重试。`,
          variant: 'destructive',
        });
        return;
      }

      // 如果没有超长，则什么都不干，允许原生粘贴行为发生！
      // 浏览器会将剪贴板的内容原生且瞬间地填入输入框，并自动触发 onChange，完全跳过你之前写的截断重新设值流程。
    },
    [maxLength, excludeHtmlTags, toast]
  );

  // 处理输入变化
  const handleChange = useCallback(
    (val?: string) => {
      const newValue = val || '';

      // 没有长度限制，直接通过
      if (!maxLength) {
        setText(newValue);
        onChange?.(newValue);
        return;
      }

      // 验证长度逻辑
      const lengthObj = excludeHtmlTags
        ? getPlainTextLength(newValue)
        : { plainLength: newValue.length, formatLength: 0 };
      const currentPlainLength = lengthObj.plainLength;
      const currentFormatLength = lengthObj.formatLength;

      const maxFormatLength = Math.max(maxLength * 20, 100000);

      // 如果超出字数限制，直接丢弃这次输入，不截断！
      if (currentPlainLength > maxLength) {
        toast({
          title: '内容过长',
          description: `已达到最大长度限制 (最多 ${maxLength} 字符)，无法继续输入。`,
          variant: 'destructive',
        });
        return;
      }

      // 如果标签/格式超出上限，也拦截
      if (excludeHtmlTags && currentFormatLength > maxFormatLength) {
        toast({
          title: '含过多复杂格式',
          description: `内容包含过多不可见格式或标签，无法继续输入。请精简内容。`,
          variant: 'destructive',
        });
        return;
      }

      // 通过验证，更新值
      setText(newValue);
      onChange?.(newValue);
    },
    [onChange, maxLength, excludeHtmlTags, toast]
  );

  // 图片上传重试机制
  const uploadWithRetry = async (fileBlob: File, retryCount = 0): Promise<string> => {
    try {
      const { file } = await formatToWebp(fileBlob);
      const { url } = await imageToOss(file, 'img');
      return url;
    } catch (error) {
      if (retryCount < 3) {
        return uploadWithRetry(fileBlob, retryCount + 1);
      }
      throw error;
    }
  };

  // 处理图片上传
  const handleUploadImg = async (files: File[]): Promise<string[]> => {
    // 验证文件类型
    const invalidFiles = files.filter(file => !ALLOWED_TYPES.includes(file.type));
    if (invalidFiles.length > 0) {
      toast({
        title: '文件类型错误',
        description: '只支持图片文件 (jpg, png, gif, webp)',
        variant: 'destructive',
      });
      return [];
    }

    // 验证文件大小
    const oversizedFiles = files.filter(file => file.size > MAX_SIZE);
    if (oversizedFiles.length > 0) {
      toast({
        title: '文件过大',
        description: '图片大小不能超过 20MB',
        variant: 'destructive',
      });
      return [];
    }

    try {
      setIsUploading(true);
      onUploadStart?.(true);

      const urls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadWithRetry(files[i]);
        urls.push(url);
      }

      if (urls.length === files.length) {
        toast({
          title: '上传成功',
          description: `成功上传 ${urls.length} 张图片`,
        });
        return urls;
      } else {
        toast({
          title: '部分上传失败',
          description: '部分文件上传失败',
          variant: 'destructive',
        });
        return urls;
      }
    } catch {
      toast({
        title: '上传失败',
        description: '上传失败，请重试',
        variant: 'destructive',
      });
      return [];
    } finally {
      setIsUploading(false);
      onUploadStart?.(false);
    }
  };

  // 处理文件选择
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // 先检查添加图片后是否会超出长度限制
    if (maxLength && excludeHtmlTags) {
      const currentLength = getPlainTextLength(text).plainLength;
      const additionalLength = files.length * 3; // 每个图片算3个字符
      const newlineLength = text.length > 0 ? 1 : 0; // 如果原文本不为空，会添加一个换行

      if (currentLength + additionalLength + newlineLength > maxLength) {
        toast({
          title: '无法添加图片',
          description: `添加 ${files.length} 张图片会超出长度限制（需要 ${additionalLength + newlineLength} 个字符）`,
          variant: 'destructive',
        });
        e.target.value = '';
        return;
      }
    }

    const urls = await handleUploadImg(files);
    if (urls.length > 0) {
      const imageMarkdown = urls.map(url => `![image](${url})`).join('\n');
      const newText = text + '\n' + imageMarkdown;
      handleChange(newText);
    }

    // 清空文件输入
    e.target.value = '';
  };

  // 处理视频上传
  const handleUploadVideo = async (files: File[]): Promise<string[]> => {
    // 验证文件类型
    const invalidFiles = files.filter(file => !ALLOWED_VIDEO_TYPES.includes(file.type));
    if (invalidFiles.length > 0) {
      toast({
        title: '文件类型错误',
        description: '只支持视频文件 (mp4, webm, ogg, avi, mov)',
        variant: 'destructive',
      });
      return [];
    }

    // 验证文件大小
    const oversizedFiles = files.filter(file => file.size > MAX_VIDEO_SIZE);
    if (oversizedFiles.length > 0) {
      toast({
        title: '文件过大',
        description: '视频大小不能超过 100MB',
        variant: 'destructive',
      });
      return [];
    }

    try {
      setIsUploading(true);
      onUploadStart?.(true);

      const urls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        // 直接上传视频文件，不需要转换格式
        const { url } = await imageToOss(files[i], 'img');
        urls.push(url);
      }

      if (urls.length === files.length) {
        toast({
          title: '上传成功',
          description: `成功上传 ${urls.length} 个视频`,
        });
        return urls;
      } else {
        return urls;
      }
    } catch {
      return [];
    } finally {
      setIsUploading(false);
      onUploadStart?.(false);
    }
  };

  // 处理视频文件选择
  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // 先检查添加视频后是否会超出长度限制
    if (maxLength && excludeHtmlTags) {
      const currentLength = getPlainTextLength(text).plainLength;
      const additionalLength = files.length * 3; // 每个视频算3个字符
      const newlineLength = text.length > 0 ? 2 : 0; // 如果原文本不为空，会添加两个换行

      if (currentLength + additionalLength + newlineLength > maxLength) {
        toast({
          title: '无法添加视频',
          description: `添加 ${files.length} 个视频会超出长度限制（需要 ${additionalLength + newlineLength} 个字符）`,
          variant: 'destructive',
        });
        e.target.value = '';
        return;
      }
    }

    const urls = await handleUploadVideo(files);
    if (urls.length > 0) {
      const videoMarkdown = urls
        .map(
          url =>
            `<video controls width="100%" style="max-width: 600px;">\n  <source src="${url}" type="video/mp4">\n  您的浏览器不支持视频播放。\n</video>`
        )
        .join('\n\n');
      const newText = text + '\n\n' + videoMarkdown;
      handleChange(newText);
    }

    // 清空文件输入
    e.target.value = '';
  };

  // 自定义图片上传按钮
  const imageUploadCommand: ICommand = {
    name: 'imageUpload',
    keyCommand: 'imageUpload',
    buttonProps: { 'aria-label': '上传图片', title: '上传图片' },
    icon: (
      <div className="relative w-4 h-4 cursor-pointer">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image className="w-3.5 h-3.5" />
      </div>
    ),
  };

  // 自定义视频上传按钮
  const videoUploadCommand: ICommand = {
    name: 'videoUpload',
    keyCommand: 'videoUpload',
    buttonProps: { 'aria-label': '上传视频', title: '上传视频' },
    icon: (
      <div className="relative w-4 h-4 cursor-pointer">
        <input
          ref={videoInputRef}
          type="file"
          multiple
          accept="video/*"
          onChange={handleVideoFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <Video className="w-3.5 h-3.5" />
      </div>
    ),
  };

  // 构建工具栏命令
  const buildCommands = (): ICommand[] => {
    const commandMap: Record<ToolbarButton, ICommand | 'divider'> = {
      bold: commands.bold,
      italic: commands.italic,
      strikethrough: commands.strikethrough,
      title: commands.title,
      link: commands.link,
      quote: commands.quote,
      code: commands.code,
      comment: commands.comment,
      image: commands.image,
      table: commands.table,
      divider: commands.divider,
      imageUpload: imageUploadCommand,
      videoUpload: videoUploadCommand,
    };

    const result: ICommand[] = [];

    toolbarButtons.forEach(buttonName => {
      const command = commandMap[buttonName];
      if (command === 'divider') {
        result.push(commands.divider);
      } else if (command) {
        result.push(command);
      }
    });

    return result;
  };

  // 编辑器样式
  const editorStyle = {
    backgroundColor: previewMode ? 'transparent' : theme === 'dark' ? '#1f2937' : '#ffffff',
  };

  // 全屏编辑器
  const renderFullscreenEditor = () => (
    <div
      className="fixed top-0 left-0 w-screen h-screen z-[12000] bg-white dark:bg-gray-900"
      style={{
        backgroundColor: previewMode ? 'transparent' : theme === 'dark' ? '#1f2937' : '#ffffff',
      }}
    >
      <div className="flex justify-between items-center p-4 border-b border-gray-300 dark:border-gray-600">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">
          Markdown 编辑器 - 全屏模式
        </h3>
        <div className="flex items-center gap-4">
          {maxLength && !previewMode && (
            <div className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-3 py-1 rounded text-sm">
              {(() => {
                const currentLength = excludeHtmlTags
                  ? getPlainTextLength(text).plainLength
                  : text.length;
                const remaining = maxLength - currentLength;
                const percentage = Math.round((remaining / maxLength) * 100);

                return (
                  <>
                    {currentLength}/{maxLength}
                    {excludeHtmlTags && <span className="text-blue-500 ml-1">(有效内容)</span>}
                    {currentLength > maxLength * 0.9 && (
                      <span className="text-orange-500 ml-1">({percentage}% 剩余)</span>
                    )}
                  </>
                );
              })()}
            </div>
          )}
          <button
            onClick={() => setIsFullscreen(false)}
            className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="h-[calc(100vh-80px)]">
        <MDEditor
          value={text}
          onChange={handleChange}
          height={previewMode ? 'auto' : window.innerHeight - 80}
          data-color-mode={theme}
          data-preview-mode={previewMode}
          preview={previewMode ? 'preview' : preview}
          hideToolbar={previewMode ? true : hideToolbar}
          commands={previewMode ? [] : buildCommands()}
          style={editorStyle}
          textareaProps={{
            onPaste: maxLength && !previewMode ? handlePaste : undefined,
          }}
        />
      </div>
    </div>
  );

  return (
    <>
      <div
        className={`relative ${className} markdown-line-breaks`}
        data-color-mode={theme}
        data-preview-mode={previewMode}
      >
        {isUploading && (
          <div className="absolute top-2 right-2 z-10 bg-blue-500 text-white px-3 py-1 rounded-md text-sm">
            正在上传...
          </div>
        )}
        {maxLength && !previewMode && (
          <div className="absolute bottom-2 right-2 z-10 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded text-xs">
            {(() => {
              const currentLength = excludeHtmlTags
                ? getPlainTextLength(text).plainLength
                : text.length;
              const remaining = maxLength - currentLength;
              const percentage = Math.round((remaining / maxLength) * 100);

              return (
                <>
                  {currentLength}/{maxLength}
                  {currentLength > maxLength * 0.9 && (
                    <span className="text-orange-500 ml-1">({percentage}% 剩余)</span>
                  )}
                </>
              );
            })()}
          </div>
        )}
        <MDEditor
          value={text}
          onChange={handleChange}
          height={previewMode ? 'auto' : height}
          data-color-mode={theme}
          data-preview-mode={previewMode}
          preview={previewMode ? 'preview' : preview}
          hideToolbar={previewMode ? true : hideToolbar}
          commands={previewMode ? [] : buildCommands()}
          style={editorStyle}
          textareaProps={{
            placeholder: '请输入 Markdown 内容...',
            onPaste: maxLength && !previewMode ? handlePaste : undefined,
            style: {
              fontSize: 14,
              fontFamily:
                'ui-monospace, SFMono-Regular, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
            },
          }}
        />
      </div>
      {isFullscreen && renderFullscreenEditor()}
      <style jsx global>{`
        /* 预览模式样式 */
        .markdown-line-breaks[data-preview-mode='true'] {
          background: transparent !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        .markdown-line-breaks .w-md-editor[data-preview-mode='true'] {
          height: auto !important;
          overflow: visible !important;
          background: transparent !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          box-shadow: none !important;
        }
        .markdown-line-breaks .w-md-editor[data-preview-mode='true'] .w-md-editor-content {
          height: auto !important;
          overflow: visible !important;
          background: transparent !important;
          margin: 0 !important;
          padding: 0 !important;
          border-top: none !important;
        }
        .markdown-line-breaks .w-md-editor[data-preview-mode='true'] .w-md-editor-preview {
          position: static !important;
          top: auto !important;
          right: auto !important;
          bottom: auto !important;
          width: 100% !important;
          height: auto !important;
          overflow: visible !important;
          padding: 0 !important;
          margin: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        .markdown-line-breaks
          .w-md-editor[data-preview-mode='true']
          .w-md-editor-preview
          .wmde-markdown {
          padding: 0 0 50px 0 !important;
          margin: 0 !important;
          background: transparent !important;
        }
        .markdown-line-breaks .w-md-editor[data-preview-mode='true'] .w-md-editor-bar {
          display: none !important;
        }

        /* 基础换行样式 */
        .markdown-line-breaks .w-md-editor-preview p {
          white-space: pre-wrap !important;
          word-wrap: break-word !important;
          line-height: 1.6 !important;
        }
        .wmde-markdown.wmde-markdown-color {
          padding: 10px 20px;
        }
        /* 表格样式修复 */
        .markdown-line-breaks .w-md-editor-preview table {
          white-space: normal !important;
          border-collapse: collapse !important;
          width: 100% !important;
          margin: 8px 0 16px 0 !important;
          display: table !important;
        }
        .markdown-line-breaks .w-md-editor-preview table th,
        .markdown-line-breaks .w-md-editor-preview table td {
          white-space: normal !important;
          border: 1px solid #d1d5db !important;
          padding: 8px 12px !important;
          text-align: left !important;
          vertical-align: top !important;
        }
        .markdown-line-breaks .w-md-editor-preview table th {
          background-color: #f9fafb !important;
          font-weight: 600 !important;
        }
        .markdown-line-breaks .w-md-editor-preview table tbody tr:nth-child(even) {
          background-color: #f8f9fa !important;
        }

        /* 暗色模式下的表格样式 */
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview table th,
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview table td {
          border-color: #374151 !important;
        }
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview table th {
          background-color: #374151 !important;
          color: #f9fafb !important;
        }
        .markdown-line-breaks[data-color-mode='dark']
          .w-md-editor-preview
          table
          tbody
          tr:nth-child(even) {
          background-color: #1f2937 !important;
        }

        /* 代码块样式修复 */
        .markdown-line-breaks .w-md-editor-preview pre {
          white-space: pre !important;
          overflow-x: auto !important;
        }
        .markdown-line-breaks .w-md-editor-preview pre code {
          white-space: pre !important;
        }

        /* 行内代码样式修复 */
        .markdown-line-breaks .w-md-editor-preview p code,
        .markdown-line-breaks .w-md-editor-preview li code,
        .markdown-line-breaks .w-md-editor-preview td code,
        .markdown-line-breaks .w-md-editor-preview th code {
          white-space: pre-wrap !important;
          word-break: break-all !important;
          background-color: #f1f5f9 !important;
          padding: 2px 4px !important;
          border-radius: 3px !important;
          font-size: 0.875em !important;
        }

        /* 暗色模式下的行内代码 */
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview p code,
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview li code,
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview td code,
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview th code {
          white-space: pre-wrap !important;
          word-break: break-all !important;
          background-color: #374151 !important;
          color: #f9fafb !important;
        }

        /* 列表样式修复 */
        .markdown-line-breaks .w-md-editor-preview ul,
        .markdown-line-breaks .w-md-editor-preview ol {
          white-space: normal !important;
          padding-left: 2rem !important;
          margin: 0.5rem 0 !important;
        }
        .markdown-line-breaks .w-md-editor-preview ul {
          list-style-type: disc !important;
        }
        .markdown-line-breaks .w-md-editor-preview ol {
          list-style-type: decimal !important;
        }
        .markdown-line-breaks .w-md-editor-preview li {
          white-space: pre-wrap !important;
          margin-bottom: 0.25rem !important;
          display: list-item !important;
        }

        /* 引用样式修复 */
        .markdown-line-breaks .w-md-editor-preview blockquote {
          white-space: pre-wrap !important;
          border-left: 4px solid #e5e7eb !important;
          padding-left: 1rem !important;
          margin: 1rem 0 !important;
          font-style: italic !important;
          line-height: 0.6 !important;
        }
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview blockquote {
          border-left-color: #4b5563 !important;
        }

        /* 视频样式 */
        .markdown-line-breaks .w-md-editor-preview video {
          max-width: 100% !important;
          height: auto !important;
          margin: 16px 0 !important;
          border-radius: 8px !important;
          box-shadow:
            0 4px 6px -1px rgba(0, 0, 0, 0.1),
            0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
        }

        /* 暗色模式下的视频样式 */
        .markdown-line-breaks[data-color-mode='dark'] .w-md-editor-preview video {
          box-shadow:
            0 4px 6px -1px rgba(0, 0, 0, 0.3),
            0 2px 4px -1px rgba(0, 0, 0, 0.2) !important;
        }
      `}</style>
    </>
  );
};

export default MarkdownEditor;
