import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { eventManager } from '@/lib/eventManager';
import type {
  IndividualAuthInfo,
  OrgAuthInfo,
  OrgAuthMethod,
  IndividualOperationType,
  OrgOperationType,
} from '@/types/auth';

/** 个人认证表单草稿 */
export interface IndividualAuthDraft {
  individual_type: number;
  real_name: string;
  id_type: string;
  id_card: string;
  operation_type: IndividualOperationType;
  agreementAccepted?: boolean;
  isContinued?: boolean;
}

/** 企业认证表单草稿 */
export interface OrgAuthDraft {
  org_type: number;
  org_name: string;
  org_id_type: string;
  org_code: string;
  legal_rep_name: string;
  legal_rep_id_number?: string;
  auth_method: OrgAuthMethod;
  auth_operation_type: OrgOperationType;
  bank_info?: {
    province: string;
    city: string;
    bank: string;
    subbranch: string;
    cnaps_code: string;
    card_no: string;
  };
  license_image?: string;
  agreementAccepted?: boolean;
  isContinued?: boolean;
  auth_flow_id?: string;
}

interface AuthFlowState {
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;

  /** 当前步骤（前端导航用） */
  currentStep: number;
  /** 0-未选择 1-个人 2-企业 */
  authType: 0 | 1 | 2;

  /** 草稿数据（仅持久化，用于断点续填） */
  individualDraft: IndividualAuthDraft | null;
  orgDraft: OrgAuthDraft | null;

  /** 当前认证 ID（流程中使用，不持久化） */
  currentAuthId: number | null;
  /** 当前 auth_flow_id（企业认证流程使用，不持久化） */
  currentAuthFlowId: string | null;

  /** API 返回的认证详情（不持久化，每次打开页面重新拉取） */
  individualAuthInfo: IndividualAuthInfo | null;
  orgAuthInfo: OrgAuthInfo | null;

  // 方法
  setStep: (step: number) => void;
  setAuthType: (type: 0 | 1 | 2) => void;
  setCurrentAuthId: (id: number | null) => void;
  setCurrentAuthFlowId: (id: string | null) => void;
  setIndividualAuthInfo: (info: IndividualAuthInfo | null) => void;
  setOrgAuthInfo: (info: OrgAuthInfo | null) => void;
  updateIndividualDraft: (data: Partial<IndividualAuthDraft>) => void;
  updateOrgDraft: (data: Partial<OrgAuthDraft>) => void;
  clearDraft: () => void;
  resetFlow: () => void;
}

export const useAuthFlowStore = create<AuthFlowState>()(
  persist(
    set => ({
      _hasHydrated: false,
      setHasHydrated: state => set({ _hasHydrated: state }),

      currentStep: 0,
      authType: 0,
      individualDraft: null,
      orgDraft: null,
      currentAuthId: null,
      currentAuthFlowId: null,
      individualAuthInfo: null,
      orgAuthInfo: null,

      setStep: step => set({ currentStep: step }),
      setAuthType: type => set({ authType: type }),
      setCurrentAuthId: id => set({ currentAuthId: id }),
      setCurrentAuthFlowId: id => set({ currentAuthFlowId: id }),
      setIndividualAuthInfo: info => set({ individualAuthInfo: info }),
      setOrgAuthInfo: info => set({ orgAuthInfo: info }),

      updateIndividualDraft: data =>
        set(state => ({
          individualDraft: state.individualDraft
            ? { ...state.individualDraft, ...data }
            : (data as IndividualAuthDraft),
        })),

      updateOrgDraft: data =>
        set(state => ({
          orgDraft: state.orgDraft ? { ...state.orgDraft, ...data } : (data as OrgAuthDraft),
        })),

      /** 清除草稿和导航状态，回到初始 */
      clearDraft: () =>
        set({
          currentStep: 0,
          authType: 0,
          individualDraft: null,
          orgDraft: null,
          currentAuthId: null,
          currentAuthFlowId: null,
        }),

      /** 完全重置（包括 API 数据） */
      resetFlow: () =>
        set({
          currentStep: 0,
          authType: 0,
          individualDraft: null,
          orgDraft: null,
          currentAuthId: null,
          currentAuthFlowId: null,
          individualAuthInfo: null,
          orgAuthInfo: null,
        }),
    }),
    {
      name: 'bizy-auth-flow-storage',
      version: 2,
      // 只持久化草稿本身，不持久化子步骤和类型路由状态
      partialize: state => ({
        individualDraft: state.individualDraft,
        orgDraft: state.orgDraft,
      }),
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => state => {
        state?.setHasHydrated(true);
      },
    }
  )
);

// 监听登出事件，清除认证流程草稿和数据
eventManager.on('user:logout', () => {
  useAuthFlowStore.getState().resetFlow();
});
