'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useUserStore } from '@/store/userStore';
import { useAuthFlowStore } from '@/store/authFlowStore';
import Cookies from 'js-cookie';
import * as authService from '@/services/authService';
import type { IndividualAuthInfo, OrgAuthInfo } from '@/types/auth';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { getIdTypeLabel } from '@/constants/individualIdTypes';
import ConfirmAbandonDialog from './ConfirmAbandonDialog';
import { useUiStore } from '@/store/uiStore';

// Assets
import individualAuthIcon from '@/assets/images/auth/individual_auth.svg';
import orgAuthIcon from '@/assets/images/auth/org_auth.svg';
import gift from '@/assets/images/auth/gift.png';

interface AuthDashboardProps {
  onStartIndividual: (operationType?: 1 | 2, currentInfo?: IndividualAuthInfo) => void;
  onStartEnterprise: (operationType?: 4 | 5 | 6, currentInfo?: OrgAuthInfo) => void;
  onContinueIndividual: (info: IndividualAuthInfo) => void;
  onContinueEnterprise: (info: OrgAuthInfo) => void;
}

export default function AuthDashboard({
  onStartIndividual,
  onStartEnterprise,
  onContinueIndividual,
  onContinueEnterprise,
}: AuthDashboardProps) {
  const { metadata, fetchUserMetadata, isLoading: metadataLoading } = useUserStore();
  const { setIndividualAuthInfo, setOrgAuthInfo, resetFlow } = useAuthFlowStore();
  const { openLoginDialog } = useUiStore();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [individualInfo, setIndividualInfo] = useState<IndividualAuthInfo | null>(null);
  const [orgInfo, setOrgInfo] = useState<OrgAuthInfo | null>(null);
  const [showAbandon, setShowAbandon] = useState(false);
  const [abandonType, setAbandonType] = useState<'individual' | 'org'>('individual');
  const [abandoning, setAbandoning] = useState(false);

  const auth = metadata?.auth ?? 0;
  const authType = metadata?.auth_type ?? 0;

  useEffect(() => {
    if (authType !== 0) {
      loadAuthDetail();
    }
  }, [auth, authType]);

  async function loadAuthDetail() {
    setLoading(true);
    setIndividualInfo(null);
    setOrgInfo(null);
    try {
      if (authType === 1) {
        const info = await authService.getIndividualAuthInfo();
        setIndividualInfo(info);
        setIndividualAuthInfo(info);
      } else if (authType === 2) {
        const info = await authService.getOrgAuthInfo();
        setOrgInfo(info);
        setOrgAuthInfo(info);
      }
    } catch (e: any) {
      // 记录日志但不弹窗报错，因为 404 可能只是记录尚未由于首次提交而生成
      console.warn('Sync auth detail failed:', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAbandon() {
    setAbandoning(true);
    try {
      if (abandonType === 'individual') {
        await authService.abandonIndividualAuth();
      } else {
        await authService.abandonOrgAuth();
      }
      toast({
        title: '已撤销认证流程',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 3000,
      });
      setShowAbandon(false);
      await fetchUserMetadata(true);
      resetFlow(); // 彻底清理本地草稿和状态
      await loadAuthDetail();
    } catch (e: any) {
      console.warn('Failed to abandon auth:', e);
    } finally {
      setAbandoning(false);
    }
  }

  return (
    <div className="relative w-[864px] ml-1 py-6 space-y-6 font-pingfang">
      {/* ===== 公共头部：静态内容，不受 loading 影响 ===== */}
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-semibold text-[#E2E8F0] leading-6">实名认证</h2>
      </div>
      <div className="space-y-3">
        <div className="relative w-full h-[87px] rounded-lg overflow-hidden flex flex-col justify-center px-8">
          <Image src={gift} alt="Gift Banner" fill className="object-fill" unoptimized />
        </div>
        <div className="relative z-10 space-y-1 bg-[#6E29F64D] p-3 rounded-lg">
          <p className="text-[14px] font-semibold text-white/90">奖励发放限制：</p>
          <div className="text-[14px] text-white space-y-0.5 leading-relaxed">
            <p>1. 只有首次认证成功才会发放奖励</p>
            <p>2. 不同账号使用相同证件完成认证，只会发放一次奖励</p>
          </div>
        </div>
      </div>
      <div className="w-[864px] h-[84px] bg-[#0F172A] rounded-lg px-[12px] flex items-center">
        <p className="text-[14px] text-[#E2E8F0] leading-[1.6]">
          实名认证分为个人认证和企业认证。
          <br />
          开具发票、参与推广计划需要依赖实名认证。
        </p>
      </div>

      {/* ===== 动态内容区：loading 只覆盖此区域 ===== */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-50 bg-[#0B0F1A]/70 backdrop-blur-[2px] flex items-center justify-center rounded-2xl">
            <Loader2 className="w-10 h-10 animate-spin text-[#6E29F6]" />
          </div>
        )}

        {(metadataLoading && !metadata) || (loading && !individualInfo && !orgInfo) ? (
          /* 首次加载或关键元数据加载中，且没有旧数据展示时，显示占位高度 */
          <div className="w-full h-[240px] flex items-center justify-center">
            {/* 这里不需要单独写 Loader，外层统一处理 */}
          </div>
        ) : authType === 0 ? (
          <UnauthenticatedCards
            onStartIndividual={operationType => {
              const token = Cookies.get('auth_token');
              if (metadataLoading || !metadata || !token) return openLoginDialog();
              onStartIndividual(operationType);
            }}
            onStartEnterprise={operationType => {
              const token = Cookies.get('auth_token');
              if (metadataLoading || !metadata || !token) return openLoginDialog();
              onStartEnterprise(operationType);
            }}
          />
        ) : (
          <AuthStatusCard
            auth={auth}
            authType={authType}
            individualInfo={individualInfo}
            orgInfo={orgInfo}
            onStartIndividual={onStartIndividual}
            onStartEnterprise={onStartEnterprise}
            onContinueIndividual={onContinueIndividual}
            onContinueEnterprise={onContinueEnterprise}
            onRequestAbandon={type => {
              setAbandonType(type);
              setShowAbandon(true);
            }}
          />
        )}
      </div>

      <ConfirmAbandonDialog
        open={showAbandon}
        onOpenChange={setShowAbandon}
        type={abandonType}
        loading={abandoning}
        onConfirm={handleAbandon}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  未认证：两张选择卡片                                                 */
/* ------------------------------------------------------------------ */

function UnauthenticatedCards({
  onStartIndividual,
  onStartEnterprise,
}: {
  onStartIndividual: (operationType: 1) => void;
  onStartEnterprise: (operationType: 4) => void;
}) {
  return (
    <div className="flex flex-wrap gap-6 font-pingfang animate-in fade-in duration-500">
      {/* Individual Card */}
      <div
        className="w-[420px] h-[112px] bg-[#0F172A] rounded-lg px-6 flex items-center justify-between hover:border-[#6E29F6]/50 transition-all cursor-pointer group border border-transparent"
        onClick={() => onStartIndividual(1)}
      >
        <div className="flex items-center gap-5">
          <div className="w-12 h-12 rounded bg-[#334155]/20 flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden relative">
            <Image
              src={individualAuthIcon}
              alt="Individual Auth"
              width={48}
              height={48}
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-[18px] font-medium text-[#F2F2F2] leading-none">
              个人实名认证
            </span>
            <span className="text-[12px] text-[#94A3B8] leading-none">适用于个人用户</span>
          </div>
        </div>
        <Button
          size="sm"
          className="bg-[#6E29F6] hover:bg-[#5D22D1] text-[12px] font-semibold h-7 rounded-full px-4 text-[#F1F5F9]"
        >
          立即认证
        </Button>
      </div>

      {/* Org Card */}
      <div
        className="w-[420px] h-[112px] bg-[#0F172A] rounded-lg px-6 flex items-center justify-between hover:border-[#6E29F6]/50 transition-all cursor-pointer group border border-transparent"
        onClick={() => onStartEnterprise(4)}
      >
        <div className="flex items-center gap-5">
          <div className="w-12 h-12 rounded bg-[#334155] flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden relative">
            <Image
              src={orgAuthIcon}
              alt="Org Auth"
              width={48}
              height={48}
              className="object-contain"
            />
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-[18px] font-medium text-[#F2F2F2] leading-none">
              企业实名认证
            </span>
            <span className="text-[12px] text-[#94A3B8] leading-none text-nowrap">
              适用于企业、个体工商户、组织机构
            </span>
          </div>
        </div>
        <Button
          size="sm"
          className="bg-[#6E29F6] hover:bg-[#5D22D1] text-[12px] font-semibold h-7 rounded-full px-4 text-[#F1F5F9]"
        >
          立即认证
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  已认证 / 认证中 / 认证失败：状态卡片                                   */
/* ------------------------------------------------------------------ */

interface AuthStatusCardProps {
  auth: number;
  authType: number;
  individualInfo: IndividualAuthInfo | null;
  orgInfo: OrgAuthInfo | null;
  onStartIndividual: (operationType?: 1 | 2, currentInfo?: IndividualAuthInfo) => void;
  onStartEnterprise: (operationType?: 4 | 5 | 6, currentInfo?: OrgAuthInfo) => void;
  onContinueIndividual: (info: IndividualAuthInfo) => void;
  onContinueEnterprise: (info: OrgAuthInfo) => void;
  onRequestAbandon: (type: 'individual' | 'org') => void;
}

function AuthStatusCard({
  auth,
  authType,
  individualInfo,
  orgInfo,
  onStartIndividual,
  onStartEnterprise,
  onContinueIndividual,
  onContinueEnterprise,
  onRequestAbandon,
}: AuthStatusCardProps) {
  const isIndividual = authType === 1;
  const isAuthed = auth === 1;
  const isPending = auth === 2;
  const isOrgFailed = !isIndividual && orgInfo?.status === 'Failed';

  const statusText = isAuthed ? '已认证' : isOrgFailed ? '认证失败' : '认证中';

  const authMethodLabel = !isIndividual
    ? orgInfo?.auth_method === 'FACE_RECOGNITION'
      ? '法人人脸识别认证'
      : orgInfo?.auth_method === 'TRANSFER_AMOUNT'
        ? '企业对公打款'
        : '-'
    : '';

  const displayData = isIndividual
    ? {
        typeLabel: '个人认证',
        items: [
          {
            label: '认证状态',
            value: statusText,
            className: isAuthed ? 'text-[#F1F5F9]' : 'text-[#EA580C]',
          },
          {
            label: '证件类型',
            value: individualInfo?.id_type ? getIdTypeLabel(individualInfo.id_type) : '-',
          },
          { label: '认证类型', value: '个人' },
          { label: '证件号码', value: individualInfo?.id_card || '-', mono: true },
          { label: '真实姓名', value: individualInfo?.real_name || '-' },
          { label: '认证时间', value: individualInfo?.auth_at || '-' },
        ],
        icon: individualAuthIcon,
      }
    : {
        typeLabel: '企业认证',
        items: [
          {
            label: '认证状态',
            value: statusText,
            className: isAuthed
              ? 'text-[#F1F5F9]'
              : isOrgFailed
                ? 'text-[#FF4D4F]'
                : 'text-[#EA580C]',
          },
          { label: '认证方式', value: authMethodLabel },
          { label: '企业名称', value: orgInfo?.org_name || '-' },
          { label: '统一社会信用代码', value: orgInfo?.org_code || '-', mono: true },
          { label: '法人姓名', value: orgInfo?.legal_rep_name || '-' },
          { label: '认证时间', value: orgInfo?.auth_at || '-' },
        ],
        icon: orgAuthIcon,
      };

  return (
    <div className="max-w-[864px] bg-[#020617] border border-[#1E293B] rounded-2xl p-8 relative overflow-hidden group">
      <div className="flex items-start justify-between">
        <div className="flex flex-col md:flex-row gap-6 w-full">
          <div
            className={cn(
              'w-14 h-14 rounded bg-[#334155] flex items-center justify-center shrink-0 relative mt-1'
            )}
          >
            <div className="relative w-12 h-12 flex items-center justify-center">
              <Image
                src={displayData.icon}
                alt=""
                width={48}
                height={48}
                className="opacity-80 object-contain"
              />
            </div>
            <div
              className={cn(
                'absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-lg z-10',
                isAuthed ? 'bg-[#389E0D]' : isOrgFailed ? 'bg-[#FF4D4F]' : 'bg-[#FA8C16]'
              )}
            >
              {isAuthed ? (
                <CheckCircle2 className="w-3 h-3 text-white fill-none stroke-[3]" />
              ) : (
                <Clock className="w-3 h-3 text-white fill-none stroke-[3]" />
              )}
            </div>
          </div>

          <div className="flex-1 space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-[16px] font-normal text-[#F2F2F2]">
                {isAuthed
                  ? `您已完成${displayData.typeLabel}`
                  : `您尚未完成${displayData.typeLabel}`}
              </h4>
              <div className="flex items-center gap-4">
                {isAuthed && (
                  <>
                    {/* <button
                      onClick={() =>
                        isIndividual
                          ? onStartIndividual(2, individualInfo || undefined)
                          : onStartEnterprise(5, orgInfo || undefined)
                      }
                      className="text-[12px] text-[#4096FF] hover:text-[#2563EB] transition-colors"
                    >
                      更改{displayData.typeLabel}信息
                    </button> */}
                    <button
                      onClick={() => (isIndividual ? onStartEnterprise(6) : onStartIndividual(1))}
                      className="text-[12px] text-[#3B82F6] hover:text-[#2563EB] transition-colors"
                    >
                      变更为{isIndividual ? '企业' : '个人'}认证
                    </button>
                  </>
                )}
                {isOrgFailed && (
                  <button
                    onClick={() => onRequestAbandon('org')}
                    className="text-[12px] text-[#3B82F6] hover:text-[#2563EB] transition-colors"
                  >
                    撤销企业认证
                  </button>
                )}
                {isPending && !isOrgFailed && (
                  <>
                    <button
                      onClick={() => {
                        if (isIndividual && individualInfo) onContinueIndividual(individualInfo);
                        else if (!isIndividual && orgInfo) onContinueEnterprise(orgInfo);
                      }}
                      className="text-[12px] text-[#4096FF] hover:text-[#2563EB] transition-colors"
                    >
                      继续{displayData.typeLabel}
                    </button>
                    <button
                      onClick={() => onRequestAbandon(isIndividual ? 'individual' : 'org')}
                      className="text-[12px] text-[#3B82F6] hover:text-[#2563EB] transition-colors"
                    >
                      撤销{displayData.typeLabel}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-y-4 gap-x-8">
              {[0, 1, 2].map(col => (
                <div key={col} className="space-y-2">
                  {displayData.items.slice(col * 2, col * 2 + 2).map(item => (
                    <InfoRow
                      key={item.label}
                      label={item.label}
                      value={item.value}
                      className={item.className}
                      mono={item.mono}
                    />
                  ))}
                </div>
              ))}
            </div>
            {isOrgFailed && orgInfo?.fail_reason && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <p className="text-xs text-red-400">
                  <span className="font-medium">失败原因：</span>
                  {orgInfo.fail_reason}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  信息行                                                              */
/* ------------------------------------------------------------------ */

function InfoRow({
  label,
  value,
  className,
  mono,
}: {
  label: string;
  value: string;
  className?: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 text-[12px]">
      <span className="text-[#94A3B8] shrink-0">{label}：</span>
      <span
        className={cn(
          'text-[#F1F5F9] font-normal truncate',
          mono ? 'font-mono tracking-tighter' : '',
          className
        )}
      >
        {value}
      </span>
    </div>
  );
}
