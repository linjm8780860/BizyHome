'use client';
import React from 'react';
import { useRealNameGate } from '@/hooks/useRealNameGate';
import {
  FileText,
  Clock4,
  Unplug,
  Layers,
  CheckSquare,
  UserRoundCheck,
  ReceiptJapaneseYen,
  Ticket,
  Gift,
  LogOut,
} from 'lucide-react';

// 定义模态框内容类型
export type ModalContentType =
  | 'userInfo'
  | 'wallet'
  | 'topupHistory'
  | 'billHistory'
  | 'apiKey'
  | 'topup'
  | 'thirdPartyAuth'
  | 'exclusiveInstance'
  | 'couponCenter'
  | 'authentication'
  | 'invoice'
  | 'claimCoupons'
  | 'giftCode'
  | 'logout';

interface ProfileButtonsProps {
  onButtonClick: (type: ModalContentType) => void;
}

const ProfileButtons: React.FC<ProfileButtonsProps> = ({ onButtonClick }) => {
  const { isUnauthed } = useRealNameGate();
  const alwaysEnabledTypes: ModalContentType[] = ['authentication', 'logout'];

  const isButtonDisabled = (type: ModalContentType) => {
    return isUnauthed && !alwaysEnabledTypes.includes(type);
  };

  const handleButtonClick = (type: ModalContentType) => {
    if (isButtonDisabled(type)) {
      return;
    }
    onButtonClick(type);
  };

  const getButtonClassName = (type: ModalContentType, baseClassName: string) => {
    return `${baseClassName} ${isButtonDisabled(type) ? 'opacity-50 cursor-not-allowed hover:bg-transparent' : ''}`;
  };

  const element = (
    <div className="mt-2 mx-2 mb-4">
      <div className="grid grid-cols-2 gap-2.5 mb-2.5 p-3 rounded-lg border border-slate-700">
        {/* 消费账单 */}
        <button
          disabled={isButtonDisabled('billHistory')}
          onClick={() => handleButtonClick('billHistory')}
          className={getButtonClassName(
            'billHistory',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <FileText className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">消费账单</span>
          </div>
        </button>

        {/* 订单明细 */}
        <button
          disabled={isButtonDisabled('topupHistory')}
          onClick={() => handleButtonClick('topupHistory')}
          className={getButtonClassName(
            'topupHistory',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <Clock4 className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">订单明细</span>
          </div>
        </button>

        {/* API密钥 */}
        <button
          disabled={isButtonDisabled('apiKey')}
          onClick={() => handleButtonClick('apiKey')}
          className={getButtonClassName(
            'apiKey',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <Unplug className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">API 密钥</span>
          </div>
        </button>

        {/* 专属实例 */}
        <button
          disabled={isButtonDisabled('exclusiveInstance')}
          onClick={() => handleButtonClick('exclusiveInstance')}
          className={getButtonClassName(
            'exclusiveInstance',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <Layers className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">专属实例</span>
          </div>
        </button>

        {/* 三方账号 */}
        <button
          disabled={isButtonDisabled('thirdPartyAuth')}
          onClick={() => handleButtonClick('thirdPartyAuth')}
          className={getButtonClassName(
            'thirdPartyAuth',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <CheckSquare className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">三方账号</span>
          </div>
        </button>

        {/* 实名认证 */}
        <button
          disabled={isButtonDisabled('authentication')}
          onClick={() => handleButtonClick('authentication')}
          className={getButtonClassName(
            'authentication',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <UserRoundCheck
              className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0"
              strokeWidth={1.8}
            />
            <span className="text-sm text-[#f1f5f9]">实名认证</span>
          </div>
        </button>

        {/* 发票开具 */}
        <button
          disabled={isButtonDisabled('invoice')}
          onClick={() => handleButtonClick('invoice')}
          className={getButtonClassName(
            'invoice',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <ReceiptJapaneseYen
              className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0"
              strokeWidth={1.8}
            />
            <span className="text-sm text-[#f1f5f9]">发票开具</span>
          </div>
        </button>

        {/* 领券中心 */}
        <button
          disabled={isButtonDisabled('claimCoupons')}
          onClick={() => handleButtonClick('claimCoupons')}
          className={getButtonClassName(
            'claimCoupons',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <Ticket className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">领券中心</span>
          </div>
        </button>

        {/* 兑换码 */}
        <button
          disabled={isButtonDisabled('giftCode')}
          onClick={() => handleButtonClick('giftCode')}
          className={getButtonClassName(
            'giftCode',
            'flex items-center justify-center h-[40px] rounded-lg bg-transparent hover:bg-slate-800 transition-colors text-[#f1f5f9]'
          )}
        >
          <div className="w-[82px] flex items-center justify-start shrink-0">
            <Gift className="w-3.5 h-3.5 mr-2.5 text-[#f1f5f9] shrink-0" strokeWidth={1.8} />
            <span className="text-sm text-[#f1f5f9]">兑换码</span>
          </div>
        </button>

        {/* 空格占位，保持排版工整 */}
        <div className="h-[40px]"></div>
      </div>

      {/* 退出登录 - 独占底部一行 */}
      <button
        disabled={isButtonDisabled('logout')}
        onClick={() => handleButtonClick('logout')}
        className={getButtonClassName(
          'logout',
          'w-full mt-3 h-[48px] rounded-lg border border-slate-700 hover:bg-slate-800/80 transition-colors flex items-center justify-center text-slate-200'
        )}
      >
        <LogOut className="w-4 h-4 mr-2 text-slate-400 shrink-0" strokeWidth={1.8} />
        <span className="text-sm font-medium">退出登录</span>
      </button>
    </div>
  );

  return element;
};

export default ProfileButtons;
