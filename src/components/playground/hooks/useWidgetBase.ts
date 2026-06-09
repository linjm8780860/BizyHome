import { useEffect, useRef } from 'react';
import { usePlaygroundStore, WidgetLifecycle } from '../store';

/**
 * 通用的组件级基类 Hook
 * 1. 负责在组件挂载时注册生命周期/校验器，卸载时注销
 * 2. 保证外部总是能拿到最新的 isValid/submitEnabled 等闭包内的状态（不引发重新注册）
 */
export function useWidgetBase(
  widgetId: string | undefined, // 为空时跳过注册
  lifecycle: Omit<WidgetLifecycle, 'id'>,
  // deps 用于显式触发外部更新，但其实只要内部 formData 和 state 是基于最新闭包，外部主控调用就会触发真实校验
  deps: any[] = []
) {
  const registerWidget = usePlaygroundStore(s => s.registerWidget);
  const unregisterWidget = usePlaygroundStore(s => s.unregisterWidget);

  const methodsRef = useRef(lifecycle);

  // 每次 render 都更新引用，这样我们就不需要反复将新的大函数对象丢进 Store 里引起订阅轰炸
  methodsRef.current = lifecycle;

  useEffect(() => {
    if (!widgetId) return;

    // TODO: 如果需要，可以在这里触发 Initialize 相关的操作
    // console.debug(`[Widget Base] Initialize: ${widgetId}`);

    // 把代理函数注册进 Store
    registerWidget(widgetId, {
      id: widgetId,
      submitEnabled: () => methodsRef.current.submitEnabled(),
      isValid: () => methodsRef.current.isValid(),
      beforeSubmit: () => methodsRef.current.beforeSubmit?.(),
      afterSubmit: () => methodsRef.current.afterSubmit?.(),
    });

    return () => {
      unregisterWidget(widgetId);
    };
    // 只在 widgetId 和引用体系改变时进行重注册
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widgetId, registerWidget, unregisterWidget, ...deps]);
}

/**
 * 辅助外围表单或控制器使用的综合 Hooks
 * 获取当前是否所有组件的必填项均已满足
 */
export function useIsPlaygroundSubmitEnabled() {
  const widgetRegistry = usePlaygroundStore(s => s.widgetRegistry);
  // 当 formData 变化时，外部使用这个 hook 的主页面自身应当会跟着 re-render （一般它也订阅了 formData）
  // 否则可以显式 let formData = usePlaygroundStore(s => s.formData) 以保证订阅刷新

  return Array.from(widgetRegistry.values()).every(w => {
    try {
      return w.submitEnabled();
    } catch {
      return false;
    }
  });
}

/**
 * 获取完整的 Playground 校验与提交触发器
 */
export function usePlaygroundValidation() {
  const widgetRegistry = usePlaygroundStore(s => s.widgetRegistry);

  const validateAll = () => {
    const registry = Array.from(widgetRegistry.values());
    for (const widget of registry) {
      const result = widget.isValid();
      if (!result.valid) {
        return { valid: false, message: result.message };
      }
    }
    return { valid: true };
  };

  const triggerBeforeSubmit = async () => {
    const registry = Array.from(widgetRegistry.values());
    for (const widget of registry) {
      await widget.beforeSubmit?.();
    }
  };

  const triggerAfterSubmit = async () => {
    const registry = Array.from(widgetRegistry.values());
    for (const widget of registry) {
      await widget.afterSubmit?.();
    }
  };

  return { validateAll, triggerBeforeSubmit, triggerAfterSubmit };
}
