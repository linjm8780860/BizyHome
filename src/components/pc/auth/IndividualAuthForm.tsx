'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuthFlowStore } from '@/store/authFlowStore';
import * as authService from '@/services/authService';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, ArrowRight, XCircle } from 'lucide-react';
import AuthStepper from './AuthStepper';
import type { IndividualIDType, IndividualOperationType } from '@/types/auth';
import { validateCertNumber } from '@/utils/idCardValidation';
import {
  DEFAULT_INDIVIDUAL_ID_TYPE,
  INDIVIDUAL_ID_TYPE_OPTIONS,
  getIdTypeMaxLength,
  isMainlandIdType,
} from '@/constants/individualIdTypes';
import { confirmAuthAgreementIfUnchecked } from '@/utils/authAgreementConfirm';

const formSchema = z.object({
  real_name: z.string().min(2, '请输入真实的姓名').max(100, '姓名过长'),
  id_type: z.enum([
    'CRED_PSN_CH_IDCARD',
    'CRED_PSN_CH_TWCARD',
    'CRED_PSN_CH_MACAO',
    'CRED_PSN_CH_HONGKONG',
    'CRED_PSN_PASSPORT',
  ]),
  id_card: z.string(),
  agreement: z.boolean().refine(v => v === true, '请阅读并同意认证协议'),
});

type FormValues = z.infer<typeof formSchema>;

interface IndividualAuthFormProps {
  /** 操作类型：首次 / 修改 */
  operationType: IndividualOperationType;
  /** 提交成功回调，返回 auth_id */
  onSuccess: (authId: number) => void;
  /** 取消回调 */
  onCancel?: () => void;
}

