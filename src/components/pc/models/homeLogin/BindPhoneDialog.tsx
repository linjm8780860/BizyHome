'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { X, Info } from 'lucide-react';
import logo from '@/assets/images/logo.png';
import loginBg from '@/assets/images/login-bg.png';
import headerVipLogo from '@/assets/images/coupon/headerVipLogo.svg';
import { Input } from '@/components/ui/input';
import { useUiStore } from '@/store/uiStore';
import { clientFetch } from '@/utils/clientFetch';
import { showErrorToast, showSuccessToast } from '@/utils/toast';
import { useUserStore } from '@/store/userStore';
import { vConfirm } from '@/components/vConfirm';
import { getProcessedImageUrl } from '@/utils/utils';
import SmsCodeButton from './SmsCodeButton';
import { useRouter } from 'next/navigation';

/**
 * 绑定手机号弹框组件
 */
export default function BindPhoneDialog() {
  const { bindPhoneDialogOpen, closeBindPhoneDialog } = useUiStore();
  const { fetchUserMetadata, metadata } = useUserStore();
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [canBind, setCanBind] = useState(false);
  const [migrationDialogOpen, setMigrationDialogOpen] = useState(false);
  const [migrationData, setMigrationData] = useState<any>(null);
  const [migrationCountdown, setMigrationCountdown] = useState(0);
  const migrationCountdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const router = useRouter();

  const clearMigrationCountdown = () => {
    if (migrationCountdownTimerRef.current) {
      clearInterval(migrationCountdownTimerRef.current);
      migrationCountdownTimerRef.current = null;
    }
    setMigrationCountdown(0);
  };

  useEffect(() => {
    return () => clearMigrationCountdown();
  }, []);

  useEffect(() => {
    if (!migrationDialogOpen) {
      clearMigrationCountdown();
      return;
    }

    let remaining = 5;
    setMigrationCountdown(remaining);
    migrationCountdownTimerRef.current = setInterval(() => {
      remaining -= 1;
      setMigrationCountdown(remaining);
      if (remaining <= 0) {
        clearMigrationCountdown();
      }
    }, 1000);

    return () => clearMigrationCountdown();
  }, [migrationDialogOpen]);
  // 判断是否是换绑（已有手机号绑定）
  const isChangeBind = metadata?.third_party_binds?.phone;

  // 判断是否强制绑定
  const isForceBind = !!(
    metadata &&
    metadata.third_party_binds &&
    metadata.third_party_binds.phone === false
  );

  // 拦截 ESC 键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isForceBind) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isForceBind]);

  // 处理关闭
  const handleClose = () => {
    if (isForceBind) return; // 强制绑定时不允许关闭
    closeBindPhoneDialog();
    // 清空表单
    setPhone('');
    setSmsCode('');

    // window.location.reload();
    router.refresh();
  };

  // 调试：监听弹框状态变化
  useEffect(() => {
    console.log('BindPhoneDialog 状态变化:', bindPhoneDialogOpen);
  }, [bindPhoneDialogOpen]);

  const handlePhoneChange = async (value: string) => {
    setPhone(value);

    setMigrationData(null);
    if (value.length == 11) {
      setCanBind(true);
    } else {
      setCanBind(false);
    }
  };
  // 绑定或迁移手机号
  const handleBindPhone = async (agree_to_migration: boolean = false) => {
    if (!phone) {
      showErrorToast('请输入手机号');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      showErrorToast('请输入正确的手机号');
      return;
    }
    if (!smsCode) {
      showErrorToast('请输入短信验证码');
      return;
    }

    setLoading(true);
    try {
      const endpoint = '/x/v1/user/migrate';
      const body: any = {
        phone,
        code: smsCode,
      };
      if (agree_to_migration) {
        body.agree_to_migration = true;
      }
      const response = await clientFetch(endpoint, {
        method: 'POST',
        body,
        skipShowErrorToast: true,
        skipErrorCodeHandler: true,
      });

      // 如果返回的数据中包含 user_id 且尚未同意迁移，则需要弹窗确认
      if (response?.data?.user_id && !agree_to_migration) {
        setMigrationData(response.data);
        setMigrationDialogOpen(true);
        return;
      }

      if (response && response.code === 20000) {
        showSuccessToast(agree_to_migration ? '迁移成功' : '绑定成功');
        // 刷新用户信息
        await fetchUserMetadata(true);
        // 关闭弹框
        closeBindPhoneDialog();
        // 清空表单
        setPhone('');
        setSmsCode('');
        setMigrationData(null);
        // 刷新页面
        router.refresh();
      } else {
        showErrorToast(response?.message || '操作失败');
      }
    } catch (error: any) {
      const payload = error.payload || {};
      if (payload?.data?.user_id && !agree_to_migration) {
        setMigrationData(payload.data);
        setMigrationDialogOpen(true);
      } else {
        console.error(agree_to_migration ? '迁移手机号失败:' : '绑定手机号失败:', error);
        showErrorToast(payload?.message || error?.message || '绑定失败，请重试');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCloseMigrationDialog = () => {
    setMigrationDialogOpen(false);
    clearMigrationCountdown();
    setPhone('');
    setSmsCode('');
    setMigrationData(null);
  };

  const handleMigrationConfirmClick = () => {
    if (migrationCountdown > 0) return;
    void showMigrationAssetConfirm();
  };

  const showMigrationAssetConfirm = async () => {
    const userName = migrationData?.user_name || '该账号';

    const confirmed = await vConfirm(
      <div className="space-y-2">
        <p>转绑后，该手机号将从原账号「{userName}」解绑，并绑定至当前账号。</p>
        <p className="text-[#ff4d4f]">
          若原账号仅绑定此手机号作为唯一登录方式，转绑后将无法继续登录，账号内的金币、银币等资产也将无法继续使用。
        </p>
        <p>此操作不可撤销，是否确认继续转绑？</p>
      </div>,
      {
        confirmText: '确认转绑',
        cancelText: '再想想',
        className: 'z-[120]',
        overlayClassName: 'z-[119]',
        confirmCountdownSeconds: 5,
      }
    );

    if (confirmed) {
      setMigrationDialogOpen(false);
      handleBindPhone(true);
    }
  };

  if (!bindPhoneDialogOpen) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* 遮罩层（可点击关闭） */}
      <div
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm ${isForceBind ? '' : 'cursor-pointer'}`}
        onClick={isForceBind ? undefined : handleClose}
        aria-hidden
      />

      {/* 内容容器 */}
      <div className="fixed left-1/2 top-1/2 w-full translate-x-[-50%] translate-y-[-50%] pointer-events-none">
        <div
          className="mx-auto w-[660px] max-w-[92vw] border border-slate-800 bg-slate-950 p-0 sm:rounded-2xl shadow-lg relative pointer-events-auto"
          onClick={e => e.stopPropagation()}
        >
          {/* 关闭按钮 */}
          {!isForceBind && (
            <button
              onClick={handleClose}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-800/80 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <div className="flex">
            {/* 左侧视觉区 */}
            <div className="hidden md:block md:w-5/12 shrink-0 bg-gradient-to-b from-slate-900 to-slate-950 relative rounded-l-2xl overflow-hidden">
              <div
                className="absolute inset-0 opacity-60"
                style={{
                  background:
                    'radial-gradient(80% 60% at 0% 0%, rgba(88,28,135,0.35) 0%, rgba(2,6,23,0) 60%), radial-gradient(70% 60% at 100% 100%, rgba(59,130,246,0.35) 0%, rgba(2,6,23,0) 60%)',
                }}
              />
              <Image
                src={loginBg}
                alt="BizyAir"
                width={100}
                height={100}
                className="absolute inset-0 h-full w-[auto] object-cover"
              />
              <div className="relative h-full p-8 flex items-center justify-end">
                <div className="flex items-center pt-16">
                  <Image src={logo} alt="BizyAir" width={142} height={42} />
                </div>
              </div>
            </div>
            {/* 右侧内容区 */}
            <div className="w-full md:w-7/12 p-8 md:p-10 relative h-[512px]">
              <div className="text-white text-2xl font-semibold mb-3">绑定手机号</div>
              <div className="mb-5 flex items-start gap-2 rounded-lg border border-[#FCB000]/35 bg-[#FCB000]/10 px-3 py-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FCB000]" />
                <p className="text-xs leading-[20px] text-[#FCB000]/95">
                  根据《网络安全法》及相关规定，使用信息发布等服务需验证真实身份。手机号仅用于安全验证和账号保护，我们不会将其用于营销或提供给第三方。
                </p>
              </div>
              <div className="space-y-4">
                {/* 手机号 */}
                <div>
                  <Input
                    type="tel"
                    placeholder="您的手机号"
                    value={phone}
                    maxLength={11}
                    onChange={e => handlePhoneChange(e.target.value)}
                    className="h-12 rounded-xl bg-slate-900/70 border-slate-800 focus:ring-2 focus:ring-violet-600 px-4 text-slate-200 placeholder:text-slate-500"
                  />
                </div>

                {/* 短信验证码 + 获取按钮 */}
                <div className="flex gap-3">
                  <Input
                    type="text"
                    placeholder="短信验证码"
                    value={smsCode}
                    onChange={e => setSmsCode(e.target.value)}
                    className="flex-1 h-12 rounded-xl bg-slate-900/70 border-slate-800 focus:ring-2 focus:ring-violet-600 px-4 text-slate-200 placeholder:text-slate-500"
                  />
                  <div className="relative">
                    <SmsCodeButton
                      phone={phone}
                      disabled={!canBind}
                      captchaElementId="bind-phone-captcha-element"
                      captchaButtonId="bind-phone-captcha-button"
                      scene={isChangeBind ? 'migrate' : undefined}
                    />
                  </div>
                </div>

                {/* 绑定按钮 */}
                <div className="pt-16">
                  <button
                    onClick={() => handleBindPhone(false)}
                    disabled={loading}
                    className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? '绑定中...' : '确认绑定'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 阿里云验证码容器与隐藏触发按钮（用于兜底触发） */}
          <div
            id="bind-phone-captcha-element"
            className="absolute w-0 h-0 overflow-hidden"
            aria-hidden
          />
          <button
            id="bind-phone-captcha-button"
            type="button"
            className="hidden"
            aria-label="触发验证码"
          ></button>
        </div>
      </div>

      {/* 覆盖阿里云验证码遮罩层 z-index */}
      <style jsx global>{`
        body #aliyunCaptcha-mask {
          z-index: 10;
        }
      `}</style>

      {/* 迁移确认弹窗 */}
      {migrationDialogOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-[503px] h-[430px] bg-[#0F172A] rounded-2xl pt-[26px] pb-[26px] px-[28px] flex flex-col items-center">
            <div className="w-[447px] flex flex-col items-center">
              {/* Close Button Row */}
              <div className="w-full flex justify-end pb-[15px]">
                <button
                  onClick={handleCloseMigrationDialog}
                  className="w-[20px] h-[20px] text-slate-400 hover:text-white flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Title */}
              <div className="mt-[28px] w-full text-[16px] text-[#f1f5f9] font-normal leading-[20px]">
                此手机号已被绑定到以下账号，是否需要迁移到当前账号？
              </div>

              {/* User Info Card */}
              <div className="w-[447px] h-[76px] mt-[16px] rounded-[8px] border border-[#334155] bg-[#1e293b] flex items-center px-[16px] py-[12px]">
                <div className="relative w-[46px] h-[46px] shrink-0">
                  <Image
                    src={getProcessedImageUrl(
                      isValidAvatarUrl(migrationData?.avatar)
                        ? migrationData.avatar
                        : 'https://storage.bizyair.cn/web/YDP6ZVq41yj9HCn4oQklNps7gkYXmYtF.webp',
                      'avatar'
                    )}
                    alt="avatar"
                    width={46}
                    height={46}
                    className="w-full h-full rounded-full object-cover"
                    unoptimized
                  />
                  {migrationData?.level &&
                    (migrationData.level === 10 || migrationData.level === 20) && (
                      <Image
                        src={headerVipLogo}
                        width={16}
                        height={16}
                        className="absolute z-10"
                        style={{ top: 29, left: 35 }}
                        alt="VIP"
                      />
                    )}
                </div>
                <div className="flex flex-col justify-center ml-[16px]">
                  {/* Name and Level Row */}
                  <div className="flex items-center h-[22px]">
                    <div className="text-[#f1f5f9] text-[14px] leading-[22px] font-normal max-w-[159px] truncate">
                      {migrationData?.user_name || 'User'}
                    </div>
                    {/* Level Tag */}
                    {migrationData?.user_level_str && (
                      <div className="ml-[8px] h-[20px] rounded-[4px] bg-[#94A3B8]/20 flex items-center px-[4px]">
                        <div className="text-[#FCB000] text-[10px] leading-normal font-normal">
                          {migrationData.user_level_str}
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Balances Row */}
                  <div className="flex items-center h-[22px] mt-[8px]">
                    <div className="h-[22px] rounded-[4px] bg-[#334155]/60 flex items-center justify-center px-2">
                      <div className="text-[10px] font-semibold leading-[14px] bg-gradient-to-r from-[#FFDE00] to-[#DA933A] bg-clip-text text-transparent">
                        金币余额：{migrationData?.charge_balance || '0'}
                      </div>
                    </div>
                    <div className="h-[22px] rounded-[4px] bg-[#334155]/60 flex items-center justify-center px-2 ml-[8px]">
                      <div className="text-[#B8CDDD] text-[10px] font-semibold leading-[14px]">
                        银币余额：{migrationData?.gift_balance || '0'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Warning Box */}
              <div className="w-[447px] h-[89px] rounded-[4px] bg-[#0F172A] flex items-start pt-[10px] pb-[10px] mt-[24px]">
                <div className="w-[24px] h-[24px] flex items-center justify-center shrink-0">
                  <Info className="w-[16px] h-[16px] text-[#ff4d4f]" />
                </div>
                <div className="w-[423px] flex flex-col text-[14px] leading-[23px] font-normal">
                  <span className="text-[#f1f5f9]">
                    迁移后：该手机号将从原用户转绑到当前用户下。
                  </span>
                  <span className="text-[#ff4d4f]">
                    (如果原用户仅有一种登录方式并且被转绑，此行为会导致原用户无法登录，请悉知。)
                  </span>
                </div>
              </div>

              {/* Buttons */}
              <div className="w-[447px] h-[81px] flex flex-col justify-end mt-[24px]">
                <div className="w-full h-[52px] pt-[12px] flex justify-between items-center">
                  <button
                    onClick={handleMigrationConfirmClick}
                    disabled={migrationCountdown > 0}
                    className="w-[219.5px] h-[40px] bg-[#6e29f6] hover:bg-[#5D22D1] text-white text-[14px] font-normal rounded-[7.7px] flex items-center justify-center transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {migrationCountdown > 0 ? `确认并转绑 (${migrationCountdown}s)` : '确认并转绑'}
                  </button>
                  <button
                    onClick={handleCloseMigrationDialog}
                    className="w-[219.5px] h-[40px] border-[1.1px] border-[#334155] hover:bg-slate-800 text-[#cbd5e1] text-[14px] font-medium rounded-[6.6px] flex items-center justify-center transition-colors"
                  >
                    取消
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 安全过滤头像URL，防止 XSS 和恶意协议
const isValidAvatarUrl = (url?: string): boolean => {
  const isHttp = !!url && /^https?:\/\//i.test(url);
  const isUnsafe = !!url && (url.includes('javascript:') || url.includes('data:'));
  return isHttp && !isUnsafe;
};
