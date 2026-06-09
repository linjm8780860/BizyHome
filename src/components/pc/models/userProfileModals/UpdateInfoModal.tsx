'use client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMemo, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import SelectAvatarModal from './SelectAvatarModal';
import { useUserStore } from '@/store/userStore';
import { SocialHomepage } from '@/types/userspace';

import { imageToOss } from '@/components/common/upload/imageToOss';
import { getProcessedImageUrl } from '@/utils/utils';
import bilibiliIcon from '@/assets/images/user_space/bilibili.svg';
import xiaohongshuIcon from '@/assets/images/user_space/xiaohongshuIcon.svg';
import douyinIcon from '@/assets/images/user_space/douyinIcon.svg';
import weiboIcon from '@/assets/images/user_space/weiboIcon.svg';
import otherIcon from '@/assets/images/user_space/otherIcon.svg';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import AvatarCropModal from './AvatarCropModal';
import { useDirtySnapshot, useLeaveGuard } from '@/hooks/useLeaveGuard';

const SOCIAL_PLATFORMS_CONFIG = [
  {
    key: 'xiaohongshu',
    label: '小红书',
    icon: xiaohongshuIcon,
    placeholder: '请输入您的小红书账号链接',
    img_regex: /^https?:\/\/(www\.)?xiaohongshu\.com\//,
    domain: 'xiaohongshu.com',
  },
  {
    key: 'bilibili',
    label: 'Bilibili',
    icon: bilibiliIcon,
    placeholder: '请输入您的bilibili账号链接',
    domain: 'bilibili.com',
  },
  {
    key: 'douyin',
    label: '抖音',
    icon: douyinIcon,
    placeholder: '请输入您的抖音账号链接',
    domain: 'douyin.com',
  },
  {
    key: 'weibo',
    label: '微博',
    icon: weiboIcon,
    placeholder: '请输入您的微博账号链接',
    domain: 'weibo.com',
  },
  { key: 'other', label: '其他', icon: otherIcon, placeholder: '请输入您的其他网站账号链接' },
] as const;

interface UpdateInfoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userMetadata: {
    id: string;
    name: string;
    avatar?: string;
    introduction?: string;
    homepages?: SocialHomepage[];
  };
  onSuccess: () => void;
  overlayClassName?: string;
}

const getProfileLeaveGuardData = ({
  name,
  introduction,
  avatar,
  homepages,
}: {
  name: string;
  introduction: string;
  avatar: string;
  homepages: SocialHomepage[];
}) => ({
  name,
  introduction,
  avatar,
  homepages,
});

