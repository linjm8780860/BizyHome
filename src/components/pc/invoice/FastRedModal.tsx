'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import type {
  FapiaoGenre,
  AbandonInvoicePayload,
  InvoiceTitleBody,
  ReceiveType,
} from '@/types/invoice';
import {
  FAPIAO_GENRE_OPTIONS,
  hasEnterpriseAuthForInvoice,
  isTitleGenreRadioDisabled,
  isIndividualGenre,
  isEnterpriseGenre,
  isSpecialFapiaoGenre,
  TAX_NO_REGEX,
  PHONE_REGEX,
  EMAIL_REGEX,
  ENABLE_INVOICE_TITLE_RECEIVE_EMAIL,
} from '@/constants/invoice';
import { abandonFapiao } from '@/services/invoiceService';
import { useUserStore } from '@/store/userStore';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface FastRedModalProps {
  isOpen: boolean;
  onClose: () => void;
  fapiaoId: number | null;
  onSuccess: () => void;
}

interface ReissueForm {
  fapiao_genre: FapiaoGenre;
  name: string;
  tax_no: string;
  bank_name: string;
  bank_number: string;
  address: string;
  phone_number: string;
  receive_type: ReceiveType;
  receive_to: string;
}

const INITIAL_REISSUE: ReissueForm = {
  fapiao_genre: 'INDIVIDUAL_REG',
  name: '',
  tax_no: '',
  bank_name: '',
  bank_number: '',
  address: '',
  phone_number: '',
  receive_type: 'MOBILE',
  receive_to: '',
};

