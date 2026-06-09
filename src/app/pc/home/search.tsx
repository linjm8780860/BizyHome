'use client';

import { Input } from '@/components/ui/input';
import { Search as SearchIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useRef } from 'react';

export default function Search() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const handleSearch = async () => {
    const value = inputRef.current?.value || keyword;
    router.push(`/search?keyword=${value}`);
  };
  return (
    <div className="w-[600px] mx-auto pt-9 mb-12 flex items-center gap-2">
      <Input
        ref={inputRef}
        type="text"
        placeholder="搜索AI应用、工作流、模型、MCP"
        className="flex-1 pl-6 pr-2 rounded-full h-[50px] bg-slate-900 focus:border-slate-400 focus:placeholder:text-transparent transition-all placeholder:text-[#CBD5E1]"
        value={keyword}
        onChange={e => setKeyword(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSearch();
          }
        }}
      />
      <button
        onClick={handleSearch}
        className="w-10 h-10 rounded-full bg-[#6E29F6] flex items-center justify-center"
      >
        <SearchIcon className="w-[24px] h-[24px]" />
      </button>
    </div>
  );
}
