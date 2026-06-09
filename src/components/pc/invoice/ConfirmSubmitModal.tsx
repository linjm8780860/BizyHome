'use client';

import React from 'react';
import { X } from 'lucide-react';
import type { FapiaoTitle } from '@/types/invoice';

interface ConfirmSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: FapiaoTitle | null;
  amount: number; // 分
  loading?: boolean;
}

export default function ConfirmSubmitModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
}: ConfirmSubmitModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose}
    >
      <div
        className="w-[601px] overflow-hidden rounded-[16px] box-border bg-[rgba(30,_41,_59,_1)] flex flex-col pt-[40px] px-[35px] pb-[40px]"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex flex-col justify-start items-center">
          <div className="w-full flex justify-between items-center pr-[4px]">
            <div className="font-['Poppins'] text-[20px] text-[rgba(241,245,249,1)] font-semibold">
              确认开票
            </div>
            <X
              className="w-5 h-5 text-slate-400 cursor-pointer hover:text-white"
              onClick={onClose}
            />
          </div>

          <div className="w-full mt-[40px] mb-[20px]">
            <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] leading-[27px] font-normal text-left">
              请确认发票信息填写无误。信息一经提交将用于开票，如填写错误，可能导致发票无法使用。
            </div>
          </div>

          <div className="w-full flex justify-end items-center mt-[20px]">
            <button
              onClick={onClose}
              className="w-[88px] h-[36px] rounded-[6px] border-[rgba(51,65,85,1)] border border-solid box-border flex justify-center items-center cursor-pointer hover:bg-slate-800 transition-colors"
            >
              <div className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] font-medium">
                再次核对
              </div>
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className="w-[100px] h-[36px] rounded-[8px] bg-[rgba(110,_41,_246,_1)] flex justify-center items-center ml-[12px] cursor-pointer hover:bg-[#8349fa] transition-colors disabled:opacity-50"
            >
              <div className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
                {loading ? '...' : '确认提交'}
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
