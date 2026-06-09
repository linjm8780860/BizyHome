import React from 'react';
import { Button } from '@/components/ui/button';

interface EnterpriseMethodSelectProps {
  onSelect: (method: 'FACE_RECOGNITION' | 'TRANSFER_AMOUNT') => void;
}

export default function EnterpriseMethodSelect({ onSelect }: EnterpriseMethodSelectProps) {
  return (
    <div className="w-full max-w-[800px] font-pingfang animate-in fade-in duration-300">
      <div className="space-y-6">
        {/* Notice Box */}
        <div className="bg-[#0F172A] rounded-lg p-4 md:p-6 border-none">
          <div className="text-sm leading-[1.6] text-[#E2E8F0] space-y-1 font-normal">
            <p>企事业单位等可以进行企业认证，认证后账号属于企业，可开具增值税专用发票。</p>
            <p>同一登记主体（营业执照或统一社会信用代码等）仅支持 1 个平台账号完成企业认证。</p>
            <p>
              工商登记数据同步可能存在延时，若企业注册 7 个工作日后仍无法自助完成认证，请联系{' '}
              <a
                href="mailto:contact@siliconflow.cn"
                className="text-[#6E29F6] underline decoration-[#6E29F6]"
              >
                contact@siliconflow.cn
              </a>
              。
            </p>
          </div>
        </div>

        <div className="pt-2">
          <h3 className="text-base font-normal text-[#F2F2F2]">认证方式</h3>
        </div>

        <div className="space-y-6 max-w-[600px]">
          {/* 法人人脸识别 */}
          <div className="bg-transparent border border-[#1E293B] rounded-2xl p-8 transition-all hover:bg-slate-900/10">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm text-[#F2F2F2] font-normal">
                法定代表人人脸识别认证（最快20分钟）
              </h4>
              <Button
                onClick={() => onSelect('FACE_RECOGNITION')}
                className="w-[72px] h-7 bg-[#6E29F6] hover:bg-[#5D22D1] text-[#F1F5F9] text-[12px] font-semibold rounded-full p-0"
              >
                立即认证
              </Button>
            </div>
            <div className="text-sm leading-[1.6] text-[#94A3B8] font-normal space-y-1">
              <p>1. 填写企业或组织名称与统一社会信用代码，法定代表人姓名与身份证号码。</p>
              <p>2. 法定代表人本人使用支付宝 App 进行人脸识别。</p>
              <p>3. 完成认证。</p>
            </div>
          </div>

          {/* 企业对公打款 */}
          <div className="bg-transparent border border-[#1E293B] rounded-2xl p-8 transition-all hover:bg-slate-900/10">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm text-[#D9D9D9] font-normal">企业对公打款</h4>
              <Button
                onClick={() => onSelect('TRANSFER_AMOUNT')}
                className="w-[72px] h-7 bg-[#6E29F6] hover:bg-[#5D22D1] text-[#F1F5F9] text-[12px] font-semibold rounded-full p-0"
              >
                立即认证
              </Button>
            </div>
            <div className="text-sm leading-[1.6] text-[#94A3B8] font-normal space-y-1">
              <p>1. 填写企业或组织名称及统一社会信用代码、法定代表人姓名。</p>
              <p>2. 填写企业对公账户信息，发起打款。</p>
              <p>3. 收到账户名为“杭州天谷信息科技有限公司”的打款后，回填验证金额。</p>
              <p>4. 完成认证。</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