export default function IndividualAuthForm({
  operationType,
  onSuccess,
  onCancel,
}: IndividualAuthFormProps) {
  const {
    individualDraft,
    updateIndividualDraft,
    currentAuthId: authId,
    individualAuthInfo,
  } = useAuthFlowStore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isContinued = individualDraft?.isContinued || false;

  const initialIdType: IndividualIDType =
    (individualDraft?.id_type as IndividualIDType | undefined) ||
    individualAuthInfo?.id_type ||
    DEFAULT_INDIVIDUAL_ID_TYPE;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      real_name: individualDraft?.real_name || '',
      id_type: initialIdType,
      id_card: individualDraft?.id_card || '',
      agreement: individualDraft?.agreementAccepted || false,
    } as any,
  });

  const idType = form.watch('id_type');

  // 同步草稿
  useEffect(() => {
    const { unsubscribe } = form.watch((value, { type }) => {
      const updates: any = {
        real_name: value.real_name,
        id_type: value.id_type,
        id_card: value.id_card,
        agreementAccepted: value.agreement,
      };

      // 如果检测到用户主动修改（type === 'change'），取消继续认证状态
      if (type === 'change') {
        updates.isContinued = false;
      }

      updateIndividualDraft(updates);
    });
    return () => unsubscribe();
  }, [form.watch, updateIndividualDraft]);

  // 切换证件类型后，重新校验证件号码
  useEffect(() => {
    const idCard = form.getValues('id_card');
    if (!idCard) {
      form.clearErrors('id_card');
      return;
    }
    const result = validateCertNumber(idCard, idType);
    if (result.isValid) {
      form.clearErrors('id_card');
    } else {
      form.setError('id_card', { type: 'manual', message: result.message });
    }
  }, [idType, form]);

  async function onSubmit(values: FormValues) {
    // 如果是继续认证且没有修改过，按理说不应该走到这里（因为按钮会直接触发 onSuccess）
    if (isContinued) {
      onSuccess(authId!);
      return;
    }

    setIsSubmitting(true);
    try {
      const shouldPassAuthId =
        operationType !== 2 && individualAuthInfo?.status !== 1 && individualAuthInfo?.status !== 0;

      const res = await authService.saveIndividualAuth({
        auth_id: shouldPassAuthId ? authId || undefined : undefined,
        individual_type: isMainlandIdType(values.id_type) ? 1 : 2, // 1-中国大陆 2-其他地区
        real_name: values.real_name,
        id_type: values.id_type,
        id_card: values.id_card,
        operation_type: operationType,
      });
      // 保存成功后，将状态重置为“已对齐后端”，避免重复调用 save
      updateIndividualDraft({ isContinued: true });
      // 保存成功后重置表单状态，使得 isDirty 变为 false
      form.reset(values);
      onSuccess(res.auth_id);
    } catch (error: any) {
      console.warn('Failed to submit:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const runIdCardValidation = (value: string) => {
    const result = validateCertNumber(value, idType);
    if (result.isValid) {
      form.clearErrors('id_card');
    } else {
      form.setError('id_card', { type: 'manual', message: result.message });
    }
  };

  const submitWithAgreementGate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const idCardValue = form.getValues('id_card');
    const idCardResult = validateCertNumber(idCardValue, idType);
    if (!idCardResult.isValid) {
      form.setError('id_card', { type: 'manual', message: idCardResult.message });
    } else {
      form.clearErrors('id_card');
    }
    const fieldsOk = await form.trigger(['real_name']);
    if (!fieldsOk || !idCardResult.isValid) return;
    const ok = await confirmAuthAgreementIfUnchecked(form.getValues('agreement'), () => {
      form.setValue('agreement', true, { shouldValidate: true, shouldDirty: true });
    });
    if (!ok) return;
    void form.handleSubmit(onSubmit)(e);
  };

  return (
    <div className="w-full max-w-[800px] py-6 font-pingfang">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-base font-semibold text-[#F1F5F9]">个人基本信息</h3>
      </div>
      <div className="flex justify-center mb-8">
        <AuthStepper
          steps={[{ title: '填写信息' }, { title: '提交审核' }]}
          currentStep={1}
          className="max-w-md"
        />
      </div>

      <Form {...form}>
        <form onSubmit={submitWithAgreementGate} className="space-y-4">
          <div className="space-y-4">
            {/* 用户类型 */}
            <div className="bg-[#0F172A] border border-[#334155] rounded-lg p-4">
              <div className="space-y-3">
                <span className="text-sm font-medium text-[#F1F5F9]">
                  用户类型<span className="text-[#FA541C] ml-0.5">*</span>
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#6E29F6] flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </div>
                  <span className="text-sm font-medium text-[#F1F5F9]">中国大陆用户</span>
                </div>
              </div>
            </div>

            {/* 真实姓名 */}
            <FormField
              control={form.control}
              name="real_name"
              render={({ field }) => (
                <FormItem className="bg-[#0F172A] border border-[#334155] rounded-lg p-4 space-y-3">
                  <FormLabel className="text-sm font-medium text-[#F1F5F9] m-0">
                    真实姓名<span className="text-[#FA541C] ml-0.5">*</span>
                  </FormLabel>
                  <div className="space-y-1">
                    <FormControl>
                      <Input
                        placeholder="请输入真实姓名"
                        {...field}
                        className="bg-transparent border-[#334155] h-10 px-4 text-slate-100 placeholder:text-[#94A3B4] focus-visible:ring-1 focus-visible:ring-[#6E29F6]/50 transition-all font-normal rounded-md"
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-[#FA541C] mt-1" />
                  </div>
                </FormItem>
              )}
            />

            {/* 证件类型 */}
            <FormField
              control={form.control}
              name="id_type"
              render={({ field }) => (
                <FormItem className="bg-[#0F172A] border border-[#334155] rounded-lg p-4 space-y-3">
                  <FormLabel className="text-sm font-medium text-[#F1F5F9] m-0">
                    证件类型<span className="text-[#FA541C] ml-0.5">*</span>
                  </FormLabel>
                  <div className="space-y-1">
                    <FormControl>
                      <Select
                        value={field.value}
                        onValueChange={(value: IndividualIDType) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="bg-transparent border-[#334155] h-10 px-4 text-slate-100 focus:ring-1 focus:ring-[#6E29F6]/50 transition-all font-normal rounded-md">
                          <SelectValue placeholder="请选择证件类型" />
                        </SelectTrigger>
                        <SelectContent>
                          {INDIVIDUAL_ID_TYPE_OPTIONS.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage className="text-xs text-[#FA541C] mt-1" />
                  </div>
                </FormItem>
              )}
            />

            {/* 证件号码 */}
            <FormField
              control={form.control}
              name="id_card"
              render={({ field }) => (
                <FormItem className="bg-[#0F172A] border border-[#334155] rounded-lg p-4 space-y-3">
                  <FormLabel className="text-sm font-medium text-[#F1F5F9] m-0">
                    {isMainlandIdType(idType) ? '身份证号' : '证件号码'}
                    <span className="text-[#FA541C] ml-0.5">*</span>
                  </FormLabel>
                  <div className="space-y-1">
                    <FormControl>
                      <Input
                        placeholder={isMainlandIdType(idType) ? '请输入身份证号' : '请输入证件号码'}
                        {...field}
                        maxLength={getIdTypeMaxLength(idType)}
                        onChange={e => {
                          field.onChange(e);
                          runIdCardValidation(e.target.value);
                        }}
                        className="bg-transparent border-[#334155] h-10 px-4 text-slate-100 placeholder:text-[#94A3B4] focus-visible:ring-1 focus-visible:ring-[#6E29F6]/50 transition-all font-normal rounded-md"
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-[#FA541C] mt-1" />
                  </div>
                </FormItem>
              )}
            />
          </div>

          {/* 协议 */}
          <FormField
            control={form.control}
            name="agreement"
            render={({ field }) => (
              <FormItem>
                <div className="flex flex-row items-start space-x-3 space-y-0 py-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="border-slate-700 data-[state=checked]:bg-[#6E29F6] data-[state=checked]:border-[#6E29F6] rounded-sm mt-1"
                    />
                  </FormControl>
                  <FormLabel className="text-xs text-slate-400 font-normal leading-relaxed">
                    您理解并同意 BizyAir
                    平台有权自行或委托第三方，审查您在实名认证时提供的信息是否真实、准确及有效。若提供虚假信息，由此带来的全部结果由您承担。
                  </FormLabel>
                </div>
                <FormMessage className="w-full text-xs text-[#FA541C] pl-5" />
              </FormItem>
            )}
          />

          {/* 按钮 */}
          <div className="flex items-center gap-4 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onCancel?.()}
              className="flex-1 h-11 bg-transparent border-[#334155] text-[#CBD5E1] hover:bg-slate-800 hover:text-white font-medium text-sm rounded-md gap-2"
            >
              <XCircle size={16} />
              取消
            </Button>
            <Button
              type={isContinued ? 'button' : 'submit'}
              onClick={
                isContinued
                  ? async () => {
                      const ok = await confirmAuthAgreementIfUnchecked(
                        form.getValues('agreement'),
                        () => {
                          form.setValue('agreement', true, {
                            shouldValidate: true,
                            shouldDirty: true,
                          });
                        }
                      );
                      if (!ok) return;

                      if (!authId) {
                        toast({ title: '参数错误', description: '缺失认证 ID' });
                        return;
                      }
                      onSuccess(authId);
                    }
                  : undefined
              }
              className="flex-1 h-11 bg-[#6E29F6] hover:bg-[#5D22D1] text-white font-medium text-sm rounded-md transition-all active:scale-[0.98] gap-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <ArrowRight size={16} /> 下一步
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
