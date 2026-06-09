'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthFlowStore } from '@/store/authFlowStore';
import { useUserStore } from '@/store/userStore';
import type {
  RequireFaceRecognitionResponse,
  SaveOrgInfoResponse,
  IndividualAuthInfo,
  OrgAuthInfo,
} from '@/types/auth';
import * as authService from '@/services/authService';
// 导入重构后的子组件
import AuthDashboard from '@/components/pc/auth/AuthDashboard';
import AuthHeader from '@/components/pc/auth/AuthHeader';
import IndividualAuthForm from '@/components/pc/auth/IndividualAuthForm';
import AlipayFaceModal from '@/components/pc/auth/AlipayFaceModal';
import EnterpriseMethodSelect from '@/components/pc/auth/EnterpriseMethodSelect';
import EnterpriseFaceForm from '@/components/pc/auth/EnterpriseFaceForm';
import EnterpriseBankForm from '@/components/pc/auth/EnterpriseBankForm';
import BankTransferStep2 from '@/components/pc/auth/BankTransferStep2';
import BankTransferStep3 from '@/components/pc/auth/BankTransferStep3';
import EnterpriseSuccessModal from '@/components/pc/auth/EnterpriseSuccessModal';

export default function AuthenticationPage() {
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const { fetchUserMetadata, metadata, isLoading: metadataLoading } = useUserStore();
  const {
    _hasHydrated,
    authType,
    setAuthType,
    currentStep,
    setStep,
    updateIndividualDraft,
    orgDraft,
    updateOrgDraft,
    currentAuthId,
    setCurrentAuthId,
    setCurrentAuthFlowId,
    orgAuthInfo,
    setOrgAuthInfo,
    clearDraft,
  } = useAuthFlowStore();

  const [showFaceModal, setShowFaceModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [faceModalUrl, setFaceModalUrl] = useState('');
  const [faceModalExpire, setFaceModalExpire] = useState<number | undefined>();
  const [faceModalIsOrg, setFaceModalIsOrg] = useState(false);
  // 操作类型：首次 / 修改 / 变更
  const [operationType, setOperationType] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);

  useEffect(() => {
    setIsMounted(true);
    // 每次进入认证页面时，强制刷新一次用户信息，以免在其它地方/一半进度中断后，由于内存缓存导致仍旧展示为老状态
    fetchUserMetadata(true);
  }, [fetchUserMetadata]);

  // 登出后或未登录：回首页并打开登录弹窗（与个人中心 /pc/user 一致）
  useEffect(() => {
    if (isMounted && !metadataLoading && !metadata) {
      router.replace('/?openLogin=true');
    }
  }, [isMounted, metadata, metadataLoading, router]);

  // 组件卸载时（即离开当前页面），强制重置其停留的视图页面
  useEffect(() => {
    return () => {
      setAuthType(0);
      setStep(0);
    };
  }, [setAuthType, setStep]);

  // 刷新恢复：orgAuthInfo 不持久化，hydration 后若处于需要它的步骤则重新拉取
  useEffect(() => {
    if (!_hasHydrated || orgAuthInfo) return;
    const needsOrgInfo = authType === 2 && currentStep >= 2;
    if (!needsOrgInfo) return;

    authService
      .getOrgAuthInfo()
      .then(info => {
        setOrgAuthInfo(info);
        // 同步 currentAuthId，因为它也不持久化
        if (info.auth_id) setCurrentAuthId(info.auth_id);
        if (info.auth_flow_id) setCurrentAuthFlowId(info.auth_flow_id);
      })
      .catch(e => {
        console.warn('Failed to restore org auth info on refresh:', e);
      });
  }, [_hasHydrated, authType, currentStep, orgAuthInfo]);

  const handleStartIndividual = (opType: 1 | 2 = 1, info?: IndividualAuthInfo) => {
    setOperationType(opType);
    if (info) {
      updateIndividualDraft({
        real_name: info.real_name,
        id_card: info.id_card,
        isContinued: false, // 显式重置
      });
      setCurrentAuthId(info.auth_id || null);
    } else {
      clearDraft(); // 如果没有任何信息（首次），彻底清理
    }
    setAuthType(1);
    setStep(1);
  };

  const handleStartEnterprise = (opType: 4 | 5 | 6 = 4, info?: OrgAuthInfo) => {
    setOperationType(opType);
    if (info) {
      updateOrgDraft({
        auth_method: info.auth_method,
        org_name: info.org_name,
        org_code: info.org_code,
        legal_rep_name: info.legal_rep_name,
        legal_rep_id_number: info.legal_rep_id_card,
        org_type: info.org_type,
        isContinued: false, // 显式重置
      });
      setCurrentAuthId(info.auth_id || null);
      setCurrentAuthFlowId(info.auth_flow_id || null);
    } else {
      clearDraft(); // 彻底清理
    }
    setAuthType(2);
    setStep(0); // 重新开始企业认证应始终从选择方式开始
  };

  const handleContinueIndividual = (info: IndividualAuthInfo) => {
    setOperationType(1);
    setAuthType(1);

    updateIndividualDraft({
      real_name: info.real_name,
      id_card: info.id_card,
      isContinued: true,
    });
    setCurrentAuthId(info.auth_id || null);

    // 如果已经填完表（状态为 2，且姓名不为空），直接弹刷脸，不再进入表单页
    if (info.status === 2 && info.auth_id && info.real_name) {
      setStep(1); // 必须先确保背景渲染
      setFaceModalExpire(undefined); // 个人认证默认 10min
      onIndividualFormSuccess(info.auth_id);
      return;
    }

    setStep(1);
  };

  const handleContinueEnterprise = (info: OrgAuthInfo) => {
    setOperationType(info.auth_id ? 5 : 4);
    setAuthType(2);
    setCurrentAuthId(info.auth_id || null);
    setCurrentAuthFlowId(info.auth_flow_id || null);

    // 第一时间同步草稿状态
    updateOrgDraft({
      auth_method: info.auth_method,
      org_name: info.org_name,
      org_code: info.org_code,
      legal_rep_name: info.legal_rep_name,
      legal_rep_id_number: info.legal_rep_id_card,
      org_type: info.org_type,
      isContinued: true,
    });

    if (info.transfer_amount_msg) {
      updateOrgDraft({
        bank_info: {
          province: info.transfer_amount_msg.province || '',
          city: info.transfer_amount_msg.city || '',
          bank: info.transfer_amount_msg.bank_name || '',
          subbranch: info.transfer_amount_msg.subbranch || '',
          cnaps_code: info.transfer_amount_msg.cnaps_code || '',
          card_no: info.transfer_amount_msg.card_no || '',
        },
      });
    }

    if (info.individual_auth_msg) {
      setFaceModalExpire(info.individual_auth_msg.expire);
    }

    // 如果是预初始化的占位记录（没有企业名称），强制回到第一步选择或填表
    if (!info.org_name) {
      setStep(info.auth_method ? 1 : 0);
      return;
    }

    if (info.auth_method === 'FACE_RECOGNITION') {
      if (info.status === 'FaceRequired') {
        if (info.individual_auth_msg?.auth_url) {
          setStep(1);
          setFaceModalUrl(info.individual_auth_msg.auth_url);
          setFaceModalExpire(info.individual_auth_msg.expire);
          setFaceModalIsOrg(true);
          setShowFaceModal(true);
        } else {
          setStep(1);
        }
      } else if (info.status === 'FacePassed') {
        // FacePassed: 人脸已通过但企业认证未完成，需重新提交表单做人脸
        updateOrgDraft({ isContinued: false });
        setStep(1);
      } else {
        setStep(1);
      }
    } else {
      if (info.status === 'OrgInfoSaved') {
        setStep(2); // 进入填写银行账户环节
      } else if (info.status === 'TransformRequired' || info.status === 'TransformFinished') {
        setStep(3); // 继续验证金额
      } else {
        setStep(1);
      }
    }
  };

  const handleBack = () => {
    // 仅仅是将页面退回至 Dashboard
    // 认证过程中的本地草稿应保留，这样“继续认证”时才能回填前端特有的勾选状态等信息
    setAuthType(0);
    fetchUserMetadata(true);
  };

  const handlePrevious = () => {
    if (authType === 1) {
      // 个人认证只有一步，点击返回直接回 Dashboard 并刷新状态
      handleBack();
    } else if (authType === 2) {
      // 企业认证流程中，顶部返回直接退回 Dashboard，而不是退回上一个表单步骤
      // 这样用户可以退出到外层查看“认证中”的状态
      setAuthType(0);
      fetchUserMetadata(true);
    }
  };

  // --- 个人认证回调 ---
  const onIndividualFormSuccess = (authId: number) => {
    setCurrentAuthId(authId);
    setFaceModalIsOrg(false);
    setFaceModalUrl(''); // 组件内会自己去拉
    setFaceModalExpire(undefined); // 个人认证使用默认 10min
    setShowFaceModal(true);
  };

  const onFaceModalSuccess = () => {
    setShowFaceModal(false);
    if (faceModalIsOrg) {
      setShowSuccessModal(true);
    } else {
      clearDraft();
      fetchUserMetadata(true);
    }
  };

  // --- 企业认证回调 ---
  const onOrgMethodSelect = (method: 'FACE_RECOGNITION' | 'TRANSFER_AMOUNT') => {
    updateOrgDraft({ auth_method: method });
    setStep(1);
  };

  const onOrgFaceFormSuccess = (res: RequireFaceRecognitionResponse) => {
    setCurrentAuthId(res.auth_id);
    setFaceModalIsOrg(true);
    setFaceModalUrl(res.auth_url);
    setFaceModalExpire(res.expire);
    setShowFaceModal(true);
  };

  const onOrgBankFormSuccess = async (res: SaveOrgInfoResponse) => {
    setCurrentAuthId(res.auth_id);
    setCurrentAuthFlowId(res.auth_flow_id);
    // 同步最新信息以确保后续步骤能渲染
    try {
      const info = await authService.getOrgAuthInfo();
      setOrgAuthInfo(info);
    } catch (e) {
      console.warn('Failed to sync org info:', e);
    }
    setStep(2);
  };

  const onBankStep2Success = async () => {
    // 关键：必须获取最新信息（包含打款账号等）后才能进入第三步渲染
    try {
      const info = await authService.getOrgAuthInfo();
      setOrgAuthInfo(info);
      setStep(3);
    } catch (e: any) {
      console.warn('Failed to sync org info:', e);
    }
  };

  const onBankStep3Success = () => {
    setShowSuccessModal(true);
  };

  const onBankStep3Error = () => {
    clearDraft();
    fetchUserMetadata(true);
  };

  const renderContent = () => {
    // 0. 未选择流程，显示仪表盘
    if (authType === 0) {
      return (
        <AuthDashboard
          onStartIndividual={handleStartIndividual}
          onStartEnterprise={handleStartEnterprise}
          onContinueIndividual={handleContinueIndividual}
          onContinueEnterprise={handleContinueEnterprise}
        />
      );
    }

    // 1. 个人认证
    if (authType === 1) {
      return (
        <div className="max-w-6xl py-8 animate-in slide-in-from-bottom-5 duration-500">
          <AuthHeader title="个人实名认证" onBack={handlePrevious} />
          <div className="rounded-[16px] md:rounded-[32px] p-6 md:px-12 md:py-1  min-h-[400px] md:min-h-[600px] relative">
            {currentStep === 1 && (
              <IndividualAuthForm
                operationType={operationType as any}
                onSuccess={onIndividualFormSuccess}
                onCancel={handleBack}
              />
            )}
            <AlipayFaceModal
              open={showFaceModal}
              onOpenChange={setShowFaceModal}
              authId={currentAuthId!}
              isOrg={faceModalIsOrg}
              initialAuthUrl={faceModalUrl}
              initialExpire={faceModalExpire}
              onSuccess={onFaceModalSuccess}
            />
          </div>
        </div>
      );
    }

    // 2. 企业认证
    if (authType === 2) {
      return (
        <div className="max-w-6xl  py-8 animate-in slide-in-from-bottom-5 duration-500">
          <AuthHeader title="企业实名认证" onBack={handlePrevious} />
          <div className="px-6 py-2 md:px-12 min-h-[400px] md:min-h-[600px] relative">
            {currentStep === 0 && <EnterpriseMethodSelect onSelect={onOrgMethodSelect} />}

            {currentStep === 1 && orgDraft?.auth_method === 'FACE_RECOGNITION' && (
              <EnterpriseFaceForm
                operationType={operationType as any}
                onSuccess={onOrgFaceFormSuccess}
                onCancel={() => setStep(0)}
              />
            )}

            {currentStep === 1 && orgDraft?.auth_method === 'TRANSFER_AMOUNT' && (
              <EnterpriseBankForm
                operationType={operationType as any}
                onSuccess={onOrgBankFormSuccess}
                onCancel={() => setStep(0)}
              />
            )}

            {currentStep === 2 && orgDraft?.auth_method === 'TRANSFER_AMOUNT' && (
              <BankTransferStep2
                authId={currentAuthId!}
                onSuccess={onBankStep2Success}
                onBack={() => setStep(1)}
              />
            )}

            {currentStep === 3 && orgDraft?.auth_method === 'TRANSFER_AMOUNT' && orgAuthInfo && (
              <BankTransferStep3
                authInfo={orgAuthInfo}
                onSuccess={onBankStep3Success}
                onMaxRetryError={onBankStep3Error}
              />
            )}

            <EnterpriseSuccessModal open={showSuccessModal} onOpenChange={setShowSuccessModal} />

            <AlipayFaceModal
              open={showFaceModal}
              onOpenChange={() => setShowFaceModal(false)}
              authId={currentAuthId!}
              isOrg={faceModalIsOrg}
              initialAuthUrl={faceModalUrl}
              initialExpire={faceModalExpire}
              onSuccess={onFaceModalSuccess}
            />
          </div>
        </div>
      );
    }
  };

  if (!isMounted || !_hasHydrated) return null;

  return (
    <main className="min-h-full text-white font-pingfang relative overflow-y-auto overflow-x-hidden">
      <div className="container ml-2">{renderContent()}</div>
    </main>
  );
}
