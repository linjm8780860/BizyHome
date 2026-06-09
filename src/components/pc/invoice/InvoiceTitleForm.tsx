'use client';

import React, { useState, useEffect, useCallback } from 'react';
import type { FapiaoGenre, FapiaoTitle, ReceiveType } from '@/types/invoice';
import {
  FAPIAO_GENRE_OPTIONS,
  hasRealNameCompletedForInvoice,
  hasEnterpriseAuthForInvoice,
  normalizeTitleGenreForForm,
  isTitleGenreRadioDisabled,
  isIndividualGenre,
  isEnterpriseGenre,
  isSpecialFapiaoGenre,
  PHONE_REGEX,
  EMAIL_REGEX,
  TAX_NO_REGEX,
  ENABLE_INVOICE_TITLE_RECEIVE_EMAIL,
} from '@/constants/invoice';
import { fetchFapiaoTitle, saveFapiaoTitle, searchCompany } from '@/services/invoiceService';
import { useUserStore } from '@/store/userStore';
import { showSuccessToast, showErrorToast } from '@/utils/toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { X } from 'lucide-react';

interface InvoiceTitleFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  isModal?: boolean;
}

interface FormData {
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

interface FormErrors {
  name?: string;
  tax_no?: string;
  bank_name?: string;
  bank_number?: string;
  receive_to?: string;
}

const INITIAL_FORM: FormData = {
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

export default function InvoiceTitleForm({
  isOpen,
  onClose,
  onSaved,
  isModal = true,
}: InvoiceTitleFormProps) {
  const [form, setForm] = useState<FormData>({ ...INITIAL_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const metadata = useUserStore(s => s.metadata);
  const fetchUserMetadata = useUserStore(s => s.fetchUserMetadata);

  const hasRealName = hasRealNameCompletedForInvoice(metadata);
  const hasEnterpriseAuth = hasEnterpriseAuthForInvoice(metadata);

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => {
      const removeKeys = new Set<string>([String(key)]);
      if (key === 'fapiao_genre') {
        ['bank_name', 'bank_number'].forEach(k => removeKeys.add(k));
      }
      const entries = Object.entries(prev).filter(([k]) => !removeKeys.has(k));
      return Object.fromEntries(entries) as FormErrors;
    });
  }, []);

  // 打开时拉取用户认证信息与已保存抬头
  useEffect(() => {
    if (!isOpen) return;
    void fetchUserMetadata();
  }, [isOpen, fetchUserMetadata]);

  // 加载已保存的抬头
  useEffect(() => {
    if (!isOpen) return;
    const load = async () => {
      try {
        const title = await fetchFapiaoTitle();
        if (title) {
          const ent = hasEnterpriseAuthForInvoice(useUserStore.getState().metadata);
          const fapiao_genre = normalizeTitleGenreForForm(title.fapiao_genre, ent);
          const loadedReceiveType = title.receive_type || 'MOBILE';
          const emailHidden = !ENABLE_INVOICE_TITLE_RECEIVE_EMAIL && loadedReceiveType === 'EMAIL';
          setForm({
            fapiao_genre,
            name: title.name || '',
            tax_no: title.tax_no || '',
            bank_name: title.bank_name || '',
            bank_number: title.bank_number || '',
            address: title.address || '',
            phone_number: title.phone_number || '',
            receive_type: emailHidden ? 'MOBILE' : loadedReceiveType,
            receive_to: emailHidden ? '' : title.receive_to || '',
          });
        }
      } catch {
        // 首次无数据，保持初始值
      }
    };
    load();
  }, [isOpen]);

  // 企业/组织抬头：失焦后调用 company_search，命中 1 条则自动回填
  const handleNameBlur = useCallback(async () => {
    if (isIndividualGenre(form.fapiao_genre)) return;
    const q = form.name.trim();
    if (!q) return;
    try {
      const results = await searchCompany(q);
      if (results.length !== 1) return;
      const co = results[0];
      setForm(prev => ({
        ...prev,
        name: co.name || prev.name,
        tax_no: co.tax_no || prev.tax_no,
        bank_name: co.bank_name || prev.bank_name,
        bank_number: co.bank_number || prev.bank_number,
        address: co.address || prev.address,
        phone_number: co.phone_number || prev.phone_number,
      }));
      // 成功回填后清除相关错误
      setErrors(prev => {
        const next = { ...prev };
        delete next.name;
        delete next.tax_no;
        return next;
      });
    } catch {
      // 静默
    }
  }, [form.fapiao_genre, form.name]);

  // 用户认证信息就绪后，校正当前所选发票类型（如企业专票需企业认证）
  useEffect(() => {
    if (!isOpen) return;
    setForm(prev => {
      const ent = hasEnterpriseAuthForInvoice(metadata);
      const next = normalizeTitleGenreForForm(prev.fapiao_genre, ent);
      return next === prev.fapiao_genre ? prev : { ...prev, fapiao_genre: next };
    });
  }, [isOpen, metadata?.auth, metadata?.auth_type, metadata]);

  // 关闭邮箱接收时，禁止保留 EMAIL 状态（避免保存无效组合）
  useEffect(() => {
    if (!isOpen || ENABLE_INVOICE_TITLE_RECEIVE_EMAIL) return;
    setForm(prev => {
      if (prev.receive_type !== 'EMAIL') return prev;
      return { ...prev, receive_type: 'MOBILE', receive_to: '' };
    });
  }, [isOpen]);

  // 表单校验
  const validate = useCallback((): boolean => {
    const errs: FormErrors = {};
    const receiveKind: 'MOBILE' | 'EMAIL' =
      ENABLE_INVOICE_TITLE_RECEIVE_EMAIL && form.receive_type === 'EMAIL' ? 'EMAIL' : 'MOBILE';
    if (!form.name.trim()) {
      errs.name = '请输入发票抬头';
    }
    if (isEnterpriseGenre(form.fapiao_genre) && !TAX_NO_REGEX.test(form.tax_no)) {
      errs.tax_no = '请输入正确的纳税人识别号（15-20位字母数字）';
    }
    const specialBankFieldsRequired =
      isEnterpriseGenre(form.fapiao_genre) && isSpecialFapiaoGenre(form.fapiao_genre);
    if (specialBankFieldsRequired) {
      if (!form.bank_name.trim()) {
        errs.bank_name = '开具专票须填写开户银行名称';
      }
      if (!form.bank_number.trim()) {
        errs.bank_number = '开具专票须填写开户银行账户';
      }
    }
    if (!form.receive_to.trim()) {
      errs.receive_to = receiveKind === 'MOBILE' ? '请输入手机号' : '请输入邮箱';
    } else if (receiveKind === 'MOBILE' && !PHONE_REGEX.test(form.receive_to)) {
      errs.receive_to = '手机号格式不正确';
    } else if (receiveKind === 'EMAIL' && !EMAIL_REGEX.test(form.receive_to)) {
      errs.receive_to = '邮箱格式不正确';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!hasRealNameCompletedForInvoice(useUserStore.getState().metadata)) {
      showErrorToast('请先完成实名认证后再保存发票抬头');
      return;
    }
    if (!validate()) return;
    setLoading(true);
    try {
      const payloadReceiveType =
        ENABLE_INVOICE_TITLE_RECEIVE_EMAIL && form.receive_type === 'EMAIL' ? 'EMAIL' : 'MOBILE';
      const payload: Omit<FapiaoTitle, 'user_id'> = {
        fapiao_genre: form.fapiao_genre,
        name: form.name.trim(),
        receive_type: payloadReceiveType,
        receive_to: form.receive_to.trim(),
      };
      if (isEnterpriseGenre(form.fapiao_genre)) {
        payload.tax_no = form.tax_no.trim();
        payload.bank_name = form.bank_name.trim() || undefined;
        payload.bank_number = form.bank_number.trim() || undefined;
        payload.address = form.address.trim() || undefined;
        payload.phone_number = form.phone_number.trim() || undefined;
      }
      await saveFapiaoTitle(payload);
      showSuccessToast('保存成功');
      onSaved?.();
      onClose();
    } catch {
      showErrorToast('保存失败，请重试');
    } finally {
      setLoading(false);
    }
  }, [form, validate, onClose, onSaved]);

  if (!isOpen) return null;

  const receiveTypeRadioChoices: { label: string; value: ReceiveType }[] =
    ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
      ? [
          { label: '手机号', value: 'MOBILE' },
          { label: '邮箱', value: 'EMAIL' },
        ]
      : [{ label: '手机号', value: 'MOBILE' }];

  const content = (
    <>
      <div className="w-full flex justify-between items-center pr-[4px] mb-[20px] px-[20px]">
        <div className="font-['Poppins'] text-[20px] text-[rgba(226,232,240,1)] font-semibold">
          发票抬头
        </div>
        {isModal && (
          <X
            className="w-5 h-5 text-slate-400 cursor-pointer hover:text-white mr-[20px] mt-[-7px]"
            onClick={onClose}
          />
        )}
      </div>

      {/* 顶部提示 */}
      <div className="text-[12px] text-[rgba(148,163,184,1)] leading-[20px] mb-[16px] px-[20px]">
        <div>若您需要企业或者组织的抬头发票，但无法进行认证，可开具企业/组织普票。</div>
        <div>
          若当前发票类型无法满足您的要求，请
          <span
            onClick={() =>
              window.open(
                'https://siliconflow.feishu.cn/share/base/form/shrcnhYZZpLLsLZpLiTqdvzqcCh',
                '_blank'
              )
            }
            className="text-[#6E29F6] cursor-pointer hover:underline"
          >
            联系客服
          </span>
          。
        </div>
      </div>

      <div className={`${isModal ? 'flex-1 max-h-[400px]' : ''} overflow-y-auto scrollbar-modal`}>
        <div className="px-[20px]">
          {/* 发票类型 */}
          <div className="w-full flex flex-col mb-[16px]">
            <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
              发票类型 <span className="text-[rgba(219,78,102,1)]">*</span>
            </div>
            <div className="flex flex-row items-center gap-[12px] flex-wrap mt-[5px]">
              {FAPIAO_GENRE_OPTIONS.map(opt => {
                const disabled =
                  !hasRealName || isTitleGenreRadioDisabled(opt.value, hasEnterpriseAuth);
                const radioNode = (
                  <label
                    key={opt.value}
                    className={`flex items-center ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                  >
                    <input
                      type="radio"
                      name="invoiceGenre"
                      value={opt.value}
                      checked={form.fapiao_genre === opt.value}
                      disabled={disabled}
                      onChange={() => updateField('fapiao_genre', opt.value)}
                      className="w-[14px] h-[14px] accent-[#6E29F6]"
                    />
                    <span className="ml-[6px] font-['PingFang_SC'] text-[13px] text-[rgba(226,232,240,1)]">
                      {opt.label}
                    </span>
                  </label>
                );
                if (!disabled) return radioNode;

                let tooltipMsg = '';
                if (!hasRealName) {
                  tooltipMsg = '您还未完成实名认证，认证后可选择发票类型';
                } else if (opt.value === 'ENTERPRISE_SPECIAL') {
                  tooltipMsg = '您还未完成企业实名认证，认证后可开具企业专票';
                }

                if (!tooltipMsg) return radioNode;

                return (
                  <TooltipProvider key={opt.value} delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>{radioNode}</TooltipTrigger>
                      <TooltipContent
                        side="top"
                        className="p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50 max-w-max"
                      >
                        <span className="text-[12px] text-[rgba(203,213,225,1)] whitespace-nowrap">
                          {tooltipMsg}
                          <span
                            role="link"
                            tabIndex={0}
                            onClick={() => {
                              window.location.href = '/account/authentication';
                            }}
                            className="text-[#6E29F6] cursor-pointer hover:underline ml-1"
                          >
                            立即认证
                          </span>
                        </span>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                );
              })}
            </div>
          </div>

          {/* 发票抬头 */}
          <div className="flex flex-col mb-[16px]">
            <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
              发票抬头 <span className="text-[rgba(219,78,102,1)]">*</span>
            </div>
            <input
              type="text"
              value={form.name}
              onChange={e => updateField('name', e.target.value)}
              onBlur={handleNameBlur}
              placeholder={
                isIndividualGenre(form.fapiao_genre) ? '请输入个人姓名' : '请输入企业/组织名称'
              }
              className="w-full h-[31px] rounded-[3px] border-[rgba(100,116,139,1)] border-[1.1px] bg-transparent text-[14px] text-[rgba(226,232,240,1)] px-[10px] outline-none focus:border-[#6E29F6]"
            />
            {errors.name && (
              <span className="text-[12px] text-[rgba(219,78,102,1)] mt-1">{errors.name}</span>
            )}
          </div>

          {/* 企业/组织字段 */}
          {isEnterpriseGenre(form.fapiao_genre) && (
            <>
              <div className="flex flex-col mb-[16px]">
                <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                  纳税人识别号 <span className="text-[rgba(219,78,102,1)]">*</span>
                </div>
                <input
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

              <div className="flex flex-col mb-[16px]">
                <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                  开户银行名称{' '}
                  {isSpecialFapiaoGenre(form.fapiao_genre) && (
                    <span className="text-[rgba(219,78,102,1)]">*</span>
                  )}
                </div>
                <input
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

              <div className="flex flex-col mb-[16px]">
                <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                  开户银行账户{' '}
                  {isSpecialFapiaoGenre(form.fapiao_genre) && (
                    <span className="text-[rgba(219,78,102,1)]">*</span>
                  )}
                </div>
                <input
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

              <div className="flex flex-col mb-[16px]">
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

              <div className="flex flex-col mb-[16px]">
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
          <div className="w-full mt-[10px] pt-[10px]">
            <div className="font-['Poppins'] text-[20px] text-[rgba(226,232,240,1)] font-semibold mb-[10px]">
              接收方式 <span className="text-[rgba(219,78,102,1)]">*</span>
            </div>
            <div className="flex flex-row items-center gap-[12px] mb-[16px]">
              {receiveTypeRadioChoices.map(type => (
                <label key={type.value} className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="receiveType"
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
            <div className="flex flex-col mb-[16px]">
              <div className="font-['PingFang_SC'] text-[16px] text-[rgba(226,232,240,1)] font-semibold mb-[5px]">
                {form.receive_type === 'MOBILE' || !ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
                  ? '接收手机号'
                  : '接收邮箱'}{' '}
                <span className="text-[rgba(219,78,102,1)]">*</span>
              </div>
              <input
                type="text"
                value={form.receive_to}
                onChange={e => updateField('receive_to', e.target.value)}
                placeholder={
                  form.receive_type === 'MOBILE' || !ENABLE_INVOICE_TITLE_RECEIVE_EMAIL
                    ? '请输入手机号'
                    : '请输入邮箱'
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
      </div>

      {/* 操作按钮 */}
      <div className="w-full flex justify-start items-center mt-[10px] pt-[15px] px-[20px]">
        {hasRealName ? (
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="w-[69.3px] h-[28.6px] rounded-[7.7px] bg-[rgba(110,_41,_246,_1)] flex justify-center items-center cursor-pointer hover:bg-[#8349fa] transition-colors disabled:opacity-50"
          >
            <div className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
              {loading ? '...' : '保存'}
            </div>
          </button>
        ) : (
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex cursor-not-allowed">
                  <button
                    type="button"
                    disabled
                    className="w-[69.3px] h-[28.6px] rounded-[7.7px] bg-[rgba(110,_41,_246,_1)] flex justify-center items-center opacity-50 pointer-events-none"
                  >
                    <div className="font-['Alibaba_PuHuiTi'] text-[14px] text-white font-medium">
                      保存
                    </div>
                  </button>
                </span>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="p-2 bg-slate-800 border border-slate-700 rounded-md shadow-lg z-50 max-w-max"
              >
                <span className="text-[12px] text-[rgba(203,213,225,1)] whitespace-nowrap">
                  您还未完成实名认证，认证后可保存发票抬头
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
                </span>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        <button
          onClick={onClose}
          className="w-[69.3px] h-[28.6px] rounded-[6.6px] border-[rgba(51,65,85,1)] border-[1.1px] bg-transparent flex justify-center items-center ml-[8px] cursor-pointer hover:bg-slate-800 transition-colors"
        >
          <div className="font-['PingFang_SC'] text-[14px] text-[rgba(203,213,225,1)] font-medium">
            取消
          </div>
        </button>
      </div>
    </>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 overflow-y-auto pt-10 pb-10"
        onClick={onClose}
      >
        <div
          className="w-[601px] rounded-[16px] box-border bg-[rgba(30,_41,_59,_1)] flex flex-col pt-[40px] pb-[40px] relative mt-auto mb-auto"
          onClick={e => e.stopPropagation()}
        >
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-stretch p-[20px_24px] relative overflow-y-auto box-border">
      <div className="w-full min-h-[750px] rounded-[8px] box-border bg-[rgba(2,_6,_23,_1)] flex flex-col justify-start items-start py-[16px] relative z-10">
        <div className="w-full max-w-[700px]">{content}</div>
      </div>
    </div>
  );
}