const UpdateInfoModal = ({
  open,
  onOpenChange,
  userMetadata,
  onSuccess,
  overlayClassName,
}: UpdateInfoModalProps) => {
  const [name, setName] = useState<string>(userMetadata.name || '');
  const [introduction, setIntroduction] = useState<string>(userMetadata.introduction || '');
  const [avatar, setAvatar] = useState<string>(userMetadata.avatar || '');
  const [homepages, setHomepages] = useState<SocialHomepage[]>(userMetadata.homepages || []);
  const [loading, setLoading] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [tempImageSrc, setTempImageSrc] = useState<string>('');
  const { toast } = useToast();
  const { updateUserMetadata } = useUserStore();
  const leaveGuardData = useMemo(
    () => getProfileLeaveGuardData({ name, introduction, avatar, homepages }),
    [avatar, homepages, introduction, name]
  );
  const { isDirty, resetBaseline } = useDirtySnapshot(leaveGuardData, open);
  const { guardedClose, markSaved } = useLeaveGuard({
    enabled: open && isDirty && !loading && !avatarUploading,
  });

  useEffect(() => {
    if (open) {
      setName(userMetadata.name || '');
      setIntroduction(userMetadata.introduction || '');
      setAvatar(userMetadata.avatar || '');
      setHomepages(userMetadata.homepages || []);
      resetBaseline(
        getProfileLeaveGuardData({
          name: userMetadata.name || '',
          introduction: userMetadata.introduction || '',
          avatar: userMetadata.avatar || '',
          homepages: userMetadata.homepages || [],
        })
      );
    }
  }, [open]);

  const handleCustomAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // 验证文件类型
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/jpg'].includes(file.type)) {
      toast({
        title: '格式错误',
        description: '仅支持 JPG, PNG, WebP 格式',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({ title: '文件过大', description: '头像大小不能超过 10MB', variant: 'destructive' });
      return;
    }

    const reader = new FileReader();
    reader.addEventListener('load', () => {
      setTempImageSrc(reader.result as string);
      setCropModalOpen(true);
    });
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedBlob: Blob) => {
    setAvatarUploading(true);
    try {
      // 将 Blob 转换为 File 对象以适应现有上传逻辑
      const croppedFile = new File([croppedBlob], 'avatar.webp', { type: 'image/webp' });
      // 上传到 OSS
      const { url } = await imageToOss(croppedFile, `users/${userMetadata.id}`);
      setAvatar(url);
    } catch (error) {
      console.error('Upload failed:', error);
      toast({ title: '上传失败', description: '头像上传失败，请重试', variant: 'destructive' });
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast({ title: '错误', description: '昵称不能为空', variant: 'destructive' });
      return;
    }

    // 校验URL
    for (const h of homepages) {
      if (!h.social_url) continue;

      if (!h.social_url.startsWith('https://')) {
        toast({
          title: '格式错误',
          description: `${
            SOCIAL_PLATFORMS_CONFIG.find(p => p.key === h.social_icon)?.label || '链接'
          }必须以 https:// 开头`,
          variant: 'destructive',
        });
        return;
      }

      const platform = SOCIAL_PLATFORMS_CONFIG.find(p => p.key === h.social_icon);
      if (platform && 'domain' in platform) {
        try {
          const urlObj = new URL(h.social_url);
          // 检查域名后缀是否匹配 (处理 subdomain.domain.com 的情况)
          if (!urlObj.hostname.endsWith(platform.domain)) {
            toast({
              title: '格式错误',
              description: `请输入正确的${platform.label}链接`,
              variant: 'destructive',
            });
            return;
          }
        } catch {
          toast({
            title: '格式错误',
            description: `请输入有效的${platform.label}链接`,
            variant: 'destructive',
          });
          return;
        }
      }
    }

    setLoading(true);
    try {
      await updateUserMetadata({
        name: name,
        introduction: introduction,
        avatar: avatar,
        homepages: homepages.filter(h => h.social_url.trim() !== ''), // 过滤空链接
      });

      toast({
        title: '更新成功',
        description: '个人信息已更新',
        duration: 3000,
        className: 'bg-green-500/60 text-white border-green-600',
      });
      onSuccess();
      markSaved();
      resetBaseline();
      void guardedClose(() => onOpenChange(false), { bypass: true });
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarSelect = (avatarUrl: string) => {
    setAvatar(avatarUrl);
    setShowAvatarModal(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      onOpenChange(true);
      return;
    }
    void guardedClose(() => onOpenChange(false));
  };

  // 拼接 CDN 处理参数
  const avatarCdnUrl = avatar
    ? getProcessedImageUrl(avatar, 'avatar')
    : 'https://storage.bizyair.cn/img/20250309/16Jt4mOF7VFsG30OHYKVK4SHe8rRISl3.webp?image_process=format,webp';

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          className="w-[500px] bg-[#1E1E2F] p-0 rounded-lg max-h-[85vh] overflow-hidden flex flex-col z-[2000]"
          overlayClassName={overlayClassName}
        >
          <DialogHeader className="p-6 pb-0 text-left">
            <DialogTitle className="text-white">编辑资料</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col flex-1 overflow-hidden">
            {/* 固定头部部分 - 头像 */}
            <div className="p-6 pb-2 shrink-0 flex flex-col items-center gap-4">
              <div className="relative w-24 h-24 group">
                <img
                  src={avatarCdnUrl}
                  alt="Avatar"
                  className="w-full h-full rounded-full object-cover border-2 border-gray-700"
                />
                <div
                  className={cn(
                    'absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center transition-opacity cursor-pointer',
                    avatarUploading ? 'opacity-100 z-10' : 'opacity-0 group-hover:opacity-100'
                  )}
                >
                  {avatarUploading ? (
                    <div className="flex flex-col items-center gap-1">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                      <span className="text-[10px] text-white">上传中</span>
                    </div>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-white h-8 hover:text-purple-400"
                        onClick={() => setShowAvatarModal(true)}
                      >
                        选择头像
                      </Button>
                      <div className="w-12 h-px bg-gray-500 my-1"></div>
                      <label className="cursor-pointer p-1 hover:text-purple-400 text-xs text-white hover:text-purple-400 flex items-center">
                        上传图片
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/jpg"
                          className="hidden"
                          onChange={handleCustomAvatarUpload}
                          disabled={avatarUploading}
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>
              <span className="text-xs text-gray-400">支持 JPG/PNG/WebP，建议正方形</span>
            </div>

            {/* 可滚动的中部表单 */}
            <div className="flex-1 overflow-y-auto px-6 py-2 space-y-6 scrollbar-hidden">
              {/* 基本信息 */}
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">
                    昵称 <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="请输入昵称"
                    maxLength={50}
                    className="bg-[#0e172a] border-gray-700 text-white focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-1 block">
                    个性签名 ({introduction.length}/35)
                  </label>
                  <Textarea
                    value={introduction}
                    onChange={e => setIntroduction(e.target.value)}
                    placeholder="请输入个性签名"
                    maxLength={35}
                    className="bg-[#0e172a] border-gray-700 text-white h-20 resize-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* 社交账号 */}
              <div className="space-y-4">
                <label className="text-sm text-gray-400">社交账号链接 (需以 https:// 开头)</label>
                <div className="space-y-3 pb-4">
                  {SOCIAL_PLATFORMS_CONFIG.map(platform => {
                    const homepage = homepages.find(h => h.social_icon === platform.key) || {
                      social_icon: platform.key,
                      social_url: '',
                    };

                    return (
                      <div
                        key={platform.key}
                        className="flex items-center bg-[#0e172a] rounded-lg border border-gray-700 overflow-hidden"
                      >
                        <div className="w-[80px] flex items-center justify-center border-r border-gray-700 py-2 bg-[#1E1E2F]">
                          <Image
                            src={platform.icon}
                            alt={platform.label}
                            // className="w-8 h-8"
                          />
                        </div>
                        <Input
                          value={homepage.social_url}
                          onChange={e => {
                            const val = e.target.value;
                            setHomepages(prev => {
                              const withoutCurrent = prev.filter(
                                p => p.social_icon !== platform.key
                              );
                              if (val) {
                                return [
                                  ...withoutCurrent,
                                  { social_icon: platform.key as any, social_url: val },
                                ];
                              }
                              return withoutCurrent;
                            });
                          }}
                          placeholder={platform.placeholder}
                          className="bg-transparent border-none text-white h-10 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-gray-500"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 固定底部部分 - 按钮 */}
            <div className="p-6 pt-4 shrink-0 flex gap-3 border-t border-gray-800">
              <Button
                variant="outline"
                className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-800 hover:text-white bg-transparent"
                onClick={() => handleOpenChange(false)}
              >
                取消
              </Button>
              <Button
                className="flex-1 bg-[#6E29F6] hover:bg-[#5a21cc] text-white"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? '保存中...' : '保存修改'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <SelectAvatarModal
        open={showAvatarModal}
        onOpenChange={setShowAvatarModal}
        onSelect={handleAvatarSelect}
      />

      <AvatarCropModal
        open={cropModalOpen}
        onOpenChange={setCropModalOpen}
        imageSrc={tempImageSrc}
        onCropComplete={handleCropComplete}
      />
    </>
  );
};

export default UpdateInfoModal;
