import { clientFetch } from '@/utils/clientFetch';

export interface DynamicResp {
  id: number;
  type: string;
  action: string;
  user_id: string;
  user_name?: string;
  user_avatar?: string;
  related_type: string;
  related_id: number;
  related_sub_type?: string;
  content: string;
  created_at: string;
  unread?: boolean;
}

export interface UnreadCountResp {
  types: string[];
  counts: number[];
}

export interface UserDynamicQueryResp {
  dynamics: DynamicResp[];
  cursor_id: number;
  page_size: number;
  forward: boolean;
}

export const fetchDynamicUnreadCount = async (): Promise<UnreadCountResp> => {
  const response = await clientFetch('/x/v1/dynamics/unread');
  return response?.data;
};

export const fetchDynamics = async (params: {
  cursor_id?: number;
  forward?: boolean;
  page_size?: number;
}): Promise<UserDynamicQueryResp> => {
  const response = await clientFetch('/x/v1/dynamics', { param: params });
  return response?.data;
};
