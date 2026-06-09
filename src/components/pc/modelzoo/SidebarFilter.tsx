import React from 'react';
import { BrushCleaning, Circle, CheckCircle } from 'lucide-react';
import { CategoryStat } from '@/services/modelzooService';

interface SidebarFilterProps {
  categories: CategoryStat[];
  selected: string[];
  onSelect: (categories: string[]) => void;
}

export default function SidebarFilter({ categories, selected, onSelect }: SidebarFilterProps) {
  const toggleSelect = (catName: string) => {
    if (selected.includes(catName)) {
      onSelect(selected.filter(c => c !== catName));
    } else {
      onSelect([...selected, catName]);
    }
  };

  const clearAll = () => {
    onSelect([]);
  };

  return (
    <div className="w-[300px] h-full min-w-0 box-border flex flex-col flex-nowrap justify-start items-center overflow-x-hidden">
      <div className="w-full min-w-0 h-full rounded-lg border-[rgba(30,41,59,1)] border-solid border box-border shadow-md bg-[rgba(2,_6,_23,_1)] flex flex-col flex-nowrap justify-start items-start overflow-hidden">
        <div className="w-full min-w-0 flex-1 min-h-0 flex flex-col justify-start items-center">
          <div className="w-full min-w-0 h-[56px] box-border bg-[rgba(2,_6,_23,_1)] flex flex-col flex-nowrap justify-start items-start pt-[16px] pr-[8px] pb-[16px] pl-[12px]">
            <div className="w-full min-w-0 h-[24px] box-border flex flex-row flex-nowrap justify-start items-center">
              <div className="w-[216px] font-['PingFang_SC'] text-[14px] whitespace-nowrap text-[rgba(241,245,249,1)] leading-[19.60px] font-semibold flex-shrink-0">
                筛选
              </div>
              <div
                className="w-[24px] h-[24px] overflow-hidden rounded-[8px] box-border bg-[rgba(2,_6,_23,_1)] hover:bg-[rgba(30,41,59,1)] flex flex-row flex-nowrap justify-center items-center ml-[auto] cursor-pointer"
                onClick={clearAll}
              >
                <BrushCleaning size={12} color="rgba(241,245,249,1)" />
              </div>
            </div>
          </div>

          <div className="w-full min-w-0 flex-1 min-h-0 overflow-x-hidden overflow-y-auto box-border bg-[rgba(2,_6,_23,_1)] flex flex-col flex-nowrap justify-start items-start pr-[8px] pb-[8px] pl-[8px]">
            <div className="w-full min-w-0 flex flex-col justify-start items-center">
              {categories.map(cat => {
                const isSelected = selected.includes(cat.category);
                return (
                  <div
                    key={cat.category}
                    className="w-full min-w-0 h-[32px] box-border flex flex-row flex-nowrap justify-between items-center pr-[4px] pl-[4px] mt-[4px] cursor-pointer hover:bg-[rgba(15,23,42,1)] rounded"
                    onClick={() => toggleSelect(cat.category)}
                  >
                    <div className="min-w-0 flex-1 h-[16px] flex justify-start items-center">
                      <div className="min-w-0 flex flex-row flex-nowrap justify-start items-center">
                        {isSelected ? (
                          <CheckCircle
                            size={16}
                            color="rgba(110,41,246,1)"
                            className="flex-shrink-0"
                          />
                        ) : (
                          <Circle size={16} color="rgba(148,163,184,1)" className="flex-shrink-0" />
                        )}
                        <div className="ml-[8px] min-w-0 font-['SF_Pro'] text-[14px] truncate text-[rgba(241,245,249,1)] leading-[normal] font-[590]">
                          {cat.category}
                        </div>
                      </div>
                    </div>
                    <div className="h-[13px] shrink-0 px-[6px] rounded-[99px] box-border bg-[rgba(110,_41,_246,_0.2)] ml-[8px] flex justify-center items-center">
                      <div className="font-['PingFang_SC'] text-[12px] whitespace-nowrap text-[rgba(230,217,255,1)] leading-[11.20px] font-normal">
                        {cat.api_count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
