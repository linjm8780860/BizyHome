// 通知类型定义
export enum NotificationType {
  SYSTEM = 1, // 系统通知
  PAYMENT = 2, // 账单通知
  REVIEW = 3, // 审核结果
  SYSTEM_PAYMENT = 4, // 系统通知
  USER_LIKE = 101, // 收到的点赞
  USER_FORK = 102, // 用户收藏
}

// 通知项接口
export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  content: string;
  read: boolean;
  sender_id?: number;
  sender_name?: string;
  created_at: string;
  updated_at: string;
  receiver_id?: string;
  related_type?: string;
  related_ids?: number[];
  receiver_user_name?: string;
}

// 通知列表响应
export interface NotificationsResponse {
  notifications: NotificationItem[];
  has_more: boolean;
  last_pm_id: number;
  last_broadcast_id: number;
}

// 未读消息计数响应
export interface UnreadCountResponse {
  count: number;
  types?: number[];
  counts?: number[];
}
