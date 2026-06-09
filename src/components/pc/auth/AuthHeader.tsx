'use client';

import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AuthHeaderProps {
  title: string;
  onBack?: () => void;
  showBack?: boolean;
}

export default function AuthHeader({ title, onBack, showBack = true }: AuthHeaderProps) {
  return (
    <header className="flex items-center gap-3 mb-4">
      {showBack && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="w-8 h-8 rounded-full hover:bg-slate-800 transition-all flex items-center justify-center p-0"
        >
          <ChevronLeft className="w-5 h-5 text-slate-400" />
        </Button>
      )}
      <h1 className="text-xl font-semibold text-slate-200 font-pingfang tracking-wide">{title}</h1>
    </header>
  );
}
