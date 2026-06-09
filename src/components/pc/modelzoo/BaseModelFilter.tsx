import React from 'react';

interface BaseModelFilterProps {
  baseModels: string[];
  selected?: string;
  onSelect: (model: string | undefined) => void;
}

export default function BaseModelFilter({ baseModels, selected, onSelect }: BaseModelFilterProps) {
  return (
    <div className="w-full box-border flex flex-col flex-nowrap justify-start items-start">
      <div className="w-full rounded-[8px] box-border flex flex-row flex-wrap justify-start items-start pt-[12px] pr-[24px] pb-[8px]">
        <div className="flex flex-row flex-wrap justify-start items-center gap-y-2">
          <div className="h-[29px] rounded-[4px] box-border flex justify-center items-center mr-[10px]">
            <div className="font-['SF_Pro'] text-[16px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[normal] font-normal [text-shadow:0px_2px_4px_rgba(0,0,0,0.08)] flex-shrink-0">
              模型分类：
            </div>
          </div>

          {baseModels.map(model => (
            <div
              key={model}
              className={`h-[29px] px-3 rounded-[4px] border-[rgba(51,65,85,1)] border-solid border-[0.50px] box-border mr-[10px] flex justify-center items-center cursor-pointer transition-colors ${
                selected === model
                  ? 'bg-[rgba(110,41,246,0.4)] border-[rgba(110,41,246,0.5)]'
                  : 'bg-[rgba(30,41,59,1)] hover:bg-[rgba(51,65,85,1)]'
              }`}
              onClick={() => onSelect(selected === model ? undefined : model)}
            >
              <div className="font-['SF_Pro'] text-[16px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[normal] font-normal [text-shadow:0px_2px_4px_rgba(0,0,0,0.08)] flex-shrink-0">
                {model}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
