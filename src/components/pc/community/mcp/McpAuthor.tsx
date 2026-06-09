'use client';

import { McpDetailData } from '@/types/mcp';
import UserInfoCard from '@/components/common/UserInfoCard';

interface McpAuthorProps {
  data: McpDetailData;
}

export default function McpAuthor({ data }: McpAuthorProps) {
  // 如果是克隆的，显示原作者信息；否则显示当前用户信息
  const isForked = data.parent_id > 0 && data.original_user_name;
  const displayUser = isForked
    ? {
        id: data.original_user_id || '',
        avatar: data.original_user_avatar || '',
        name: data.original_user_name || '',
        intro: data.original_user_intro,
        followed: data.original_user_followed,
      }
    : {
        id: data.user_id,
        avatar: data.user_avatar,
        name: data.user_name,
        intro: data.user_intro,
        followed: data.user_followed,
      };

  return (
    <div className="mb-4">
      <UserInfoCard
        userId={displayUser.id}
        name={displayUser.name}
        avatar={displayUser.avatar}
        subText={displayUser.intro || '这个人很懒，什么都没写'}
        initialFollowed={displayUser.followed}
        avatarSize={32}
        className="h-auto"
      />
    </div>
  );
}
