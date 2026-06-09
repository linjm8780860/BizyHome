'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAuthFlowStore } from '@/store/authFlowStore';
import * as authService from '@/services/authService';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Building2, ArrowLeft } from 'lucide-react';
import AuthStepper from './AuthStepper';
import AuthNoticeBox from './AuthNoticeBox';
import AuthFormItem from './AuthFormItem';
import type { BankSearchResult } from '@/types/auth';
import { debounce } from '@/utils/utils';

const formSchema = z.object({
  province: z.string(),
  city: z.string(),
  bank: z.string().min(1, '请填写银行名称'),
  subbranch: z.string().min(1, '请搜索并选择开户支行'),
  cnaps_code: z.string().min(1, '请搜索并选择开户支行'),
  card_no: z.string().min(6, '请输入正确的企业银行账号'),
});

type FormValues = z.infer<typeof formSchema>;

interface BankTransferStep2Props {
  authId: number;
  onSuccess: () => void;
  onBack: () => void;
}

export default function BankTransferStep2({ authId, onSuccess, onBack }: BankTransferStep2Props) {
  const { orgDraft, updateOrgDraft } = useAuthFlowStore();
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<BankSearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      province: orgDraft?.bank_info?.province || '',
      city: orgDraft?.bank_info?.city || '',
      bank: orgDraft?.bank_info?.bank || '',
      subbranch: orgDraft?.bank_info?.subbranch || '',
      cnaps_code: orgDraft?.bank_info?.cnaps_code || '',
      card_no: orgDraft?.bank_info?.card_no || '',
    } as any,
  });

  // 草稿保存
  useEffect(() => {
    const { unsubscribe } = form.watch(v => {
      updateOrgDraft({
        bank_info: {
          province: v.province || '',
          city: v.city || '',
          bank: v.bank || '',
          subbranch: v.subbranch || '',
          cnaps_code: v.cnaps_code || '',
          card_no: v.card_no || '',
        },
      });
    });
    return () => unsubscribe();
  }, [form.watch, updateOrgDraft]);

  // 点击外部关闭搜索下拉
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
        // 如果未通过选择填入（无 cnaps_code），仅仅是输入了搜索词，失焦时清空
        if (!form.getValues('cnaps_code')) {
          form.setValue('subbranch', '');
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchBank = useCallback(
    async (keyword: string) => {
      if (!keyword.trim()) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      try {
        const res = await authService.searchBank(keyword);
        setSearchResults(res || []);
        setShowDropdown(true);
      } catch (e: any) {
        console.warn('Failed to search bank:', e);
      } finally {
        setIsSearching(false);
      }
    },
    [toast]
  );

  const debouncedSearch = useMemo(() => debounce(searchBank, 400), [searchBank]);

  const handleSelectBank = (bank: BankSearchResult) => {
    form.setValue('province', bank.province);
    form.setValue('city', bank.city);
    form.setValue('bank', bank.bank);
    form.setValue('subbranch', bank.bank_name);
    form.setValue('cnaps_code', bank.cnaps_code);

    // trigger validation on populated fields
    form.trigger(['province', 'city', 'bank', 'subbranch', 'cnaps_code']);
    setShowDropdown(false);
  };

  function onSubmitPre(values: FormValues) {
    setPendingValues(values);
    setConfirmOpen(true);
  }

  // 校验失败的回调
  const onFormError = (errors: any) => {
    console.log('Form Validation Errors:', errors);
    const firstError: any = Object.values(errors)[0];
    if (firstError) {
      toast({
        title: '请完善信息',
        description: firstError.message || '请检查表单填写是否完整',
        variant: 'destructive',
        duration: 3000,
      });
    }
  };

  async function handleConfirmSubmit() {
    if (!pendingValues) return;
    setIsSubmitting(true);
    try {
      await authService.requireTransformAmount({
        auth_id: authId,
        province: pendingValues.province,
        city: pendingValues.city,
        bank: pendingValues.bank,
        subbranch: pendingValues.subbranch,
        cnaps_code: pendingValues.cnaps_code,
        card_no: pendingValues.card_no,
      });
      setConfirmOpen(false);
      onSuccess();
      toast({
        title: '对公打款申请已提交',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 3000,
      });
    } catch (error: any) {
      console.warn('Failed to confirm submit:', error);
      setConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-[800px]  font-pingfang animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-6">
        <AuthNoticeBox
          title="企业对公打款认证"
          items={[
            '1. 填写企业或组织名称及统一社会信用代码、法定代表人姓名。',
            '2. 填写企业对公账户信息，发起打款。',
            '3. 收到账户名为“杭州天谷信息科技有限公司”的打款后，回填验证金额。',
            '4. 完成认证。',
          ]}
        />
        {/* 进度条 */}
        <AuthStepper
          steps={[
            { title: '填写认证信息' },
            { title: '对公打款' },
            { title: '验证打款金额' },
            { title: '完成认证' },
          ]}
          currentStep={2}
          className="mb-8"
        />
        <div className="space-y-2">
          <h4 className="text-[16px] font-medium text-slate-100 px-1">企业对公打款账户信息</h4>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmitPre)} className="space-y-4">
            {/* 银行卡号 */}
            <FormField
              control={form.control}
              name="card_no"
              render={({ field }) => (
                <AuthFormItem
                  label="企业对公银行卡号"
                  required
                  message={form.formState.errors.card_no?.message}
                >
                  <Input
                    placeholder="请输入企业或者组织机构的银行卡号"
                    {...field}
                    className="bg-slate-950 border-none shadow-none h-10 px-4 text-sm text-slate-100 placeholder:text-slate-500 rounded-md focus-visible:ring-1 focus-visible:ring-[#6E29F6]/50 transition-all"
                  />
                </AuthFormItem>
              )}
            />

            {/* 银行名称 */}
            <FormField
              control={form.control}
              name="bank"
              render={({ field }) => (
                <AuthFormItem
                  label="银行名称"
                  required
                  message={form.formState.errors.bank?.message}
                >
                  <Input
                    placeholder="请输入开户银行名称"
                    {...field}
                    className="bg-slate-950 border-none shadow-none h-10 px-4 text-sm text-slate-100 placeholder:text-slate-500 rounded-md focus-visible:ring-1 focus-visible:ring-[#6E29F6]/50 transition-all"
                  />
                </AuthFormItem>
              )}
            />

            {/* 开户行 (搜索) */}
            <FormField
              control={form.control}
              name="subbranch"
              render={({ field }) => (
                <AuthFormItem
                  label="开户支行"
                  required
                  message={
                    form.formState.errors.subbranch?.message ||
                    form.formState.errors.cnaps_code?.message
                  }
                >
                  <div ref={wrapperRef} className="relative">
                    <div className="relative">
                      <Input
                        placeholder="请输入关键字搜索并选择开户行"
                        className="bg-slate-950 border-none shadow-none h-10 px-4 text-sm text-slate-100 placeholder:text-slate-500 rounded-md focus-visible:ring-1 focus-visible:ring-[#6E29F6]/50 transition-all"
                        value={field.value}
                        autoComplete="off"
                        onChange={e => {
                          field.onChange(e);
                          debouncedSearch(e.target.value);
                          // 手动输入时清空联行号，除非再次选中（避免带着旧的 cnaps_code）
                          if (form.getValues('cnaps_code')) {
                            form.setValue('cnaps_code', '');
                          }
                        }}
                        onFocus={() => {
                          if (searchResults.length > 0) setShowDropdown(true);
                        }}
                        onBlur={() => {
                          field.onBlur();
                          // 延迟清空，避免在点击下拉选项时由于 blur 事件导致输入框提前被清空
                          setTimeout(() => {
                            if (!form.getValues('cnaps_code')) {
                              form.setValue('subbranch', '', { shouldValidate: true });
                            }
                          }, 200);
                        }}
                      />
                      {isSearching && (
                        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E29F6] animate-spin" />
                      )}
                    </div>

                    {/* Dropdown */}
                    {showDropdown && searchResults.length > 0 && (
                      <div className="absolute w-full mt-2 bg-[#0F172A] border border-slate-800 rounded-lg shadow-2xl overflow-hidden max-h-60 overflow-y-auto z-[100]">
                        {searchResults.map((bank, i) => (
                          <div
                            key={i}
                            className="p-3 hover:bg-slate-800 cursor-pointer border-b border-slate-800/50 last:border-0 flex items-start gap-3"
                            onClick={() => handleSelectBank(bank)}
                          >
                            <Building2 className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-sm text-slate-200 font-medium">{bank.bank_name}</p>
                              <p className="text-xs text-slate-500">
                                {bank.province} · {bank.city} · 联行号: {bank.cnaps_code}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </AuthFormItem>
              )}
            />

            {/* 底部按钮 */}
            <div className="flex items-center gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="flex-1 h-[44px] rounded-md border-slate-800 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white transition-all font-medium text-sm gap-2"
              >
                <ArrowLeft size={16} />
                上一步
              </Button>
              <Button
                type="submit"
                onClick={form.handleSubmit(onSubmitPre, onFormError)}
                className="flex-1 h-[44px] bg-[#6E29F6] hover:bg-[#5D22D1] text-white font-medium text-sm rounded-md transition-all active:scale-[0.98] shadow-md shadow-purple-900/20"
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : '获取验证金额'}
              </Button>
            </div>
          </form>
        </Form>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[600px] bg-[#2C3444] border-none rounded-xl font-pingfang text-slate-100 py-8 px-6">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-[20px] font-semibold text-slate-100 text-left">
              请确认对公打款银行账户信息
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-2">
            <ul className="space-y-1 text-[16px] text-slate-200 ml-1">
              <li className="flex items-start gap-2">
                <span className="shrink-0 mt-2 w-1 h-1 rounded-full bg-slate-300" />
                <span className="opacity-90 tracking-wide">银行卡号：{pendingValues?.card_no}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 mt-2 w-1 h-1 rounded-full bg-slate-300" />
                <span className="opacity-90 tracking-wide">银行名称：{pendingValues?.bank}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 mt-2 w-1 h-1 rounded-full bg-slate-300" />
                <span className="opacity-90 tracking-wide">
                  分行名称：{pendingValues?.subbranch}
                </span>
              </li>
            </ul>
          </div>

          <DialogFooter className="flex flex-row justify-end gap-3 pt-2">
            <Button
              variant="outline"
              className="px-3 h-8 border-slate-500 bg-transparent text-slate-300 hover:bg-slate-700 hover:text-white rounded-md border"
              onClick={() => setConfirmOpen(false)}
              disabled={isSubmitting}
            >
              取消
            </Button>
            <Button
              className="px-3 h-8 bg-[#6E29F6] hover:bg-[#5D22D1] text-white rounded-md transition-all font-medium"
              onClick={handleConfirmSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : '确定'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="hidden">
        <FormField control={form.control} name="province" render={() => <Input />} />
        <FormField control={form.control} name="city" render={() => <Input />} />
        <FormField control={form.control} name="cnaps_code" render={() => <Input />} />
      </div>
    </div>
  );
}