export default function FastRedModal({ isOpen, onClose, fapiaoId, onSuccess }: FastRedModalProps) {
  const [reissue, setReissue] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<ReissueForm>({ ...INITIAL_REISSUE });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const metadata = useUserStore(s => s.metadata);
  const hasEnterpriseAuth = hasEnterpriseAuthForInvoice(metadata);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setReissue(false);
      setForm({ ...INITIAL_REISSUE });
      setErrors({});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || ENABLE_INVOICE_TITLE_RECEIVE_EMAIL) return;
    setForm(prev => {
      if (prev.receive_type !== 'EMAIL') return prev;
      return { ...prev, receive_type: 'MOBILE', receive_to: '' };
    });
  }, [isOpen]);

  const updateField = useCallback(<K extends keyof ReissueForm>(key: K, value: ReissueForm[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => {
      const removeKeys = new Set<string>([String(key)]);
      if (key === 'fapiao_genre') {
        ['bank_name', 'bank_number'].forEach(k => removeKeys.add(k));
      }
      const entries = Object.entries(prev).filter(([k]) => !removeKeys.has(k));
      return Object.fromEntries(entries) as Record<string, string>;
    });
  }, []);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const taxNoInputRef = useRef<HTMLInputElement>(null);
  const bankNameInputRef = useRef<HTMLInputElement>(null);
  const bankNumberInputRef = useRef<HTMLInputElement>(null);
  const receiveToInputRef = useRef<HTMLInputElement>(null);

  const validate = useCallback(() => {
    if (!reissue) return null;
    const errs: Record<string, string> = {};
    let firstErrorField: string | null = null;

    if (!form.name.trim()) {
      errs.name = '请输入发票抬头';
      firstErrorField = firstErrorField || 'name';
    }
    if (isEnterpriseGenre(form.fapiao_genre) && !TAX_NO_REGEX.test(form.tax_no)) {
      errs.tax_no = '请输入正确的纳税人识别号（15-20位字母数字）';
      firstErrorField = firstErrorField || 'tax_no';
    }
    const specialBankFieldsRequired =
      isEnterpriseGenre(form.fapiao_genre) && isSpecialFapiaoGenre(form.fapiao_genre);
    if (specialBankFieldsRequired) {
      if (!form.bank_name.trim()) {
        errs.bank_name = '开具专票须填写开户银行名称';
        firstErrorField = firstErrorField || 'bank_name';
      }
      if (!form.bank_number.trim()) {
        errs.bank_number = '开具专票须填写开户银行账户';
        firstErrorField = firstErrorField || 'bank_number';
      }
    }
    const receiveKind: 'MOBILE' | 'EMAIL' =
      ENABLE_INVOICE_TITLE_RECEIVE_EMAIL && form.receive_type === 'EMAIL' ? 'EMAIL' : 'MOBILE';
    if (!form.receive_to.trim()) {
      errs.receive_to = receiveKind === 'MOBILE' ? '请输入手机号' : '请输入邮箱';
      firstErrorField = firstErrorField || 'receive_to';
    } else if (receiveKind === 'MOBILE' && !PHONE_REGEX.test(form.receive_to)) {
      errs.receive_to = '手机号格式不正确';
      firstErrorField = firstErrorField || 'receive_to';
    } else if (receiveKind === 'EMAIL' && !EMAIL_REGEX.test(form.receive_to)) {
      errs.receive_to = '邮箱格式不正确';
      firstErrorField = firstErrorField || 'receive_to';
    }

    setErrors(errs);
    return firstErrorField;
  }, [reissue, form]);

  const handleNextClick = useCallback(() => {
    if (step === 1) {
      if (reissue) {
        setStep(2);
      } else {
        setStep(3);
      }
      return;
    }

    if (step === 2) {
      const firstError = validate();
      if (firstError) {
        if (firstError === 'name') nameInputRef.current?.focus();
        else if (firstError === 'tax_no') taxNoInputRef.current?.focus();
        else if (firstError === 'bank_name') bankNameInputRef.current?.focus();
        else if (firstError === 'bank_number') bankNumberInputRef.current?.focus();
        else if (firstError === 'receive_to') receiveToInputRef.current?.focus();
        return;
      }
      setStep(3);
    }
  }, [step, reissue, validate]);

  const handleFinalSubmit = useCallback(async () => {
    if (!fapiaoId) return;
    setLoading(true);
    try {
      const payload: AbandonInvoicePayload = { reissue };
      if (reissue) {
        const payloadReceiveType =
          ENABLE_INVOICE_TITLE_RECEIVE_EMAIL && form.receive_type === 'EMAIL' ? 'EMAIL' : 'MOBILE';
        const titleData: InvoiceTitleBody = {
          fapiao_genre: form.fapiao_genre,
          name: form.name.trim(),
          tax_no: form.tax_no.trim() || undefined,
          bank_name: form.bank_name.trim() || undefined,
          bank_number: form.bank_number.trim() || undefined,
          address: form.address.trim() || undefined,
          phone_number: form.phone_number.trim() || undefined,
          receive_type: payloadReceiveType,
          receive_to: form.receive_to.trim(),
        };
        payload.title = titleData;
      }
      await abandonFapiao(fapiaoId, payload);
      showSuccessToast('冲红申请已提交');
      onClose();
      onSuccess();
    } catch {
      showErrorToast('冲红失败，请重试');
    } finally {
      setLoading(false);
    }
  }, [fapiaoId, reissue, form, onClose, onSuccess]);

  const handleClose = useCallback(() => {
    setReissue(false);
    setForm({ ...INITIAL_REISSUE });
    setStep(1);
    setErrors({});
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  const receiveTypeRadioChoices: { label: string; value: ReceiveType }[] =
    ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
      ? [
          { label: '手机号', value: 'MOBILE' },
          { label: '邮箱', value: 'EMAIL' },
        ]
      : [{ label: '手机号', value: 'MOBILE' }];

  return (
    <>
      {/* 冲红初始弹窗 & 重新开具信息弹窗 */}
      <div
        className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/60 transition-opacity ${step === 3 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        onClick={handleClose}
      >
        <div
          className="w-[601px] rounded-[16px] box-border bg-[rgba(30,_41,_59,_1)] flex flex-col pt-[40px] pb-[50px]"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex justify-between items-center px-[35px] mb-[20px]">
            <div className="font-['Poppins'] text-[20px] text-[rgba(241,245,249,1)] font-semibold">
              {step === 2 ? '重新开具信息' : '发票冲红'}
            </div>
            <X
              className="w-5 h-5 text-slate-400 cursor-pointer hover:text-white"
              onClick={handleClose}
            />
          </div>

          <div className="flex-1 max-h-[50vh] overflow-y-auto scrollbar-modal">
            <div className="px-[35px]">
              {step === 1 && (
                <div className="animate-in fade-in slide-in-from-top-4">
                  <div className="text-[12px] text-[rgba(148,163,184,1)] leading-[23px] space-y-0 mb-[10px]">
                    <p>
                      1.
                      执行冲红操作前，请务必核实原发票的各项信息（包括发票代码、号码、时间及金额等），确保准确无误，以防因发票选择错误而造成冲红失误。
                    </p>
                    <p>
                      2.
                      冲红成功后，您可依据实际业务需要，灵活选择按订单开具或按金额开具，不必拘泥于原发票的开票形式。
                    </p>
                    <p>
                      3.
                      请避免无正当理由的频繁冲红操作，此类异常行为可能引起税务系统的风险监控预警。
                    </p>
                    <p>
                      4.
                      发票一经冲红，原票将自动显示为&quot;已红冲&quot;状态，该发票即告失效，不可再次使用或进行二次冲红。
                    </p>
                  </div>

                  <div className="flex items-center mb-[10px]">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reissue}
                        onChange={e => setReissue(e.target.checked)}
                        className="w-[15px] h-[15px] rounded-[3px] accent-[#6E29F6] border-slate-600 bg-slate-800"
                      />
                      <span className="ml-[10px] font-['PingFang_SC'] text-[14px] text-[rgba(226,232,240,1)] font-normal leading-[23px]">
                        冲红后重新开具发票
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="w-full flex-col animate-in fade-in slide-in-from-top-4">
                  {/* 发票类型 */}
                  <div className="flex flex-col mb-[12px]">
                    <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                      发票类型 <span className="text-[rgba(219,78,102,1)]">*</span>
                    </div>
                    <div className="flex flex-row items-center gap-[7px] flex-wrap mt-[5px]">
                      {FAPIAO_GENRE_OPTIONS.map(opt => {
                        const disabled = isTitleGenreRadioDisabled(opt.value, hasEnterpriseAuth);
                        const radioNode = (
                          <label
                            key={opt.value}
                            className={`flex items-center ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                          >
                            <input
                              type="radio"
                              name="reissueInvoiceType"
                              value={opt.value}
                              checked={form.fapiao_genre === opt.value}
                              disabled={disabled}
                              onChange={() => updateField('fapiao_genre', opt.value)}
                              className="w-[14.92px] h-[14.92px] accent-[#6E29F6]"
                            />
                            <span className="ml-[3.73px] font-['PingFang_SC'] text-[13px] text-[rgba(226,232,240,1)]">
                              {opt.label}
                            </span>
                          </label>
                        );
                        if (!disabled) return radioNode;
                        const isOrgSpecial = opt.value === 'ORGANIZATION_SPECIAL';
                        return (
                          <TooltipProvider key={opt.value} delayDuration={200}>
                            <Tooltip>
                              <TooltipTrigger asChild>{radioNode}</TooltipTrigger>
                              <TooltipContent
                                side="top"
                                className="p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-[70] max-w-[280px]"
                              >
                                <span className="text-[12px] text-[rgba(203,213,225,1)]">
                                  {isOrgSpecial ? (
                                    <>机构专票需完成线下认证后由管理员在控制台开具，前端不可选。</>
                                  ) : (
                                    <>
                                      需先完成企业实名认证后可开具企业专票
                                      <span
                                        role="link"
                                        tabIndex={0}
                                        onClick={() => {
                                          window.location.href = '/account/authentication';
                                        }}
                                        onKeyDown={e => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            window.location.href = '/account/authentication';
                                          }
                                        }}
                                        className="text-[#6E29F6] cursor-pointer hover:underline ml-1"
                                      >
                                        立即认证
                                      </span>
                                    </>
                                  )}
                                </span>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        );
                      })}
                    </div>
                  </div>

                  {/* 抬头 */}
                  <div className="flex flex-col mb-[12px]">
                    <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                      发票抬头 <span className="text-[rgba(219,78,102,1)]">*</span>
                    </div>
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={form.name}
                      onChange={e => updateField('name', e.target.value)}
                      placeholder={
                        isIndividualGenre(form.fapiao_genre)
                          ? '请输入个人姓名'
                          : '请输入企业/组织名称'
                      }
                      className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                    />
                    {errors.name && (
                      <span className="text-[12px] text-[rgba(219,78,102,1)] mt-1">
                        {errors.name}
                      </span>
                    )}
                  </div>

                  {/* 企业字段 */}
                  {isEnterpriseGenre(form.fapiao_genre) && (
                    <>
                      <div className="flex flex-col mb-[12px]">
                        <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                          纳税人识别号 <span className="text-[rgba(219,78,102,1)]">*</span>
                        </div>
                        <input
                          ref={taxNoInputRef}
                          type="text"
                          value={form.tax_no}
                          onChange={e => updateField('tax_no', e.target.value)}
                          placeholder="请输入纳税人识别号"
                          className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                        />
                        {errors.tax_no && (
                          <span className="text-[12px] text-[rgba(219,78,102,1)] mt-1">
                            {errors.tax_no}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col mb-[12px]">
                        <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                          开户银行名称{' '}
                          {isSpecialFapiaoGenre(form.fapiao_genre) && (
                            <span className="text-[rgba(219,78,102,1)]">*</span>
                          )}
                        </div>
                        <input
                          ref={bankNameInputRef}
                          type="text"
                          value={form.bank_name}
                          onChange={e => updateField('bank_name', e.target.value)}
                          placeholder="请输入开户银行名称"
                          className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                        />
                        {errors.bank_name && (
                          <span className="text-[12px] text-[rgba(219,78,102,1)] mt-1">
                            {errors.bank_name}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col mb-[12px]">
                        <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                          开户银行账户{' '}
                          {isSpecialFapiaoGenre(form.fapiao_genre) && (
                            <span className="text-[rgba(219,78,102,1)]">*</span>
                          )}
                        </div>
                        <input
                          ref={bankNumberInputRef}
                          type="text"
                          value={form.bank_number}
                          onChange={e => updateField('bank_number', e.target.value)}
                          placeholder="请输入开户银行账户"
                          className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                        />
                        {errors.bank_number && (
                          <span className="text-[12px] text-[rgba(219,78,102,1)] mt-1">
                            {errors.bank_number}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col mb-[12px]">
                        <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                          注册场所地址
                        </div>
                        <input
                          type="text"
                          value={form.address}
                          onChange={e => updateField('address', e.target.value)}
                          placeholder="请输入注册场所地址（选填）"
                          className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                        />
                      </div>

                      <div className="flex flex-col mb-[12px]">
                        <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                          注册固定电话
                        </div>
                        <input
                          type="text"
                          value={form.phone_number}
                          onChange={e => updateField('phone_number', e.target.value)}
                          placeholder="请输入注册固定电话（选填）"
                          className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                        />
                      </div>
                    </>
                  )}

                  {/* 接收方式 */}
                  <div className="w-full flex-col pt-[10px] mt-[10px]">
                    <div className="font-['Poppins'] text-[20px] text-[rgba(226,232,240,1)] font-semibold mb-[10px]">
                      接收方式
                    </div>
                    <div className="flex flex-row items-center gap-[12px] mb-[16px]">
                      {receiveTypeRadioChoices.map(type => (
                        <label key={type.value} className="flex items-center cursor-pointer">
                          <input
                            type="radio"
                            name="reissueReceiveType"
                            value={type.value}
                            checked={form.receive_type === type.value}
                            onChange={() => {
                              updateField('receive_type', type.value);
                              updateField('receive_to', '');
                            }}
                            className="w-[14px] h-[14px] accent-[#6E29F6]"
                          />
                          <span className="ml-[6px] font-['PingFang_SC'] text-[13px] text-[rgba(226,232,240,1)]">
                            {type.label}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="flex flex-col mb-[12px]">
                      <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                        {form.receive_type === 'MOBILE' || !ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
                          ? '接收手机号'
                          : '接收邮箱'}{' '}
                        <span className="text-[rgba(219,78,102,1)]">*</span>
                      </div>
                      <input
                        ref={receiveToInputRef}
                        type="text"
                        value={form.receive_to}
                        onChange={e => updateField('receive_to', e.target.value)}
                        placeholder={
                          form.receive_type === 'MOBILE' || !ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
                            ? '请输入手机号'
                            : '请输入接收邮箱'
                        }
                        className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
                      />
                      {errors.receive_to && (
                        <span className="text-[12px] text-[rgba(219,78,102,1)] mt-1">
                          {errors.receive_to}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="w-full h-[36.3px] flex justify-end items-center mt-[10px] pt-[15px] px-[35px]">
            <button
              onClick={step === 2 ? () => setStep(1) : handleClose}
              className="w-[69.3px] h-[28.6px] rounded-[6.6px] border-[rgba(51,65,85,1)] border-[1.1px] bg-transparent flex justify-center items-center cursor-pointer hover:bg-slate-800 transition-colors"
            >
              <div className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] font-medium">
                取消
              </div>
            </button>
            <button
              onClick={handleNextClick}
              disabled={loading}
              className="w-[85px] h-[28.6px] rounded-[7.7px] bg-[rgba(110,_41,_246,_1)] flex justify-center items-center ml-[8px] cursor-pointer hover:bg-[#8349fa] transition-colors disabled:opacity-50"
            >
              <div className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
                {step === 1 && reissue ? '下一步' : '确认'}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* 二次确认弹窗 */}
      {step === 3 && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60"
          onClick={handleClose}
        >
          <div
            className="w-[601px] rounded-[16px] box-border bg-[rgba(30,_41,_59,_1)] flex flex-col pt-[40px] px-[35px] pb-[40px]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <div className="font-['Poppins'] text-[20px] text-[rgba(241,245,249,1)] font-semibold">
                二次确认
              </div>
              <X
                className="w-5 h-5 text-slate-400 cursor-pointer hover:text-white"
                onClick={handleClose}
              />
            </div>

            <div className="flex-1 flex flex-col mt-[30px] mb-[10px]">
              {!reissue ? (
                <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-normal text-left">
                  您确定要冲红这张发票吗？
                </div>
              ) : (
                <div className="flex flex-col gap-[6px]">
                  <ul className="space-y-[6px] list-disc pl-[12px] font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] opacity-90">
                    <li className="pl-[8px]">抬头 ： {form.name}</li>
                    {isEnterpriseGenre(form.fapiao_genre) && (
                      <li className="pl-[8px]">纳税人识别号 ： {form.tax_no}</li>
                    )}
                    {form.bank_name && (
                      <li className="pl-[8px]">开户银行名称 ： {form.bank_name}</li>
                    )}
                    <li className="pl-[8px]">
                      {form.receive_type === 'EMAIL' && ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
                        ? '接收邮箱'
                        : '接收手机号'}{' '}
                      ： {form.receive_to}
                    </li>
                  </ul>
                  <div className="font-['PingFang_SC'] text-[16px] text-[rgba(255,187,92,1)] leading-[27px] font-normal mt-[20px] mb-[10px]">
                    请确认发票信息填写无误。信息一经提交无法撤回，如填写错误将导致发票无法使用。
                  </div>
                </div>
              )}
            </div>

            <div className="w-full flex justify-end items-center mt-[20px] pt-[15px]">
              <button
                onClick={() => setStep(reissue ? 2 : 1)}
                className="w-[88px] h-[36px] rounded-[6px] border-[rgba(51,65,85,1)] border border-solid box-border flex justify-center items-center cursor-pointer hover:bg-slate-800 transition-colors"
              >
                <div className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] font-medium">
                  取消
                </div>
              </button>
              <button
                onClick={handleFinalSubmit}
                disabled={loading}
                className="w-[100px] h-[36px] rounded-[8px] bg-[rgba(110,_41,_246,_1)] flex justify-center items-center ml-[12px] cursor-pointer hover:bg-[#8349fa] transition-colors disabled:opacity-50"
              >
                <div className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
                  {loading ? '...' : '确认冲红'}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
