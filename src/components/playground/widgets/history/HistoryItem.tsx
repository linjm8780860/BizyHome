import React from 'react';
import { PlaygroundTaskDetail } from '../../types/api';
import { HistoryMaterial } from './components/HistoryMaterial';
import { HistoryPrompt } from './components/HistoryPrompt';
import { HistoryMeta } from './components/HistoryMeta';
import { HistoryResultArea } from './components/HistoryResultArea';
import { HistoryActions } from './components/HistoryActions';

export const HistoryItem = ({
  task,
  isListScrolling = false,
}: {
  task: PlaygroundTaskDetail;
  isListScrolling?: boolean;
}) => {
  const requestParams: any = React.useMemo(() => {
    if (!task.request_params) return {};

    if (typeof task.request_params === 'string') {
      try {
        return JSON.parse(task.request_params);
      } catch (error) {
        console.error('Failed to parse history request params', error);
        return {};
      }
    }

    return task.request_params;
  }, [task.request_params]);

  const hasMaterials = React.useMemo(() => {
    const inputs = requestParams.input_materials?.inputs;
    if (!inputs || !Array.isArray(inputs)) return false;
    return inputs.some((row: any) => {
      if (!row) return false;
      if (Array.isArray(row)) return row.length > 0;
      return (
        (Array.isArray(row.images) && row.images.length > 0) ||
        (Array.isArray(row.videos) && row.videos.length > 0) ||
        (Array.isArray(row.audios) && row.audios.length > 0)
      );
    });
  }, [requestParams.input_materials]);

  return (
    <div className="w-full bg-background hover:border-border/100 shadow-sm rounded-xl p-4 sm:p-5 mb-5 transition-[border-color,box-shadow] duration-300">
      {/* Main Content Info */}
      <div className="flex items-start gap-2 mb-2">
        {/* Top Left Material Thumbnail */}
        {hasMaterials && (
          <div className="mt-1 w-[72px] flex-shrink-0">
            <HistoryMaterial data={requestParams.input_materials} />
          </div>
        )}

        {/* Prompt 内边距在 HistoryPrompt 内与悬停底同一层；meta 单独 px-2 py-1 与提示词横向对齐 */}
        <div className="relative flex-1 min-w-0 self-end flex flex-col gap-0.5">
          <div className="min-w-0">
            <HistoryPrompt
              prompt={
                requestParams.prompter?.prompt ||
                requestParams.double_prompter?.subject_prompt ||
                ''
              }
              inputMaterials={requestParams.input_materials}
            />
          </div>
          <div className="px-2 py-1 min-w-0">
            <HistoryMeta task={task} />
          </div>
        </div>
      </div>

      {/* Renders dynamic results below based on state */}
      <HistoryResultArea task={task} isListScrolling={isListScrolling} />
      <div className="flex justify-between items-center mt-3">
        <HistoryActions task={task} />
      </div>
    </div>
  );
};
