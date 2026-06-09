import { create } from 'zustand';
import { useUserStore } from './userStore';

interface UiStoreState {
  loginDialogOpen: boolean;
  openLoginDialog: () => void;
  closeLoginDialog: () => void;
  toggleLoginDialog: (open?: boolean) => void;
  bindPhoneDialogOpen: boolean;
  openBindPhoneDialog: () => void;
  closeBindPhoneDialog: () => void;
  thirdPartyAuthDialogOpen: boolean;
  openThirdPartyAuthDialog: () => void;
  closeThirdPartyAuthDialog: () => void;
}

export const useUiStore = create<UiStoreState>(set => ({
  loginDialogOpen: false,
  openLoginDialog: () => set({ loginDialogOpen: true }),
  closeLoginDialog: () => set({ loginDialogOpen: false }),
  toggleLoginDialog: open => set(state => ({ loginDialogOpen: open ?? !state.loginDialogOpen })),
  bindPhoneDialogOpen: false,
  openBindPhoneDialog: () => set({ bindPhoneDialogOpen: true }),
  closeBindPhoneDialog: () => {
    const metadata = useUserStore.getState().metadata;
    const isForceBind = !!(
      metadata &&
      metadata.third_party_binds &&
      metadata.third_party_binds.phone === false
    );
    if (isForceBind) {
      return;
    }
    set({ bindPhoneDialogOpen: false });
  },
  thirdPartyAuthDialogOpen: false,
  openThirdPartyAuthDialog: () => set({ thirdPartyAuthDialogOpen: true }),
  closeThirdPartyAuthDialog: () => set({ thirdPartyAuthDialogOpen: false }),
}));
