'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormField } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import * as authService from '@/services/authService';
import { useAuthFlowStore } from '@/store/authFlowStore';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import AuthStepper from './AuthStepper';
import AuthNoticeBox from './AuthNoticeBox';
import type { OrgAuthInfo } from '@/types/auth';

const formSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,2})?$/, '请输入正确的金额格式 (如 0.12)'),
});

type FormValues = z.infer<typeof formSchema>;

interface BankTransferStep3Props {
  authInfo: OrgAuthInfo;
  onSuccess: () => void;
  onMaxRetryError: () => void;
}

export default function BankTransferStep3({
  authInfo,
  onSuccess,
  onMaxRetryError,
}: BankTransferStep3Props) {
  const { setOrgAuthInfo } = useAuthFlowStore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  console.log('auth', authInfo);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: { amount: '' } as any,
  });

  const msg = authInfo?.transfer_amount_msg;
  const remainingTimes = Math.max(0, 3 - (msg?.check_times || 0));

  async function onSubmit(values: FormValues) {
    if (!authInfo.auth_id) return;
    setIsSubmitting(true);
    try {
      await authService.checkTransformAmount({
        auth_id: authInfo.auth_id,
        amount: parseFloat(values.amount),
      });
      toast({
        title: '验证成功',
        description: '您已完成企业认证！',
        className: 'bg-green-500/60 text-white border-green-600',
        duration: 3000,
      });
      onSuccess();
    } catch (error: any) {
      if (error.errcode === 'MAX_RETRY' || error.message?.includes('上限')) {
        onMaxRetryError();
      }
      try {
        const newInfo = await authService.getOrgAuthInfo();
        setOrgAuthInfo(newInfo);
      } catch (e) {
        console.error('Failed to sync auth info after error:', e);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-[800px] font-pingfang animate-in fade-in slide-in-from-bottom-4 duration-500">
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
          currentStep={3}
          className="mb-8"
        />

        {/* 打款进度与账户反显说明  */}
        <div className="bg-[#0F172A] border border-slate-800/50 rounded-lg p-5 space-y-4 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#6E29F6] shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <h4 className="text-sm font-semibold text-slate-200">系统已发起打款申请</h4>
              <p className="text-[13px] text-slate-400 leading-relaxed">
                请确认对公打款银行账户信息。打款通常在10-30分钟内到账，请在查看网银流水确认收到转账后，在此处输入具体金额完成核验。
              </p>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <div className="flex items-center text-[13px] group">
              <span className="text-slate-500 w-32 shrink-0">银行卡号</span>
              <span className="text-slate-300 font-mono tracking-wide">{msg?.card_no || '-'}</span>
            </div>
            <div className="flex items-center text-[13px] group">
              <span className="text-slate-500 w-32 shrink-0">银行名称</span>
              <span className="text-slate-300">{msg?.bank_name || '-'}</span>
            </div>
            <div className="flex items-center text-[13px] group">
              <span className="text-slate-500 w-32 shrink-0">分行名称</span>
              <span className="text-slate-300">{msg?.subbranch || '-'}</span>
            </div>
          </div>
        </div>

        {/* 验证金额输入 */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200 ml-1">
                    验证收款金额<span className="text-orange-500 ml-0.5">*</span>
                  </label>
                  <div className="flex h-11 border border-slate-800 rounded-md overflow-hidden bg-[#0F172A] group focus-within:ring-1 focus-within:ring-[#6E29F6]/50 transition-all">
                    <Input
                      placeholder="0.00"
                      {...field}
                      className="flex-1 bg-transparent border-none shadow-none h-full px-4 text-sm text-slate-100 placeholder:text-slate-600 focus-visible:ring-0"
                    />
                    <div className="w-[50px] bg-[#1E293B] border-l border-slate-800 flex items-center justify-center text-sm text-slate-400 font-medium font-inter">
                      元
                    </div>
                  </div>
                  {form.formState.errors.amount && (
                    <p className="text-xs text-red-500 ml-1">
                      {form.formState.errors.amount.message}
                    </p>
                  )}
                </div>
              )}
            />

            <div className="p-3 bg-[#0F172A] border border-slate-800/30 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="text-[12px] text-slate-400 font-medium">
                  请查看您的收款金额并确认，共有 3 次机会，当前还剩余{' '}
                  <span className="text-[#6E29F6] font-bold">{remainingTimes}</span> 次机会
                </span>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="flex items-center gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={true}
                className="flex-1 h-[44px] rounded-md border-slate-800 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white transition-all font-medium text-sm gap-2"
              >
                <ArrowLeft size={16} />
                上一步
              </Button>
              <Button
                type="submit"
                className="flex-1 h-[44px] bg-[#6E29F6] hover:bg-[#5D22D1] text-slate-50 font-medium text-sm rounded-md transition-all active:scale-[0.98] shadow-md shadow-purple-900/20"
                disabled={isSubmitting || remainingTimes === 0}
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : '提交验证'}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
