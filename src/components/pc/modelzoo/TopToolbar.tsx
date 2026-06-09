import React from 'react';
import { LayoutGrid, List } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TopToolbarProps {
  layoutType: 'list' | 'grid';
  setLayoutType: (type: 'list' | 'grid') => void;
  sort: 'recently_add' | 'recommend';
  setSort: (sort: 'recently_add' | 'recommend') => void;
}

export default function TopToolbar({ layoutType, setLayoutType, sort, setSort }: TopToolbarProps) {
  return (
    <div className="relative box-border flex h-[36px] w-full flex-row flex-nowrap items-center justify-start">
      <div className="box-border flex h-[36px] w-[68px] flex-row flex-nowrap items-center justify-start rounded-[8px] bg-[rgba(15,_23,_42,_1)] px-[4px]">
        <div className="box-border flex h-[28px] w-[60px] flex-row flex-nowrap items-center justify-start">
          <div
            className={`flex h-[28px] w-[28px] cursor-pointer flex-row flex-nowrap items-center justify-center rounded-[8px] transition-colors ${layoutType === 'list' ? 'bg-[rgba(51,65,85,1)]' : 'bg-transparent hover:bg-[rgba(30,41,59,1)]'}`}
            onClick={() => setLayoutType('list')}
          >
            <List size={16} color="rgba(241,245,249,1)" />
          </div>
          <div
            className={`ml-[4px] flex h-[28px] w-[28px] cursor-pointer flex-row flex-nowrap items-center justify-center rounded-[8px] transition-colors ${layoutType === 'grid' ? 'bg-[rgba(51,65,85,1)]' : 'bg-transparent hover:bg-[rgba(30,41,59,1)]'}`}
            onClick={() => setLayoutType('grid')}
          >
            <LayoutGrid size={16} color="rgba(241,245,249,1)" />
          </div>
        </div>
      </div>

      <div className="min-w-0 flex-1" />

      <div className="w-[100px] shrink-0">
        <Select value={sort} onValueChange={v => setSort(v as 'recently_add' | 'recommend')}>
          <SelectTrigger className="h-[36px] w-full rounded-[8px] border-none bg-[rgba(15,_23,_42,_1)] px-[12px] font-['Inter'] text-[14px] text-[rgba(241,245,249,1)] focus:ring-0">
            <SelectValue placeholder="最近添加" />
          </SelectTrigger>
          <SelectContent className="border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,1)] text-white">
            <SelectItem
              value="recently_add"
              className="cursor-pointer focus:bg-[#334156] focus:text-white data-[highlighted]:bg-[#334156] data-[highlighted]:text-white"
            >
              最近添加
            </SelectItem>
            <SelectItem
              value="recommend"
              className="cursor-pointer focus:bg-[#334156] focus:text-white data-[highlighted]:bg-[#334156] data-[highlighted]:text-white"
            >
              推荐
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
