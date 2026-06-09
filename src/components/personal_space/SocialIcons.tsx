import React from 'react';
import { SocialHomepage, SOCIAL_PLATFORMS } from '@/types/userspace';
import VTooltip from '@/components/pc/models/vTooltip';
import { cn } from '@/lib/utils';
import bilibiliIcon from '@/assets/images/user_space/bilibili.svg';
import xiaohongshuIcon from '@/assets/images/user_space/xiaohongshuIcon.svg';
import douyinIcon from '@/assets/images/user_space/douyinIcon.svg';
import weiboIcon from '@/assets/images/user_space/weiboIcon.svg';
import otherIcon from '@/assets/images/user_space/otherIcon.svg';

interface SocialIconsProps {
  homepages: SocialHomepage[];
  iconClassName?: string;
}

const ICON_MAP: Record<string, any> = {
  bilibili: bilibiliIcon,
  xiaohongshu: xiaohongshuIcon,
  douyin: douyinIcon,
  tiktok: douyinIcon,
  weibo: weiboIcon,
  other: otherIcon,
};

export default function SocialIcons({ homepages, iconClassName }: SocialIconsProps) {
  if (!homepages || homepages.length === 0) {
    return null;
  }

  // 只展示前5个
  const displayList = homepages.slice(0, 5);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {displayList.map((item, index) => {
        const platform = SOCIAL_PLATFORMS[item.social_icon] || SOCIAL_PLATFORMS.other;
        const iconSrc = ICON_MAP[item.social_icon] || ICON_MAP.other;

        return (
          <VTooltip key={index} content={platform.label}>
            <a
              href={item.social_url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'block rounded-full overflow-hidden hover:scale-110 transition-transform duration-200 hover:bg-white/20 flex items-center justify-center p-0.5',
                iconClassName || 'w-[36px] h-[26px]'
              )}
            >
              <img
                src={iconSrc.src || iconSrc}
                alt={platform.label}
                // className="w-full h-full"
              />
            </a>
          </VTooltip>
        );
      })}
    </div>
  );
}
