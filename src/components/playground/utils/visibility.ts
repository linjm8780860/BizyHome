/**
 * 校验组件在当前模态（activeLayoutId）下是否可见
 *
 * 联动与显隐规则：
 * - relative_widget_ids 不存在时，所有模态都显示此组件，即组件与模态无关联
 * - relative_widget_ids 存在且为空数组时，所有模态都不显示此组件
 * - relative_widget_ids 存在且数组非空时，只有 activeLayoutId 在数组中的模态才显示此组件
 */
export function isComponentVisible(p: any, activeLayoutId: string): boolean {
  if (!p || !p.config) return true;

  const relativeIds = p.config.relative_widget_ids;
  if (relativeIds === undefined) {
    return true;
  }

  if (Array.isArray(relativeIds)) {
    if (relativeIds.length === 0) {
      return false;
    }
    return relativeIds.includes(activeLayoutId);
  }

  return true;
}
