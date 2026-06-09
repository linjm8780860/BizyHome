'use client';

import React from 'react';
import { usePlaygroundStore } from '../store/playgroundStore';
import { ModelSelector } from '../widgets/ModelSelector';
import { PromptOptimizerWidget } from '../widgets/prompter/PromptOptimizerWidget';
import {
  TypeSelector,
  LayoutSelector,
  ResolutionSelector,
  SizeCustomizerSelector,
  OutputNumSelector,
  VideoDurationSelector,
  EnumFieldSelectors,
  SwitchFieldSelectors,
  RefSelector,
  AdditionalSettingsSelector,
} from './toolbar';

export const PlaygroundToolbar: React.FC<{ isMini: boolean }> = ({ isMini }) => {
  const { schema } = usePlaygroundStore();

  if (!schema || isMini) return null;

  return (
    <>
      <TypeSelector />
      <ModelSelector />
      <LayoutSelector />
      <ResolutionSelector />
      <SizeCustomizerSelector />
      <OutputNumSelector />
      <VideoDurationSelector />
      <EnumFieldSelectors />
      <SwitchFieldSelectors />
      <AdditionalSettingsSelector />
      <PromptOptimizerWidget />
      <RefSelector />
    </>
  );
};
