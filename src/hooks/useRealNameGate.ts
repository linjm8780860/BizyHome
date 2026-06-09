'use client';

import type { UserMetadata } from '@/store/userStore';
import { useUserStore } from '@/store/userStore';

export function getIsUnauthed(metadata: UserMetadata | null | undefined) {
  return !!metadata && metadata.auth !== 1;
}

export function useRealNameGate() {
  const metadata = useUserStore(state => state.metadata);
  const isUnauthed = getIsUnauthed(metadata);

  return {
    metadata,
    isUnauthed,
  };
}
