'use client';

import React, { useEffect } from 'react';
import { useInvoiceStore } from '@/store/invoiceStore';
import InvoiceDashboard from '@/components/pc/invoice/InvoiceDashboard';
import InvoiceCreateStep from '@/components/pc/invoice/InvoiceCreateStep';
import InvoiceConfirmStep from '@/components/pc/invoice/InvoiceConfirmStep';
import InvoiceSuccessStep from '@/components/pc/invoice/InvoiceSuccessStep';
import InvoiceTitleForm from '@/components/pc/invoice/InvoiceTitleForm';

export default function InvoicePage() {
  const currentStep = useInvoiceStore(s => s.currentStep);

  useEffect(() => {
    useInvoiceStore.getState().resetRecordListFilters();
  }, []);

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <InvoiceCreateStep />;
      case 2:
        return <InvoiceConfirmStep />;
      case 3:
        return <InvoiceSuccessStep />;
      case 4:
        return <InvoiceTitleFormPage />;
      default:
        return <InvoiceDashboard />;
    }
  };

  return <>{renderStep()}</>;
}

/** step=4 时展示抬头管理表单（全屏 modal 模式） */
function InvoiceTitleFormPage() {
  const { setStep, returnStepAfterTitleEdit, setReturnStepAfterTitleEdit } = useInvoiceStore();

  const handleClose = () => {
    const target = returnStepAfterTitleEdit;
    setReturnStepAfterTitleEdit(null);
    setStep(target == null ? 0 : target);
  };

  return (
    <InvoiceTitleForm isOpen={true} onClose={handleClose} onSaved={handleClose} isModal={false} />
  );
}
