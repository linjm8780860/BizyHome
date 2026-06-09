import { useEffect, useRef } from 'react';

export function useWhatChanged(dependencies: any[], name = 'Effect') {
  const prevRef = useRef<any[]>([]);

  useEffect(() => {
    if (prevRef.current.length === 0) {
      console.log(`[${name}] 第一次渲染`);
    } else {
      // 找出变化的依赖项
      dependencies.forEach((dep, index) => {
        const prev = prevRef.current[index];
        if (prev !== dep) {
          console.log(`[${name}] 依赖项 ${index} 变化:`, {
            旧值: prev,
            新值: dep,
            类型变化: typeof prev !== typeof dep ? '类型变化!' : '值变化',
          });
        }
      });
    }

    // 更新引用
    prevRef.current = dependencies;
  }, dependencies); // 注意：这里用 dependencies 作为依赖数组
}
