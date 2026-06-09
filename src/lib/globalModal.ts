/**
 * 全局弹窗管理中心
 * 用于管理通过 createRoot 脱离 React 树渲染的全局弹窗（如 vConfirm, vAlert）
 * 确保在页面导航时能够自动清理这些弹窗
 */

type CleanupFn = () => void;
const activeModals = new Set<CleanupFn>();

export const GlobalModalRegistry = {
  /**
   * 注册一个弹窗清理函数
   * @param cleanup 弹窗的清理函数（负责 unmount 和移除 DOM）
   * @returns 取消注册的函数
   */
  register(cleanup: CleanupFn) {
    activeModals.add(cleanup);
    return () => {
      activeModals.delete(cleanup);
    };
  },

  /**
   * 清理所有当前活跃的全局弹窗
   */
  cleanupAll() {
    if (activeModals.size === 0) return;

    activeModals.forEach(cleanup => {
      try {
        cleanup();
      } catch (error) {
        console.error('Failed to cleanup global modal:', error);
      }
    });
    activeModals.clear();
  },
};

// 监听浏览器 popstate 事件（后退/前进）
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    GlobalModalRegistry.cleanupAll();
  });
}
