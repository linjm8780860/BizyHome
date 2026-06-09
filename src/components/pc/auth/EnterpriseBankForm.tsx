'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, ArrowRight, XCircle } from 'lucide-react';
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
import { useAuthFlowStore } from '@/store/authFlowStore';
import * as authService from '@/services/authService';
import { useToast } from '@/components/ui/use-toast';
import AuthStepper from './AuthStepper';
import AuthNoticeBox from './AuthNoticeBox';
import OcrUpload from './OcrUpload';
import AuthFormItem from './AuthFormItem';
import type { SaveOrgInfoResponse, OrgOperationType } from '@/types/auth';
import enterpriseLicenseDemo from '@/assets/images/auth/enterprise_license_demo.jpg';
import { confirmAuthAgreementIfUnchecked } from '@/utils/authAgreementConfirm';

const formSchema = z.object({
  org_type: z.number(),
  org_name: z.string({ required_error: '请输入企业名称' }).min(2, '请输入企业名称').max(100),
  org_code: z
    .string({ required_error: '请输入统一社会信用代码' })
    .regex(/^[0-9A-Z]{18}$/, '统一社会信用代码格式不正确'),
  legal_rep_name: z.string({ required_error: '请输入法人姓名' }).min(2, '请输入法人姓名'),
  agreement: z.boolean().refine(v => v === true, '请阅读并同意认证协议'),
});

type FormValues = z.infer<typeof formSchema>;

interface EnterpriseBankFormProps {
  /** 操作类型：首次 / 修改 */
  operationType: OrgOperationType;
  /** 提交成功回调 */
  onSuccess: (res: SaveOrgInfoResponse) => void;
  /** 取消回调 */
  onCancel?: () => void;
}

