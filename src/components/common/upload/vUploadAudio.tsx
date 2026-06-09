'use client';

import { useRef, useState, useEffect } from 'react';
import { Trash2, Music, Play, Pause } from 'lucide-react';
import { imageToOss } from './imageToOss';
import { cn } from '@/lib/utils';
import { showErrorToast } from '@/utils/toast';
import { commitInputResourceWebapp } from '@/utils/commitInputResource';
import Cookies from 'js-cookie';
import { isLoginPermit } from '@/utils/utils';

const formatTime = (seconds: number) => {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const CustomAudioPlayer = ({ src, className }: { src: string; className?: string }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current) return;
    const bar = e.currentTarget;
    const rect = bar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, x / rect.width));
    const newTime = percentage * audioRef.current.duration;
    audioRef.current.currentTime = newTime;
  };

  return (
    <div className={cn('flex items-center gap-2 w-full', className)}>
      <button
        type="button"
        onClick={togglePlay}
        className="text-gray-300 hover:text-white transition-colors focus:outline-none flex-shrink-0"
      >
        {isPlaying ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
      </button>

      <div
        className="flex-1 h-1 bg-gray-600 rounded cursor-pointer relative group flex items-center"
        onClick={handleSeek}
      >
        <div className="h-full bg-blue-500 rounded relative" style={{ width: `${progress}%` }}>
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm cursor-pointer" />
        </div>
      </div>

      <span className="text-xs text-gray-400 tabular-nums min-w-[65px] text-right flex-shrink-0 select-none">
        {formatTime(currentTime)} / {formatTime(duration)}
      </span>
      <audio ref={audioRef} src={src} className="hidden" preload="metadata" />
    </div>
  );
};

interface VUploadAudioProps {
  previewPrc?: string;
  className?: string;
  modelValue?: string;
  onChange?: (value: string) => void;
  onDone?: () => void;
  onChangeFiles?: (files: FileList | null) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  fileTypeSite?: string;
  disabled?: boolean;
}

const VUploadAudio = ({
  previewPrc,
  className,
  modelValue,
  onChange,
  onDone,
  onChangeFiles,
  onUploadingChange,
  fileTypeSite,
  disabled,
}: VUploadAudioProps) => {
  const [fileSrc, setFileSrc] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showLoading, setShowLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const getAcceptType = () => {
    return [
      'audio/*',
      'video/mp4',
      'video/quicktime',
      'video/x-msvideo',
      'video/x-flv',
      'video/mpeg',
      'video/3gpp',
      'video/3gpp2',
      'video/x-matroska',
    ].join(',');
  };

  const validateFileSize = (file: File): boolean => {
    // Audio 50MB limit
    const maxSize = 50 * 1024 * 1024;
    return file.size <= maxSize;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = e.target;
    const files = target.files;

    if (
      files &&
      files[0] &&
      !files[0].type.startsWith('audio/') &&
      !files[0].type.startsWith('video/')
    ) {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setFileSrc('');
      showErrorToast('文件格式不对，只支持音频或视频文件。');
      return;
    }

    if (files && files[0]) {
      const file = files[0];

      // File size validation
      if (!validateFileSize(file)) {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setFileSrc('');
        showErrorToast('文件大小不能超过50MB，请选择较小的文件。');
        return;
      }

      setShowLoading(true);
      setIsUploading(true);
      setUploadProgress(0);
      onChangeFiles?.(files);

      const objectUrl = URL.createObjectURL(file);
      setFileSrc(objectUrl);
      onChange?.(objectUrl);

      try {
        const { url, ossTokenFile } = await imageToOss(file, fileTypeSite || 'audio', progress => {
          console.log('Audio upload progress:', progress);
          setUploadProgress(progress * 100);
        });
        setFileSrc(url);
        onChange?.(url);
        if (fileTypeSite === 'inputs') {
          commitInputResourceWebapp(ossTokenFile.object_key, 'webapp', file.name);
        }
      } catch (error) {
        console.error('Upload failed:', error);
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
    setUploadProgress(0);
    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChange?.('');
  };

  useEffect(() => {
    onUploadingChange?.(isUploading);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUploading]);

  useEffect(() => {
    const src = previewPrc || modelValue;
    if (src) {
      setFileSrc(src);
    }
  }, [previewPrc, modelValue]);

  return (
    <div className="relative">
      <div
        className={cn(
          'w-full h-12 border border-dashed border-gray-700 rounded-lg relative overflow-hidden flex items-center justify-center bg-gray-850',
          className
        )}
        title="上传音频"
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
          <div className="absolute left-0 top-0 w-full h-full bg-black/40 z-20 flex items-center justify-center">
            {isUploading ? (
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 relative">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" stroke="#374151" strokeWidth="12" fill="none" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#3b82f6"
                      strokeWidth="12"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 40}`}
                      strokeDashoffset={`${2 * Math.PI * 40 * (1 - uploadProgress / 100)}`}
                    />
                  </svg>
                </div>
                <span className="text-white text-xs font-bold">{Math.round(uploadProgress)}%</span>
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

        {fileSrc ? (
          <div
            className={cn(
              'w-full pl-3 z-30 flex items-center h-full bg-transparent pointer-events-auto',
              disabled ? 'pr-3' : 'pr-10'
            )}
          >
            <CustomAudioPlayer src={fileSrc} key={fileSrc} />
          </div>
        ) : (
          <div className="flex items-center text-gray-400 z-10">
            <Music size={20} className="mr-2" />
            <span className="text-sm">点击上传音频</span>
          </div>
        )}

        {fileSrc && !disabled && !isUploading && !showLoading && (
          <Trash2
            className="absolute right-2 top-1/2 -translate-y-1/2 z-30 cursor-pointer text-gray-400 hover:text-red-500 bg-gray-800 shadow-sm rounded-full p-1.5 border border-gray-600 transition-colors"
            size={26}
            onClick={clearVal}
          />
        )}
      </div>
    </div>
  );
};

export default VUploadAudio;
