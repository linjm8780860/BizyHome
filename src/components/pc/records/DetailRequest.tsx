import React, { useMemo } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { CallLogDetail, isComfyDetail, ComfyCallLogDetail } from '@/types/callLog';
import { maskApiKeySecret } from '@/utils/apiKeyMask';
import { applyMaskFieldsToRequestPayload } from '@/utils/callLogUtils';
import { CodeTab } from './DetailShared';

export function RequestInfoTab({
  detail,
  callType,
  onCopy,
}: {
  detail: CallLogDetail;
  callType: string;
  onCopy: (text: string) => void;
}) {
  const requestPayloadDisplay = useMemo(() => {
    const maskFields = 'mask_fields' in detail ? detail.mask_fields : undefined;
    return applyMaskFieldsToRequestPayload(detail.request_payload, maskFields);
  }, [detail]);

  return (
    <div className="flex flex-col w-full gap-[24px]">
      {/* 请求参数 */}
      <CodeTab
        title="请求参数"
        content={requestPayloadDisplay}
        onCopy={onCopy}
        renderMaskedFields
      />

      {/* API Key：暂脱敏展示，不提供复制 */}
      {detail.api_key && (
        <div className="flex flex-col gap-[8px]">
          <h3 className="font-['Inter'] text-[16px] font-semibold text-[#F1F5F9] px-2">API Key</h3>
          <div className="px-2">
            <span className="font-mono text-[14px] text-[#94A3B8] select-none">
              {maskApiKeySecret(detail.api_key)}
            </span>
          </div>
        </div>
      )}

      {/* 回调信息（仅 comfy_task） */}
      {callType !== 'trd_api_record' &&
        isComfyDetail(detail) &&
        (detail as ComfyCallLogDetail).web_hook_url && (
          <div className="flex flex-col gap-[8px]">
            <h3 className="font-['Inter'] text-[16px] font-semibold text-[#F1F5F9] px-2">
              回调信息
            </h3>
            <div className="px-2 text-[14px] text-[#E2E8F0]">
              <p>
                <span className="text-[#94A3B8]">回调地址：</span>
                {(detail as ComfyCallLogDetail).web_hook_url}
              </p>
              {(detail as ComfyCallLogDetail).web_hook_headers && (
                <div className="mt-2">
                  <span className="text-[#94A3B8]">回调请求头：</span>
                  <div className="mt-1 rounded-[8px] border border-[#334155] overflow-hidden bg-[#020617]">
                    <SyntaxHighlighter
                      language="json"
                      style={vscDarkPlus}
                      customStyle={{
                        margin: 0,
                        padding: '16px',
                        background: 'transparent',
                        fontSize: '13px',
                      }}
                    >
                      {JSON.stringify((detail as ComfyCallLogDetail).web_hook_headers, null, 2)}
                    </SyntaxHighlighter>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
}
