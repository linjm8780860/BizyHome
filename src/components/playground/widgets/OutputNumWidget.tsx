import React from 'react';
import { OutputNumSchema } from '../types';
import { cn } from '@/lib/utils';
import { useWidgetBase } from '../hooks/useWidgetBase';

export interface OutputNumWidgetProps {
  /**
   * 对应从服务端获取的单个组件配置
   */
  schema: OutputNumSchema;
  /**
   * 受控的值
   */
  value?: number;
  /**
   * 值改变的回调
   */
  onChange: (val: number) => void;
  /**
   * 外层容器的类名，便于外部定制布局间距
   */
  className?: string;
  /**
   * 组件的展示标题，默认可以叫生成数量
   */
  title?: React.ReactNode;
  widgetId?: string;
}

/**
 * 哑组件 (Dumb Component): 负责渲染输出数量的选择器。
 * 支持传入 min / max 进行范围按键的渲染（通常为 1-4）。
 * 实现了被选中与未选中的明显界限、响应式设计等。
 */
export const OutputNumWidget: React.FC<OutputNumWidgetProps> = ({
  schema,
  value,
  onChange,
  className,
  // title = '生成数量', // 默认标题，如果外部没有传入
  widgetId = 'output_num',
}) => {
  const { max, min, default_value } = schema;
  // 未传递受控值时自动回退为 default_value
  const currentVal = value ?? default_value;

  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => true,
      isValid: () => {
        if (currentVal < min || currentVal > max) {
          return { valid: false, message: '输出数量必须在 ' + min + ' 和 ' + max + ' 之间' };
        }
        return { valid: true };
      },
    },
    [currentVal, min, max]
  );

  // 根据 min 和 max 穷举生成待选区块（考虑到文档中只支持 1-4，如果是 1-10 此处应换为 Slider 或者是更密集的方格，这里以 flex 布局应对）
  const options = React.useMemo(() => {
    const arr = [];
    const safeMax = Math.min(max, 10); // 极端边界防御：防止后端配错配成100把页面挤爆
    for (let i = min; i <= safeMax; i++) {
      arr.push(i);
    }
    return arr;
  }, [min, max]);

  // 按照设计文档的逻辑，如果标识为不展示，直接返回 null
  if (schema.forbidden_display) {
    return null;
  }

  return (
    <div className={cn('flex flex-row items-center gap-3', className)}>
      {/* 选项组区块 */}
      <div className="flex bg-slate-100 p-1 rounded-xl dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80">
        {options.map(num => {
          const isSelected = currentVal === num;
          return (
            <button
              key={`output-num-${num}`}
              type="button"
              onClick={() => onChange(num)}
              // 苹果风格 Segmented Control 交互反馈
              className={cn(
                'flex py-1.5 whitespace-nowrap px-3 items-center justify-center rounded-lg text-sm transition-all duration-300',
                isSelected
                  ? 'bg-white shadow-sm text-slate-800 font-medium dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
              )}
              aria-pressed={isSelected}
            >
              {num}张
            </button>
          );
        })}
      </div>
    </div>
  );
};
