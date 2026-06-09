import { useRef, useState, useEffect } from 'react';
import { Trash2, Edit3 } from 'lucide-react';
import { imageToOss } from '@/components/common/upload/imageToOss';
import { cn } from '@/lib/utils';
import { showErrorToast } from '@/utils/toast';
import MaskEditor from '../MaskEditor/MaskEditor';
import QuickImageEditor from '../MaskEditor/QuickImageEditor';
import type { EditorState } from '../MaskEditor/types';
import VTooltip from '@/components/pc/models/vTooltip';
import SmartImage from '../SmartImage';
import { commitInputResourceWebapp } from '@/utils/commitInputResource';
import Cookies from 'js-cookie';
import { isLoginPermit } from '@/utils/utils';

type UploadType = 'image' | 'video' | 'both';

interface VUploadImageProps {
  previewPrc?: string;
  className?: string;
  modelValue?: string;
  uploadType?: UploadType;
  onChange?: (value: string) => void;
  onDone?: () => void;
  onChangeFiles?: (files: FileList | null) => void;
  fileTypeSite?: string;
  disabled?: boolean;
  showEditButton?: boolean;
}

const VUploadImageNoWebp = ({
  previewPrc,
  className,
  modelValue,
  uploadType = 'image',
  onChange,
  onDone,
  onChangeFiles,
  fileTypeSite,
  disabled,
  showEditButton = false,
}: VUploadImageProps) => {
  const [fileSrc, setFileSrc] = useState('');
  const [fileType, setFileType] = useState<'image' | 'video'>('image');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showLoading, setShowLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [openQuickEditor, setOpenQuickEditor] = useState(false);
  const [openFullEditor, setOpenFullEditor] = useState(false);
  const [editorState, setEditorState] = useState<EditorState | undefined>(undefined);

  const getAcceptType = () => {
    switch (uploadType) {
      case 'image':
        return 'image/*';
      case 'video':
        // 显式列出常见视频类型，排除 webm
        return [
          'video/mp4',
          'video/quicktime', // .mov
          'video/x-msvideo', // .avi
          'video/x-flv', // .flv
          'video/mpeg',
          'video/3gpp',
          'video/3gpp2',
          'video/x-matroska', // .mkv
        ].join(',');
      case 'both':
        return [
          'image/*',
          'video/mp4',
          'video/quicktime',
          'video/x-msvideo',
          'video/x-flv',
          'video/mpeg',
          'video/3gpp',
          'video/3gpp2',
          'video/x-matroska',
        ].join(',');
      default:
        return 'image/*';
    }
  };

  const getFileType = (file: File): 'image' | 'video' => {
    return file.type.startsWith('image/') ? 'image' : 'video';
  };

  // 验证文件大小
  const validateFileSize = (file: File): boolean => {
    const currentFileType = getFileType(file);
    const maxSize =
      currentFileType === 'video'
        ? 50 * 1024 * 1024 // 视频50MB
        : 20 * 1024 * 1024; // 图片20MB
    return file.size <= maxSize;
  };

  // 验证图片尺寸
  const validateImageDimensions = (file: File): Promise<boolean> => {
    return new Promise(resolve => {
      if (!file.type.startsWith('image/')) {
        resolve(true);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDimension = 8192;
        const isValid = img.width <= maxDimension && img.height <= maxDimension;
        resolve(isValid);
      };
      img.onerror = () => resolve(false);
      img.src = URL.createObjectURL(file);
    });
  };

  // 获取图片尺寸
  const getImageDimensions = (file: File): Promise<{ width: number; height: number } | null> => {
    return new Promise(resolve => {
      if (!file.type.startsWith('image/')) {
        resolve(null);
        return;
      }

      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.onerror = () => resolve(null);
      img.src = URL.createObjectURL(file);
    });
  };

  // 验证视频是否可播放（基本编解码支持/文件未损坏）
  const validateVideoPlayable = (file: File): Promise<boolean> => {
    return new Promise(resolve => {
      if (!file.type.startsWith('video/')) {
        resolve(true);
        return;
      }

      const url = URL.createObjectURL(file);
      const video = document.createElement('video');
      let settled = false;

      const cleanup = () => {
        if (!settled) {
          settled = true;
          try {
            URL.revokeObjectURL(url);
          } catch {}
          video.src = '';
        }
      };

      const handleSuccess = () => {
        cleanup();
        resolve(true);
      };

      const handleError = () => {
        cleanup();
        resolve(false);
      };

      // 一些环境下需要静音以便尝试解码
      video.muted = true;
      video.preload = 'metadata';
      video.onloadedmetadata = handleSuccess;
      video.oncanplay = handleSuccess;
      video.onerror = handleError;
      video.src = url;

      // 超时兜底（例如异常文件/不触发事件）
      setTimeout(() => {
        if (!settled) handleError();
      }, 8000);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = e.target;
    const files = target.files;

    if (
      files &&
      files[0] &&
      !files[0].type.includes('image/') &&
      !files[0].type.includes('video/')
    ) {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setFileSrc('');
      showErrorToast('文件格式不对，只支持图片或者视频。');
      return;
    }

    if (files && files[0]) {
      const file = files[0];
      const currentFileType = getFileType(file);

      // 运行时过滤：禁止 webm 视频
      if (
        currentFileType === 'video' &&
        (file.type === 'video/webm' || /\.webm$/i.test(file.name))
      ) {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setFileSrc('');
        showErrorToast('暂不支持 WebM 视频，请选择 mp4、mov 等格式。');
        return;
      }

      // 验证文件大小
      if (!validateFileSize(file)) {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setFileSrc('');
        const maxSizeText = currentFileType === 'video' ? '50MB' : '20MB';
        showErrorToast(`文件大小不能超过${maxSizeText}，请选择较小的文件。`);
        return;
      }

      // 验证视频可播放
      if (currentFileType === 'video') {
        const canPlay = await validateVideoPlayable(file);
        if (!canPlay) {
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setFileSrc('');
          showErrorToast('该视频无法播放，请选择其他视频文件。');
          return;
        }
      }

      // 验证图片尺寸
      if (currentFileType === 'image') {
        const isValidDimensions = await validateImageDimensions(file);
        if (!isValidDimensions) {
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setFileSrc('');
          showErrorToast('图片尺寸不能超过8192x8192像素，请选择较小的图片。');
          return;
        }
      }

      setShowLoading(true);
      setIsUploading(true);
      setUploadProgress(0);
      onChangeFiles?.(files);
      setFileType(currentFileType);

      const objectUrl = URL.createObjectURL(file);
      setFileSrc(objectUrl);
      onChange?.(objectUrl);

      try {
        let finalUrl: string = '';
        let finalObjectKey: string = '';
        if (currentFileType === 'image') {
          // 获取图片尺寸
          const dimensions = await getImageDimensions(file);

          if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
            // GIF 和 SVG 直接上传，不转 WebP
            const { url, ossTokenFile } = await imageToOss(
              file,
              fileTypeSite || 'img',
              progress => {
                console.log('直接上传进度:', progress);
                setUploadProgress(progress * 100);
              }
            );
            finalObjectKey = ossTokenFile.object_key;
            // 添加尺寸参数到 URL
            finalUrl = dimensions
              ? `${url}${url.includes('?') ? '&' : '?'}image_size=${dimensions.width}*${dimensions.height}`
              : url;
          } else {
            const { url, ossTokenFile } = await imageToOss(
              file,
              fileTypeSite || 'img',
              progress => {
                console.log('WebP上传进度:', progress);
                setUploadProgress(progress * 100);
              }
            );
            finalObjectKey = ossTokenFile.object_key;
            // 添加尺寸参数到 URL（使用原始文件的尺寸）
            finalUrl = dimensions
              ? `${url}${url.includes('?') ? '&' : '?'}image_size=${dimensions.width}*${dimensions.height}`
              : url;
          }
        } else if (currentFileType === 'video') {
          const { url, ossTokenFile } = await imageToOss(file, fileTypeSite || 'img', progress => {
            console.log('视频上传进度:', progress);
            setUploadProgress(progress * 100);
          });
          finalObjectKey = ossTokenFile.object_key;
          finalUrl = url;
        }
        if (finalUrl) {
          setFileSrc(finalUrl);
          onChange?.(finalUrl);
          if (fileTypeSite === 'inputs') {
            commitInputResourceWebapp(finalObjectKey, 'webapp', file.name);
          }
        }
      } catch (error) {
        console.error('上传失败:', error);
        showErrorToast('上传失败，请重试');
      }

      setIsUploading(false);
      setUploadProgress(0);
      setShowLoading(false);
      onDone?.();
    } else {
      setShowLoading(false);
    }
  };

  const clearVal = () => {
    setFileSrc('');
    setFileType('image');
    setUploadProgress(0);
    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChange?.('');
  };

  const handleOpenEditor = () => {
    if (!disabled && fileSrc && fileType === 'image') {
      setEditorState(undefined); // 重置状态
      setOpenQuickEditor(true);
    }
  };

  const handleSaveEdited = async (imageUrl: string) => {
    setShowLoading(true);

    try {
      // 后端已经返回了完整的 URL，直接使用
      setFileSrc(imageUrl);
      onChange?.(imageUrl);

      setOpenQuickEditor(false);
      setOpenFullEditor(false);
      setEditorState(undefined); // 清除状态
      setShowLoading(false);
      onDone?.();
    } catch (error) {
      console.error('保存编辑后的图片失败:', error);
      showErrorToast('保存失败，请重试');
      setShowLoading(false);
    }
  };

  const handleSwitchToFullscreen = (state: EditorState) => {
    setEditorState(state);
    setOpenQuickEditor(false);
    setOpenFullEditor(true);
  };

  useEffect(() => {
    const src = previewPrc || modelValue;
    if (src) {
      // 验证 URL 是否合法：必须是 http/https、blob 或 base64 格式
      const isValidUrl =
        src.startsWith('http://') ||
        src.startsWith('https://') ||
        src.startsWith('blob:') ||
        src.startsWith('data:');

      // 只有合法的 URL 才设置预览图
      if (isValidUrl) {
        setFileSrc(src);
        // 只有在不是 blob URL 时才根据文件扩展名判断类型
        if (!src.startsWith('blob:')) {
          // 检查是否是 OSS 视频截图（包含 x-oss-process=video/snapshot 参数）
          const isVideoSnapshot = src.includes('x-oss-process=video/snapshot');
          // 如果是视频截图，作为图片处理
          if (isVideoSnapshot) {
            setFileType('image');
          } else {
            // 否则按扩展名判断
            const isVideo =
              src.includes('.mp4') ||
              src.includes('.mov') ||
              src.includes('.avi') ||
              src.includes('.webm') ||
              src.includes('.mkv') ||
              src.includes('.flv');
            setFileType(isVideo ? 'video' : 'image');
          }
        }
      } else {
        // 如果 URL 不合法，清空预览
        setFileSrc('');
      }
    }
  }, [previewPrc, modelValue]);

  const getTitle = () => {
    switch (uploadType) {
      case 'image':
        return '上传图片';
      case 'video':
        return '上传视频';
      case 'both':
        return '上传图片或视频';
      default:
        return '上传文件';
    }
  };

  return (
    <div className="relative">
      <div
        className={cn(
          'w-32 h-32 border border-dashed border-slate-300 rounded-lg relative overflow-hidden',
          className
        )}
        title={getTitle()}
        onClickCapture={e => {
          if (disabled) return;
          if (!Cookies.get('auth_token')) {
            e.preventDefault();
            e.stopPropagation();
            isLoginPermit(() => {});
          }
        }}
        onDropCapture={e => {
          if (disabled) return;
          if (!Cookies.get('auth_token')) {
            e.preventDefault();
            e.stopPropagation();
            isLoginPermit(() => {});
          }
        }}
        onDragOver={e => {
          if (disabled) return;
          if (!Cookies.get('auth_token')) {
            e.preventDefault();
          }
        }}
      >
        {showLoading && (
          <div className="absolute left-0 top-0 w-full h-full bg-black/40 z-20 flex flex-col items-center justify-center">
            {isUploading ? (
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 relative">
                  {/* 简化的圆形进度条 */}
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    {/* 背景圆 */}
                    <circle cx="50" cy="50" r="40" stroke="#374151" strokeWidth="8" fill="none" />
                    {/* 进度圆 */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#3b82f6"
                      strokeWidth="8"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 40}`}
                      strokeDashoffset={`${2 * Math.PI * 40 * (1 - uploadProgress / 100)}`}
                    />
                    {/* 中心文字 */}
                    <text
                      x="50"
                      y="50"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#ffffff"
                      fontSize="12"
                      fontWeight="bold"
                      transform="rotate(90 50 50)"
                    >
                      {Math.round(uploadProgress)}%
                    </text>
                  </svg>
                </div>
                {/* <div className="text-white text-sm text-center">上传中...</div> */}
              </div>
            ) : null}
          </div>
        )}
        <input
          ref={fileInputRef}
          className="cursor-pointer opacity-0 w-full h-full absolute left-0 top-0 z-20"
          type="file"
          onChange={handleFileChange}
          accept={getAcceptType()}
          disabled={disabled}
        />
        {fileSrc &&
          (fileType === 'video' ? (
            <video
              src={fileSrc}
              className="block object-cover w-full h-full rounded-lg absolute left-0 top-0 z-10 bg-black"
              controls={false}
              muted
              playsInline
            />
          ) : (
            <SmartImage
              src={fileSrc}
              alt="上传预览"
              fill
              className="block object-cover w-full h-full rounded-lg absolute left-0 top-0 z-10 bg-black"
            />
          ))}
        <div className="w-[64%] h-1 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-400 rounded-md"></div>
        <div className="w-1 h-[64%] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-400 rounded-md"></div>
        {fileSrc && !disabled && !isUploading && !showLoading && (
          <Trash2
            className="absolute right-2 top-2 z-30 cursor-pointer text-white bg-black/50 rounded p-1"
            size={20}
            onClick={clearVal}
          />
        )}
      </div>
      {fileSrc && !disabled && fileType === 'image' && showEditButton && (
        <VTooltip content="编辑图片" side="top">
          <div
            className="absolute bottom-0 -right-0 w-10 h-10 bg-[#6E29F6] hover:bg-[#5a1fd9] rounded-full shadow-lg cursor-pointer transition-all z-30 flex items-center justify-center"
            onClick={() => isLoginPermit(handleOpenEditor)}
          >
            <Edit3 className="text-white" size={20} />
          </div>
        </VTooltip>
      )}
      {openQuickEditor && (
        <QuickImageEditor
          open={openQuickEditor}
          imageUrl={fileSrc}
          onClose={() => setOpenQuickEditor(false)}
          onSave={handleSaveEdited}
          onFullscreen={handleSwitchToFullscreen}
        />
      )}
      {openFullEditor && (
        <MaskEditor
          open={openFullEditor}
          imageUrl={fileSrc}
          onClose={() => {
            setOpenFullEditor(false);
            setEditorState(undefined); // 清除状态
          }}
          onSave={handleSaveEdited}
          initialState={editorState}
        />
      )}
    </div>
  );
};

export default VUploadImageNoWebp;
