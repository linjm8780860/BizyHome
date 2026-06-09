'use client';

import Image from 'next/image';
import logIn from '@/assets/images/ic--twotone-log-in.svg';
import { useUiStore } from '@/store/uiStore';

export default function LoginTrigger() {
  const openLoginDialog = useUiStore(state => state.openLoginDialog);
  return (
    <div
      onClick={openLoginDialog}
      className="h-12 px-8 py-2 rounded-[30px] border border-slate-800 justify-center items-center gap-2 inline-flex cursor-pointer"
    >
      <div className="text-slate-300 text-sm leading-tight" style={{ whiteSpace: 'nowrap' }}>
        立即登录
      </div>
      <Image src={logIn} alt="" width={16} height={16} />
    </div>
  );
}
