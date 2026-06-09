import React, { useState } from 'react';
import { PrompterSchema } from '../types';
import { cn } from '@/lib/utils';
import { Sparkles, Languages } from 'lucide-react';
import { useWidgetBase } from '../hooks/useWidgetBase';
import { SmartPrompter } from './prompter/SmartPrompter';

export interface PrompterWidgetProps {
  schema: PrompterSchema;
  value?: string;
  optimizeEnabled?: boolean;
  onChange: (val: string) => void;
  onOptimizeChange?: (enabled: boolean) => void;
  className?: string;
  smartPrompterClassName?: string;
  title?: React.ReactNode;
  disabled?: boolean;
  widgetId?: string;
  hideHeader?: boolean;
  hideCounter?: boolean;
}

export const PrompterWidget: React.FC<PrompterWidgetProps> = ({
  schema,
  value = '',
  optimizeEnabled = false,
  onChange,
  onOptimizeChange,
  className,
  smartPrompterClassName,
  title = '提示词',
  disabled = false,
  widgetId = 'prompter',
  hideHeader = false,
  hideCounter = false,
}) => {
  const {
    max_length = 2000,
    placeholder = '快输入您的创意吧',
    required = false,
    advanced_config,
  } = schema || {};
  const [isTranslating, setIsTranslating] = useState(false);

  // --- 注册当前 Widget 到全局注册表 ---
  useWidgetBase(
    widgetId,
    {
      submitEnabled: () => {
        if (disabled) return true;
        if (required) return value.replace(/<[^>]*>?/gm, '').trim().length > 0;
        return true;
      },
      isValid: () => {
        if (disabled) return { valid: true };
        const textOnly = value.replace(/<[^>]*>?/gm, ''); // 过滤 HTML 后的实际文本长度
        if (required && textOnly.trim().length === 0) {
          return { valid: false, message: '提示词不能为空' };
        }
        if (textOnly.length > max_length) {
          return { valid: false, message: '提示词超出最大长度' };
        }
        return { valid: true };
      },
    },
    [value, required, max_length, disabled]
  );

  const handleTranslate = async () => {
    const textOnly = value.replace(/<[^>]*>?/gm, '');
    if (!textOnly.trim()) {
      alert('请先输入提示词');
      return;
    }
    setIsTranslating(true);
    try {
      // TODO: Implement real translation
      await new Promise(r => setTimeout(r, 600));
      // For now just append translation markers or similar
      onChange(value + ' (Translated version)');
    } finally {
      setIsTranslating(false);
    }
  };

  const hasOptimizer = advanced_config?.optimizer?.enable;
  const hasTranslator = advanced_config?.translator?.enable;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {title} {required && <span className="text-red-500">*</span>}
          </label>

          <div className="flex gap-2">
            {hasOptimizer && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onOptimizeChange?.(!optimizeEnabled)}
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1 text-xs rounded-md font-medium transition-colors border',
                  optimizeEnabled
                    ? 'bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-800'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800',
                  disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {optimizeEnabled ? '取消优化' : '优化提示词'}
              </button>
            )}

            {hasTranslator && (
              <button
                type="button"
                disabled={disabled || isTranslating}
                onClick={handleTranslate}
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1 text-xs rounded-md font-medium transition-colors border bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800',
                  (disabled || isTranslating) && 'opacity-50 cursor-not-allowed'
                )}
              >
                <Languages className="w-3.5 h-3.5" />
                {isTranslating ? '翻译中...' : '翻译'}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="relative group flex-1 h-full min-h-0 flex flex-col">
        <SmartPrompter
          placeholder={placeholder}
          className={cn(
            disabled && 'opacity-70 pointer-events-none',
            'flex-1',
            smartPrompterClassName
          )}
          disabled={disabled}
          value={value}
          onChange={onChange}
        />
        {!hideCounter && (
          <div className="absolute bottom-2 right-3 text-[11px] text-slate-400 dark:text-slate-500 pointer-events-none z-10">
            {value.replace(/<[^>]*>?/gm, '').length} / {max_length}
          </div>
        )}
      </div>
    </div>
  );
};
