import { useUserStore } from '@/store/userStore';

/**
 * Hook 用于处理标签相关的逻辑
 * @returns 获取标签名称和样式的函数
 */
export const useTag = () => {
  const { dictData } = useUserStore();

  /**
   * 根据 tagId 获取标签名称
   * @param tagId 标签ID
   * @returns 标签名称，如果找不到则返回 tagId
   */
  const getTagName = (tagId: string): string => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    return tag?.label || tagId;
  };

  /**
   * 根据 tagId 获取标签的 className
   * @param tagId 标签ID
   * @returns 标签的 className，如果找不到则返回 undefined
   */
  const getTagClassName = (tagId: string): string | undefined => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    return tag?.class;
  };

  /**
   * 根据 tagId 获取完整的标签信息
   * @param tagId 标签ID
   * @returns 标签对象，包含 id, label, class 等信息
   */
  const getTagInfo = (tagId: string) => {
    const tag = dictData?.tags?.find((tag: any) => tag.id === tagId);
    return tag || { id: tagId, label: tagId };
  };

  return {
    getTagName,
    getTagClassName,
    getTagInfo,
  };
};