export default function EnterpriseBankForm({
  operationType,
  onSuccess,
  onCancel,
}: EnterpriseBankFormProps) {
  const { orgDraft, updateOrgDraft, currentAuthId: authId, orgAuthInfo } = useAuthFlowStore();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  const isContinued = orgDraft?.isContinued || false;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      org_type: orgDraft?.org_type || 1,
      org_name: orgDraft?.org_name || '',
      org_code: orgDraft?.org_code || '',
      legal_rep_name: orgDraft?.legal_rep_name || '',
      agreement: orgDraft?.agreementAccepted || false,
    } as any,
  });

  // 同步草稿，并处理“修改即重置继续状态”逻辑
  useEffect(() => {
    const { unsubscribe } = form.watch((value, { type }) => {
      const updates: any = {
        org_type: value.org_type,
        org_name: value.org_name,
        org_code: value.org_code,
        legal_rep_name: value.legal_rep_name,
        agreementAccepted: value.agreement,
        auth_method: 'TRANSFER_AMOUNT',
      };

      // 如果检测到用户主动修改，取消继续认证状态
      if (type === 'change') {
        updates.isContinued = false;
      }

      updateOrgDraft(updates);
    });
    return () => unsubscribe();
  }, [form.watch, updateOrgDraft]);

  const handleOcrFile = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/jpg', 'image/bmp'].includes(file.type)) {
      toast({
        title: '文件格式不支持',
        description: '请上传 JPG/PNG 格式图片',
        variant: 'destructive',
        duration: 3000,
      });
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast({
        title: '图片大小超限',
        description: '请上传 3MB 以内的图片',
        variant: 'destructive',
        duration: 3000,
      });
      return;
    }

    setIsOcrLoading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        updateOrgDraft({ license_image: base64, isContinued: false });

        const apiBase64 = base64.replace(/^data:image\/\w+;base64,/, '');
        const res = await authService.ocrLicense(apiBase64);
        form.setValue('org_name', res.org_name || '', { shouldValidate: true, shouldDirty: true });
        form.setValue('org_code', res.org_code || '', { shouldValidate: true, shouldDirty: true });
        form.setValue('legal_rep_name', res.legal_rep_name || '', {
          shouldValidate: true,
          shouldDirty: true,
        });

        toast({
          title: '识别成功，已自动填充',
          className: 'bg-green-500/60 text-white border-green-600',
          duration: 3000,
        });
      };
      reader.readAsDataURL(file);
    } catch (error: any) {
      console.warn('Failed to handle OCR file:', error);
    } finally {
      setIsOcrLoading(false);
    }
  };

  async function onSubmit(values: FormValues) {
    // 只有在流程中且未变动、且已有 auth_id 时才跳过请求
    if (isContinued && !form.formState.isDirty) {
      if (!authId) {
        toast({ title: '提交失败', description: '缺失认证 ID', variant: 'destructive' });
        return;
      }
      onSuccess({
        auth_id: authId,
        auth_flow_id: orgDraft?.auth_flow_id || '',
      } as any);
      return;
    }

    setIsSubmitting(true);
    try {
      const shouldPassAuthId =
        operationType === 5 &&
        !['Unauthed', 'Passed', 'Failed'].includes(orgAuthInfo?.status || '');

      const res = await authService.saveOrgInfo({
        auth_id: shouldPassAuthId ? authId || undefined : undefined,
        org_type: values.org_type as any,
        org_name: values.org_name,
        org_id_type: 'CRED_ORG_USCC',
        org_code: values.org_code,
        legal_rep_name: values.legal_rep_name,
        auth_method: 'TRANSFER_AMOUNT',
        auth_operation_type: operationType,
      });

      updateOrgDraft({ isContinued: true });
      form.reset(values);
      onSuccess(res);
    } catch (error: any) {
      console.warn('Failed to submit:', error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const submitWithAgreementGate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldsOk = await form.trigger(['org_type', 'org_name', 'org_code', 'legal_rep_name']);
    if (!fieldsOk) return;
    const ok = await confirmAuthAgreementIfUnchecked(form.getValues('agreement'), () => {
      form.setValue('agreement', true, { shouldValidate: true, shouldDirty: true });
    });
    if (!ok) return;
    void form.handleSubmit(onSubmit)(e);
  };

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

        <AuthStepper
          steps={[
            { title: '填写认证信息' },
            { title: '对公打款' },
            { title: '验证打款金额' },
            { title: '完成认证' },
          ]}
          currentStep={1}
          className="mb-8"
        />

        <OcrUpload
          title="企业基本信息"
          subTitle="营业执照快速识别"
          description="OCR识别快速填写企业信息：请提供证件的原件照片或彩色扫描件（正副本均可），文字/盖章清晰可辨认以确保可以识别企业信息。格式要求jpg、jpeg、png，不超过3MB。"
          demoImage={enterpriseLicenseDemo.src}
          onFileSelect={handleOcrFile}
          isLoading={isOcrLoading}
          initialImage={orgDraft?.license_image}
        />

        <Form {...form}>
          <form onSubmit={submitWithAgreementGate} className="space-y-4">
            <FormField
              control={form.control}
              name="org_name"
              render={({ field }) => (
                <AuthFormItem
                  label="企业名称"
                  required
                  message={form.formState.errors.org_name?.message}
                >
                  <Input
                    placeholder="请输入企业或者组织机构名称"
                    {...field}
                    className="bg-slate-950 border-none shadow-none h-10 px-4 text-sm text-slate-100 placeholder:text-slate-500 rounded-md focus-visible:ring-1 focus-visible:ring-[#6E29F6]/50 transition-all"
                  />
                </AuthFormItem>
              )}
            />

            <FormField
              control={form.control}
              name="org_code"
              render={({ field }) => (
                <AuthFormItem
                  label="统一社会信用代码"
                  required
                  message={form.formState.errors.org_code?.message}
                >
                  <Input
                    placeholder="请输入企业或者组织机构的统一社会信用代码"
                    {...field}
                    className="bg-slate-950 border-none shadow-none h-10 px-4 text-sm text-slate-100 placeholder:text-slate-500 rounded-md uppercase"
                    maxLength={18}
                  />
                </AuthFormItem>
              )}
            />

            <FormField
              control={form.control}
              name="legal_rep_name"
              render={({ field }) => (
                <AuthFormItem
                  label="法人姓名"
                  required
                  message={form.formState.errors.legal_rep_name?.message}
                >
                  <Input
                    placeholder="请输入法人姓名"
                    {...field}
                    className="bg-slate-950 border-none shadow-none h-10 px-4 text-sm text-slate-100 placeholder:text-slate-500 rounded-md"
                  />
                </AuthFormItem>
              )}
            />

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

            <div className="flex items-center gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="flex-1 h-[44px] rounded-md border-slate-800 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white transition-all font-medium text-sm gap-2"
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
                        onSuccess({
                          auth_id: authId,
                          auth_flow_id: orgDraft?.auth_flow_id || '',
                        } as any);
                      }
                    : undefined
                }
                className="flex-1 h-[44px] bg-[#6E29F6] hover:bg-[#5D22D1] text-white font-medium text-sm rounded-md transition-all active:scale-[0.98] shadow-md shadow-purple-900/20 gap-2"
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
    </div>
  );
}
