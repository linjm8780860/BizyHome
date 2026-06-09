'use client';

import React from 'react';
import Image from 'next/image';

import { cn } from '@/lib/utils';
import FollowButton from '@/components/personal_space/FollowButton';
// import { SocialHomepage } from '@/types/userspace';

interface UserInfoCardProps {
  userId: string;
  name: string;
  avatar: string;
  subText?: React.ReactNode;
  initialFollowed?: boolean;
  className?: string; // Container style
  avatarSize?: number;
  onFollowChange?: (followed: boolean) => void;
}

export default function UserInfoCard({
  userId,
  name,
  avatar,
  subText,
  initialFollowed = false,
  className,
  avatarSize = 40,
  onFollowChange,
}: UserInfoCardProps) {
  const handleUserClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (userId) {
      window.open(`/userspace/${userId}`, '_blank');
    }
  };

  return (
    <div
      className={cn(
        'bg-slate-900 p-4 rounded-md flex items-center justify-between gap-3',
        className
      )}
    >
      <div
        className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer group"
        onClick={handleUserClick}
      >
        <div
          className="rounded-full bg-gray-600 overflow-hidden flex-shrink-0 relative"
          style={{ width: avatarSize, height: avatarSize }}
        >
          <Image
            src={avatar || 'https://storage.bizyair.cn/web/ViKdyI5vrD7XGNCXHuVTW4sPUXNusj3W.webp'}
            alt={name || 'User'}
            fill
            className="object-cover transition-opacity group-hover:opacity-80"
            unoptimized
          />
        </div>

        <div className="flex flex-col min-w-0 flex-1 justify-center">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-medium truncate group-hover:text-purple-400 transition-colors">
              {name || 'User'}
            </span>
          </div>
          {subText && <div className="text-slate-400 text-xs mt-0.5 truncate">{subText}</div>}
        </div>
      </div>

      <div onClick={e => e.stopPropagation()} className="flex-shrink-0">
        <FollowButton
          targetUserId={userId}
          initialFollowed={initialFollowed}
          onFollowChange={onFollowChange}
          className="w-20 h-7 text-xs"
        />
      </div>
    </div>
  );
}
