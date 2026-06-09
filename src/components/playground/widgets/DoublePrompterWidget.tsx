import React from 'react';
import { DoublePrompterSchema } from '../types';
import { cn } from '@/lib/utils';
import { PrompterWidget } from './PrompterWidget';

export interface DoublePrompterWidgetProps {
  schema: DoublePrompterSchema;
  subjectValue?: string;
  assistValue?: string;
  onSubjectChange: (val: string) => void;
  onAssistChange: (val: string) => void;
  className?: string;
}

export const DoublePrompterWidget: React.FC<DoublePrompterWidgetProps> = ({
  schema,
  subjectValue = '',
  assistValue = '',
  onSubjectChange,
  onAssistChange,
  className,
}) => {
  const { subject, assist } = schema;

  if (!subject) return null;

  return (
    <div
      className={cn(
        'flex flex-col gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:bg-slate-900/20 dark:border-slate-800 shadow-sm',
        className
      )}
    >
      {/* 上半部：核心描述 */}
      <PrompterWidget
        widgetId="double_prompter_subject"
        // 我们这里复用了单一的 Prompter 核心输入，把它假装当作 schema 喂过去
        schema={{
          max_length: subject.max_length,
          required: subject.required,
          placeholder: subject.placeholder,
        }}
        title={
          <span className="font-semibold text-slate-700 dark:text-slate-300">{subject.label}</span>
        }
        value={subjectValue}
        onChange={onSubjectChange}
        // double prompter 不需要高级配置，我们强行关掉
        optimizeEnabled={false}
        onOptimizeChange={() => {}}
      />

      {/* 下半部：辅助描述（文档里面写的是可选，如果有定义 assist 才渲染） */}
      {assist && (
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
          <PrompterWidget
            widgetId="double_prompter_assist"
            schema={{
              max_length: assist.max_length,
              required: assist.required,
              placeholder: assist.placeholder,
            }}
            title={
              <span className="font-medium text-slate-600 dark:text-slate-400 text-sm flex items-center gap-2">
                {assist.label} <span className="text-xs text-slate-400 font-normal">(可选)</span>
              </span>
            }
            value={assistValue}
            onChange={onAssistChange}
            optimizeEnabled={false}
            onOptimizeChange={() => {}}
            // 控制稍微扁平一点的 UI
            className="mt-2"
          />
        </div>
      )}
    </div>
  );
};
