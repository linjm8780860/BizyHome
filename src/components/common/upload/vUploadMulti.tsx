import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { creatClient } from './ossClient';
import { clientFetch } from '@/utils/clientFetch';
import { isSvgFile } from './utils';

interface UploadFile extends Omit<File, 'webkitRelativePath'> {
  progress?: number;
  sha256sum?: string;
  path?: string;
  client?: any;
  webkitRelativePath?: string;
}

interface VUploadMultiProps {
  isVerify: boolean;
  onChange?: (fileList: UploadFile[]) => void;
  onIsUploading?: (isUploading: boolean) => void;
  onUploadDone?: () => void;
}

// 扩展HTMLInputElement以支持webkitdirectory属性
declare module 'react' {
  interface HTMLAttributes<T> extends AriaAttributes, DOMAttributes<T> {
    webkitdirectory?: string | boolean;
  }
}

const VUploadMulti = ({ isVerify, onChange, onIsUploading, onUploadDone }: VUploadMultiProps) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [tipsText, setTipsText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploadQueue, setUploadQueue] = useState<UploadFile[]>([]);
  const [uploadedNumber, setUploadedNumber] = useState(0);
  const [uploadingFiles, setUploadingFiles] = useState<UploadFile[]>([]);
  const uploadListRef = useRef<HTMLUListElement | null>(null);
  const { toast } = useToast();

  const uploadFile = async (file: UploadFile) => {
    const { oss, objectKey, md5Hash, sha256sum, fileId } = await creatClient(
      file as File,
      'ComfyUI'
    );
    if (fileId) {
      const index = fileList.findIndex(f => f === file);
      if (index !== -1) {
        const newFileList = [...fileList];
        file.progress = 100;
        file.sha256sum = sha256sum;
        file.path = file.name;
        newFileList[index] = file;
        setFileList(newFileList);
        onChange?.(newFileList);
      }
    } else {
      file.client = oss;
      const result = await oss?.multipartUpload(objectKey, file, {
        progress: async (p: number) => {
          const index = fileList.findIndex(f => f === file);
          if (index !== -1) {
            const newFileList = [...fileList];
            file.progress = Number((p * 100).toFixed(2));
            newFileList[index] = file;
            setFileList([...newFileList]);
          }
        },
      });
      if (result && result.res && result.res.status === 200) {
        await clientFetch('/x/v1/files', {
          method: 'POST',
          body: {
            md5Hash,
            sha256sum,
            objectKey,
            type: 'DATASET',
          },
        });
        const index = fileList.findIndex(f => f === file);
        if (index !== -1) {
          const newFileList = [...fileList];
          file.sha256sum = sha256sum;
          file.path = file.name;
          newFileList[index] = file;
          setFileList(newFileList);
          onChange?.(newFileList);
        }
      }
    }

    setUploadingFiles(prev => {
      const newFiles = [...prev];
      const index = newFiles.indexOf(file);
      if (index !== -1) {
        newFiles.splice(index, 1);
        setUploadedNumber(prev => prev + 1);
      }
      return newFiles;
    });

    startUpload();
  };

  const scrollToFile = (file: UploadFile) => {
    if (!uploadListRef.current) return;

    const index = fileList.indexOf(file);
    if (index !== -1) {
      const listItem = uploadListRef.current.children[index] as HTMLElement;
      if (listItem) {
        uploadListRef.current.scrollTo({
          top: listItem.offsetTop - 260,
        });
      }
    }
  };

  const startUpload = () => {
    const newUploadQueue = [...uploadQueue];
    while (uploadingFiles.length < 4 && newUploadQueue.length > 0) {
      const file = newUploadQueue.shift();
      if (file) {
        file.progress = 0;
        setUploadingFiles(prev => [...prev, file]);
        uploadFile(file);
        scrollToFile(file);
      }
    }
    setUploadQueue(newUploadQueue);
  };

  const toUpload = () => {
    setShowConfirm(false);
    startUpload();
  };

  const cancelUpload = () => {
    setShowConfirm(false);
    setUploadQueue([]);
    setFileList([]);
    setUploadedNumber(0);
    setUploadingFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChange?.([]);
  };

  const changeFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = e.target;
    if (target?.files) {
      const temp = Array.from(target.files);
      const newFiles = temp.filter(
        e =>
          !isSvgFile(e as File) &&
          (e.type === 'image/png' ||
            e.type === 'image/jpeg' ||
            e.type === 'image/jpg' ||
            /\.(png|jpe?g)$/i.test(e.name) ||
            e.type === 'text/plain')
      );
      const newFilesImage = temp.filter(
        e =>
          !isSvgFile(e as File) &&
          (e.type === 'image/png' ||
            e.type === 'image/jpeg' ||
            e.type === 'image/jpg' ||
            /\.(png|jpe?g)$/i.test(e.name))
      );
      const newFilesText = temp.filter(e => e.type === 'text/plain' || /\.txt$/i.test(e.name));

      let isValid = true;
      if (isVerify) {
        const text = newFilesText.map(e => (e as any).webkitRelativePath.replace(/\.txt/g, ''));
        for (let i = 0; i < newFilesImage.length; i++) {
          const image = (newFilesImage[i] as any).webkitRelativePath
            .replace(/\.png/g, '')
            .replace(/\.jpg/g, '')
            .replace(/\.JPG/g, '')
            .replace(/\.jpeg/g, '')
            .replace(/\.JPEG/g, '');
          if (!text.includes(image)) {
            toast({
              description: '缺少标题',
              variant: 'destructive',
            });
            target.value = '';
            isValid = false;
            break;
          }
        }
      }
      if (!isValid) {
        return;
      }

      setShowConfirm(true);
      setTipsText(`确认上传 ${newFilesImage.length} 张图片和 ${newFilesText.length} 个文本文件？`);

      setFileList(prev => [...prev, ...newFiles]);
      setUploadQueue(prev => [...prev, ...newFiles]);
    }
  };

  // const clearAll = () => {
  //   fileList.forEach(e => {
  //     e.client?.cancel();
  //   });
  //   cancelUpload();
  // };

  const cancelOss = (e: UploadFile, i: number) => {
    setFileList(prev => {
      const newFileList = [...prev];
      newFileList.splice(i, 1);
      onChange?.(newFileList);
      return newFileList;
    });

    setUploadQueue(prev => {
      const newQueue = [...prev];
      const index = newQueue.findIndex(file => file === e);
      if (index !== -1) {
        newQueue.splice(index, 1);
      }
      return newQueue;
    });

    if (e.progress === 100) {
      setUploadedNumber(prev => prev - 1);
    }

    e.client?.cancel();
  };

  // Effects
  useEffect(() => {
    if (uploadedNumber / fileList.length >= 1) {
      onUploadDone?.();
    } else {
      onIsUploading?.(true);
    }
  }, [uploadedNumber, fileList.length]);

  useEffect(() => {
    setIsUploading(fileList.length > 0);
    onIsUploading?.(fileList.length > 0);
  }, [fileList]);

  return (
    <div className="v-upload-multi">
      {!isUploading && (
        <div className="v-upload-input">
          <span className="icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">
              <g
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                color="currentColor"
              >
                <path d="M11.57 21h-1.063c-4.01 0-6.015 0-7.261-1.546S2 15.42 2 10.444V7.22c0-1.917 0-2.876.324-3.595a2.94 2.94 0 0 1 .984-1.223C3.888 2 4.661 2 6.206 2c.99 0 1.485 0 1.918.202c.99.46 1.398 1.575 1.844 2.683l.539 1.337m-3.503 0h8.545c1.792 0 2.688 0 3.332.534c.278.23.518.528.704.874c.29.538.384 1.219.415 2.287" />
                <path d="M4.596 12.576c.43-1.15.647-1.724 1.067-2.085c.68-.582 1.657-.485 2.494-.485h9.095c2.477 0 3.716 0 4.334.797c1.06 1.368-.191 3.587-.695 4.93c-.904 2.408-1.356 3.612-2.256 4.346c-1.371 1.119-3.366.904-5.021.904H9.937c-3.543 0-5.314 0-6.236-1.096c-1.7-2.025.13-5.274.895-7.312" />
              </g>
            </svg>
          </span>
          <span className="word">
            点击上传
            <br />
            支持格式：PNG, JPG, JPEG, TXT
          </span>
          <input
            ref={fileInputRef}
            webkitdirectory={true}
            type="file"
            accept=".png,.jpg,.jpeg,.txt,image/png,image/jpeg,text/plain"
            onChange={changeFiles}
          />
        </div>
      )}

      {isUploading && (
        <div className="v-upload-progress">
          <p>
            <span>文件数量</span>
            <span>
              {uploadedNumber}/{fileList.length}
            </span>
          </p>
          <Progress value={(uploadedNumber / fileList.length) * 100} className="h-2 bg-slate-700" />
        </div>
      )}

      {isUploading && (
        <ul ref={uploadListRef} className="v-upload-list scrollbar-custom">
          {fileList.map((e, i) => (
            <li key={i}>
              <div className="v-upload-list-item">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>{e.webkitRelativePath}</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{e.webkitRelativePath}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <Progress value={e.progress || 0} className="h-2 bg-slate-700 progress" />
              </div>
              <span className="icon" onClick={() => cancelOss(e, i)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M19 6.41L17.59 5L12 10.59L6.41 5L5 6.41L10.59 12L5 17.59L6.41 19L12 13.41L17.59 19L19 17.59L13.41 12z"
                  />
                </svg>
              </span>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>上传确认</DialogTitle>
          </DialogHeader>
          <p className="py-4">{tipsText}</p>
          <DialogFooter>
            <Button variant="outline" onClick={cancelUpload}>
              取消
            </Button>
            <Button onClick={toUpload}>上传</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <style jsx>{`
        .v-upload-multi {
          width: 100%;
        }
        .v-upload-input {
          width: 100%;
          height: 124px;
          background-color: rgba(34, 34, 34, 1);
          overflow: hidden;
          border-radius: 8px;
          position: relative;
        }
        .v-upload-input .icon {
          display: block;
          margin: 24px auto 0;
          width: 28px;
          height: 28px;
        }
        .v-upload-input .icon svg {
          width: 28px;
          height: 28px;
        }
        .v-upload-input .word {
          text-align: center;
          width: 100%;
          display: block;
          line-height: 24px;
          margin-top: 6px;
        }
        .v-upload-input input {
          width: 100%;
          height: 100%;
          position: absolute;
          left: 0;
          top: 0;
          opacity: 0;
          cursor: pointer;
        }
        .v-upload-progress {
          width: 100%;
          padding: 0 0 16px 0;
        }
        .v-upload-progress p {
          display: flex;
          justify-content: space-between;
          padding: 0;
          margin: 0 0 16px 0;
          line-height: 34px;
          font-size: 12px;
        }
        .v-upload-progress p span {
          display: block;
        }
        .v-upload-list {
          padding: 0 20px;
          width: 100%;
          height: 224px;
          box-sizing: border-box;
          background-color: rgba(34, 34, 34, 1);
          overflow-y: auto;
          border-radius: 8px;
          position: relative;
          transform: translate(0, 0);
        }
        .v-upload-list li {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
          width: 100%;
          border-bottom: 1px solid rgba(0, 0, 0, 1);
        }
        .v-upload-list li .v-upload-list-item {
          flex: 1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          width: 100%;
          padding: 8px 0;
          gap: 8px;
        }
        .v-upload-list li .v-upload-list-item span {
          display: block;
          width: 50%;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .v-upload-list li .v-upload-list-item .progress {
          width: 50%;
        }
        .v-upload-list li .icon {
          display: block;
          width: 24px;
          height: 24px;
          margin-left: 20px;
          cursor: pointer;
        }
        .v-upload-list li svg {
          width: 24px;
          height: 24px;
        }
        .v-upload-list .clear-btn {
          position: fixed;
          top: 0;
          left: 0;
          width: 40px;
        }
      `}</style>
    </div>
  );
};

export default VUploadMulti;
