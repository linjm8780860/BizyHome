'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';
import { useUserStore } from '@/store/userStore';
import { useUserspaceStore } from '@/store/userspaceStore';
import { Edit, Copy, User } from 'lucide-react';
import Image from 'next/image';
import headerVipLogo from '@/assets/images/coupon/headerVipLogo.svg';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/use-toast';
import { getProcessedImageUrl } from '@/utils/utils';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import BannerUpload from '@/components/personal_space/BannerUpload';
import SocialIcons from '@/components/personal_space/SocialIcons';
import StatsDisplay from '@/components/personal_space/StatsDisplay';
import FollowButton from '@/components/personal_space/FollowButton';
import FollowListModal from '@/components/personal_space/FollowListModal';
import MyGenerations from '@/components/personal_space/MyGenerations';
import PublishedContent from '@/components/personal_space/PublishedContent';
import UpdateInfoModal from '@/components/pc/models/userProfileModals/UpdateInfoModal';
import { eventManager } from '@/lib/eventManager';
import { motion, AnimatePresence } from 'framer-motion';
import CreationDetail from '@/components/creations/CreationDetail';

export default function PersonalSpacePage() {
  const params = useParams();
  const userId = params.userId as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const creationId = searchParams.get('creationId');
  const { toast } = useToast();

  const { metadata: currentUser } = useUserStore();
  const { spaceDetail, isLoadingDetail, fetchSpaceDetail, clearSpaceData } = useUserspaceStore();

  const [activeTab, setActiveTab] = useState('published');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFollowList, setShowFollowList] = useState(false);
  const [followListType, setFollowListType] = useState<'followers' | 'following'>('followers');

  // 判断是否是自己的空间
  const isOwner = currentUser?.id === userId;

  // 检查是否正在加载用户信息（有token但没有用户信息）
  const hasToken = !!Cookies.get('auth_token');
  const isUserLoadingOrNotReady = hasToken && !currentUser;

  const [isFirstLoading, setIsFirstLoading] = useState(true);

  // 监听用户信息更新事件，同步更新个人空间详情
  useEffect(() => {
    const handleUserUpdate = () => {
      // 只有在自己的空间页面才自动触发更新
      if (isOwner) {
        fetchSpaceDetail(userId, true);
      }
    };

    eventManager.on('user:update', handleUserUpdate);
    return () => {
      eventManager.off('user:update', handleUserUpdate);
    };
  }, [isOwner, userId, fetchSpaceDetail]);

  useEffect(() => {
    if (userId) {
      fetchSpaceDetail(userId).finally(() => {
        setIsFirstLoading(false);
      });
    }
    return () => {
      clearSpaceData();
    };
  }, [userId]);

  // 如果是他人视角，默认显示"他发布的"
  useEffect(() => {
    // 只有当空间详情加载完成，且用户信息也加载完成（或确定未登录）时，才进行判断
    if (!isLoadingDetail && spaceDetail && !isUserLoadingOrNotReady) {
      if (!isOwner && activeTab !== 'published') {
        setActiveTab('published');
      }
    }
  }, [isOwner, isLoadingDetail, spaceDetail, isUserLoadingOrNotReady, activeTab]);

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      toast({
        title: '链接已复制',
        description: '快去分享给小伙伴吧',
        className: 'bg-green-500/60 text-white border-green-600',
      });
    });
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(userId).then(() => {
      toast({
        title: '已复制ID',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 2000,
      });
    });
  };

  const handleShowFollowers = () => {
    setFollowListType('followers');
    setShowFollowList(true);
  };

  const handleShowFollowing = () => {
    setFollowListType('following');
    setShowFollowList(true);
  };

  if ((isLoadingDetail || isFirstLoading) && !spaceDetail) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-[#020617]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (!spaceDetail) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#020617] text-white">
        <p>用户不存在或无法访问</p>
        <Button variant="link" className="text-purple-400 mt-4" onClick={() => router.push('/')}>
          返回首页
        </Button>
      </div>
    );
  }

  if (!spaceDetail) return null;
  const { metadata, counter } = spaceDetail;

  return (
    <div className="min-h-screen bg-[#020617] pb-20">
      {/* 顶部 Banner */}
      <BannerUpload userId={userId} currentBanner={metadata.space_banner} isOwner={isOwner} />

      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="flex-1 w-full flex flex-col gap-4">
            <div className="flex items-start gap-6 pt-3">
              <div className="relative group">
                <Avatar className="w-32 h-32 border-4 border-[#020617] shadow-lg">
                  <AvatarImage
                    src={getProcessedImageUrl(
                      metadata.avatar ||
                        'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp',
                      'avatar'
                    )}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-slate-800 flex items-center justify-center">
                    <User className="w-12 h-12 text-slate-500 animate-pulse" />
                  </AvatarFallback>
                </Avatar>

                {(metadata.level === 10 || metadata.level === 20) && (
                  <div className="absolute bottom-[2px] right-[-2px] z-20">
                    <Image src={headerVipLogo} alt="VIP" className="w-8 h-8" />
                  </div>
                )}

                {isOwner && (
                  <div
                    className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    onClick={() => setShowEditModal(true)}
                  >
                    <Edit className="w-8 h-8 text-white" />
                  </div>
                )}
              </div>

              <div className="flex-1 pt-[65px] flex items-center gap-3">
                {isOwner ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-full border-gray-600 text-gray-300 hover:bg-gray-800 bg-transparent px-4"
                    onClick={() => setShowEditModal(true)}
                  >
                    编辑资料
                  </Button>
                ) : (
                  <FollowButton
                    targetUserId={userId}
                    initialFollowed={spaceDetail.followed}
                    onFollowChange={() => fetchSpaceDetail(userId, true)}
                  />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-full border-gray-600 text-gray-300 hover:bg-gray-800 bg-transparent px-4"
                  onClick={handleShare}
                >
                  分享
                </Button>
              </div>
            </div>

            <div className="flex items-baseline gap-3 mt-2">
              <h1 className="text-2xl font-bold text-white leading-none">{metadata.name}</h1>
              <div
                className="flex items-center gap-2 group/id cursor-pointer"
                onClick={handleCopyId}
              >
                <span className="text-xs text-gray-500 group-hover/id:text-gray-300 transition-colors">
                  ID: {userId}
                </span>
                <Copy className="w-3 h-3 text-gray-500 group-hover/id:text-gray-300 transition-colors" />
              </div>
            </div>

            <p className="text-gray-400 text-sm max-w-2xl leading-relaxed whitespace-pre-wrap">
              {metadata.introduction || '这个人很懒，什么都没有写~'}
            </p>

            <div>
              <SocialIcons homepages={metadata.homepages} />
            </div>
          </div>

          {/* 右侧统计数据 */}
          <div className="hidden md:block pt-20 md:pt-16 mt-2">
            <StatsDisplay
              counter={counter}
              onFollowersClick={isOwner ? handleShowFollowers : undefined}
              onFollowingClick={handleShowFollowing}
            />
          </div>
        </div>

        {/* 内容 Tabs */}
        <div className="mt-12 text-white">
          <div className="h-[1px] w-full bg-[#5270A1] opacity-20 mb-4" />
          {isUserLoadingOrNotReady ? (
            <div className="min-h-[400px] flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500" />
            </div>
          ) : !isOwner ? (
            <div className="min-h-[400px]">
              <PublishedContent userId={userId} isOwner={isOwner} type="published" />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="bg-[#1E1E2E] w-fit h-auto p-1 rounded-full gap-0 border-none">
                <TabsTrigger
                  value="published"
                  className="bg-transparent text-gray-400 rounded-full px-6 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#334156] data-[state=active]:text-white data-[state=active]:shadow-none hover:text-white"
                >
                  我发布的
                </TabsTrigger>
                <TabsTrigger
                  value="favorites"
                  className="bg-transparent text-gray-400 rounded-full px-6 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#334156] data-[state=active]:text-white data-[state=active]:shadow-none hover:text-white"
                >
                  我收藏的
                </TabsTrigger>
                <TabsTrigger
                  value="generated"
                  className="bg-transparent text-gray-400 rounded-full px-6 py-2 text-sm font-medium transition-all data-[state=active]:bg-[#334156] data-[state=active]:text-white data-[state=active]:shadow-none hover:text-white"
                >
                  我生成的
                </TabsTrigger>
              </TabsList>

              <div className="mt-6 min-h-[600px] relative">
                <AnimatePresence mode="popLayout" initial={false}>
                  {activeTab === 'generated' ? (
                    <motion.div
                      key="generated"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="w-full"
                    >
                      <MyGenerations userId={userId} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="published-content"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="w-full"
                    >
                      <PublishedContent
                        userId={userId}
                        isOwner={isOwner}
                        type={activeTab as 'published' | 'favorites'}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Tabs>
          )}
        </div>

        {/* 弹窗组件 */}
        <FollowListModal
          isOpen={showFollowList}
          onOpenChange={setShowFollowList}
          userId={userId}
          type={followListType}
          initialCount={
            followListType === 'followers' ? counter.follower_count : counter.following_count
          }
        />

        {isOwner && (
          <UpdateInfoModal
            open={showEditModal}
            onOpenChange={setShowEditModal}
            userMetadata={metadata}
            onSuccess={() => fetchSpaceDetail(userId)}
          />
        )}
      </div>
      {/* Overlay Detail View */}
      {creationId && (
        <div className="fixed inset-0 z-[100] bg-[#020617] animate-in fade-in duration-300">
          <CreationDetail id={Number(creationId)} isModal={true} />
        </div>
      )}
    </div>
  );
}
