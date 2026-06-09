import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  CALL_LOG_MASKED_FIELD_PLACEHOLDER,
  type Usage,
  isCallLogMaskedFieldValue,
} from '@/types/callLog';
import {
  hasCallLogMaskedFieldInPayload,
  replaceCallLogMaskedSentinelForCopy,
} from '@/utils/callLogUtils';
import { cn } from '@/lib/utils';
import { isFetchableTextSource } from '@/utils/callLogResultMedia';

// BZ 币图标 URL（与 userInfo 钱包一致：金币 / 银币）
export const BZ_COIN_URL =
  'https://storage.bizyair.cn/img/20250310/p3tqfe1o62WUCbFjcOWUk9n2dlCXyCB6.webp';

/** 充值金币 icon */
export const CHARGE_COIN_IMG =
  'https://storage.bizyair.cn/web/AdLFMb6DyYnpsJArdSpbPz8P7SzMFw3u.webp';
/** 赠送银币 icon */
export const GIFT_COIN_IMG = 'https://storage.bizyair.cn/web/FLrDPYmbuUnXSygQF1iePicnQwbPSWXD.webp';

export function TabItem({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex flex-col items-center cursor-pointer group" onClick={onClick}>
      <div
        className={cn(
          "px-[12px] h-[32px] flex items-center justify-center font-['Roboto'] text-[16px] leading-[24px] transition-colors",
          active ? 'text-white' : 'text-[rgba(255,255,255,0.6)] group-hover:text-white'
        )}
      >
        {label}
      </div>
      {active && <div className="w-full h-[2px] bg-[#6E29F6] rounded-full mt-[1px]" />}
    </div>
  );
}

export function SectionTitle({ title }: { title: string }) {
  return (
    <div className="h-[36px] flex items-center px-2 mb-[24px]">
      <h2 className="font-['Inter'] text-[18px] font-semibold text-[#F1F5F9] leading-[28px]">
        {title}
      </h2>
    </div>
  );
}

export function HeaderCell({
  label,
  width,
  flex,
  className,
}: {
  label: string;
  width?: string;
  flex?: number;
  className?: string;
}) {
  return (
    <div
      style={width ? { width } : { flex: `${flex} 1 0%` }}
      className={cn('px-4 flex items-center text-[14px] font-medium text-[#CBD5E1]', className)}
    >
      {label}
    </div>
  );
}

export function DataCell({
  value,
  width,
  flex,
  primary,
  link,
  href,
  className,
}: {
  value: string;
  width?: string;
  flex?: number;
  primary?: boolean;
  link?: boolean;
  /** 新标签页打开的内站路径（与 link 同时为真时优先） */
  href?: string;
  className?: string;
}) {
  const linkLike = Boolean(href) || Boolean(link);
  const textClass = cn(
    'truncate block w-full',
    linkLike ? 'text-[#4096FF] hover:underline' : '',
    href || link ? 'cursor-pointer' : ''
  );

  return (
    <div
      style={width ? { width } : { flex: `${flex} 1 0%` }}
      className={cn(
        'px-4 flex items-center text-[14px] min-w-0',
        primary ? 'text-[#F1F5F9] font-medium' : 'text-[#E2E8F0] font-normal',
        className
      )}
      title={value}
    >
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={textClass}
          title={value}
        >
          {value}
        </a>
      ) : (
        <span className={textClass}>{value}</span>
      )}
    </div>
  );
}

export function UsageCell({
  usage,
  width,
  className,
  taskStatus,
}: {
  usage?: Usage | null;
  width: string;
  className?: string;
  /** poll_result.status，用于失败且无 usage 时展示「不收费」 */
  taskStatus?: string;
}) {
  if (!usage) {
    const isFailed = (taskStatus ?? '').trim().toLowerCase() === 'failed';
    return (
      <div
        style={{ width }}
        className={cn('px-4 flex items-center text-[12px] text-[#94A3B8] italic', className)}
      >
        {isFailed ? '不收费' : '未入账'}
      </div>
    );
  }

  const charge = Number(usage.charge_amount) || 0;
  const gift = Number(usage.gift_amount) || 0;

  return (
    <div
      style={{ width }}
      className={cn(
        'px-4 flex flex-col gap-1 justify-center min-h-[52px] py-1.5 min-w-0',
        className
      )}
    >
      <div className="flex flex-nowrap items-center gap-x-3">
        <span
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#F1F5F9] tabular-nums"
          title={`金币 ${charge}`}
        >
          <img src={CHARGE_COIN_IMG} className="w-4 h-4 shrink-0" alt="" />
          {charge}
        </span>
        <span
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#F1F5F9] tabular-nums"
          title={`银币 ${gift}`}
        >
          <img src={GIFT_COIN_IMG} className="w-4 h-4 shrink-0" alt="" />
          {gift}
        </span>
      </div>
      {/* {usage.time ? (
        <span className="text-[11px] text-[#94A3B8] truncate" title={usage.time}>
          入账 {usage.time}
        </span>
      ) : null} */}
    </div>
  );
}

export function MediaItem({
  type,
  url,
}: {
  type: 'image' | 'video' | 'audio' | 'text';
  url: string;
}) {
  return <SelectableMediaItem type={type} url={url} selectable={false} />;
}

/** 相对路径拼 OSS 域名；http(s) 与弹窗一致原样使用（不追加 x-oss-process） */
function resolveResultImageUrl(picUrl: string): string {
  const t = picUrl.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  return `https://bizyair-prod.oss-cn-shanghai.aliyuncs.com${t}`;
}

export function SelectableMediaItem({
  type,
  url,
  selectable,
  selected,
  onToggle,
  onClick,
  lockedPlaceholderSrc,
}: {
  type: 'image' | 'video' | 'audio' | 'text';
  url: string;
  selectable?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  onClick?: () => void;
  /** 仅展示占位图，禁用预览与勾选（如结果已过期） */
  lockedPlaceholderSrc?: string;
}) {
  const sizeClass = 'w-[212px] h-[212px]';

  if (lockedPlaceholderSrc) {
    return (
      <div
        className={cn(
          sizeClass,
          'relative shrink-0 rounded-lg overflow-hidden border border-[#334155] pointer-events-none select-none'
        )}
        role="img"
        aria-label="已过期"
      >
        <img
          src={lockedPlaceholderSrc}
          alt="已过期"
          className="h-full w-full object-contain bg-[#020617]"
          draggable={false}
        />
      </div>
    );
  }

  const containerClass = cn(
    'relative rounded-lg overflow-hidden border transition-all duration-200 group',
    selected ? 'border-[#6E29F6] ring-1 ring-[#6E29F6]' : 'border-[#334155] hover:border-[#475569]'
  );

  const renderContent = () => {
    switch (type) {
      case 'video':
        return <video src={url} controls className="w-full h-full object-contain bg-black/20" />;
      case 'audio':
        return (
          <div className="h-full flex items-center justify-center p-2 bg-[#020617]">
            <audio src={url} controls className="w-full" />
          </div>
        );
      case 'image': {
        const src = resolveResultImageUrl(url);
        if (!src) {
          return <div className="w-full h-full bg-black/20" />;
        }
        return (
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain bg-black/20 select-none"
          />
        );
      }
      case 'text': {
        const isRemote = isFetchableTextSource(url);
        const label = isRemote ? url.split('/').pop() || '文本文件' : '文本结果';
        return (
          <div className="h-full w-full bg-[#020617] p-4 flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-[#94A3B8]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </div>
            <span className="text-[11px] text-[#94A3B8] text-center break-all line-clamp-2 px-1">
              {label}
            </span>
          </div>
        );
      }
    }
  };

  return (
    <div className={cn(sizeClass, containerClass)}>
      {renderContent()}

      {/* Selection Checkbox */}
      {selectable && (
        <div
          className={cn(
            'absolute top-2 right-2 z-10 cursor-pointer transition-all duration-200',
            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          )}
          onClick={e => {
            e.stopPropagation();
            onToggle?.();
          }}
        >
          <div
            className={cn(
              'w-5 h-5 rounded-full border flex items-center justify-center transition-colors',
              selected
                ? 'bg-[#6E29F6] border-[#6E29F6]'
                : 'bg-black/20 border-white/40 hover:border-white/70'
            )}
          >
            {selected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
          </div>
        </div>
      )}

      {/* Selection / Preview Click Area */}
      {selectable ? (
        type !== 'audio' && (
          <div className="absolute inset-0 cursor-pointer" onClick={() => onToggle?.()} />
        )
      ) : (
        <div className="absolute inset-0 cursor-zoom-in" onClick={() => onClick?.()} />
      )}
    </div>
  );
}

function CallLogMaskedInlineCode() {
  return (
    <code className="bg-slate-800 px-1.5 py-0.5 rounded text-pink-400 font-mono text-[13px] border border-slate-600/80">
      {CALL_LOG_MASKED_FIELD_PLACEHOLDER}
    </code>
  );
}

function CallLogJsonPreview({ value, indentLevel = 0 }: { value: unknown; indentLevel?: number }) {
  const indent = '  '.repeat(indentLevel);
  const nextIndent = '  '.repeat(indentLevel + 1);

  if (isCallLogMaskedFieldValue(value)) {
    return <CallLogMaskedInlineCode />;
  }

  if (value === null) {
    return <span className="text-[#569cd6]">null</span>;
  }

  if (typeof value === 'boolean') {
    return <span className="text-[#569cd6]">{String(value)}</span>;
  }

  if (typeof value === 'number') {
    return <span className="text-[#b5cea8]">{String(value)}</span>;
  }

  if (typeof value === 'string') {
    return <span className="text-[#ce9178]">{JSON.stringify(value)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-[#d4d4d4]">[]</span>;
    }
    return (
      <>
        <span className="text-[#d4d4d4]">[</span>
        {'\n'}
        {value.map((item, index) => (
          <React.Fragment key={index}>
            {nextIndent}
            <CallLogJsonPreview value={item} indentLevel={indentLevel + 1} />
            {index < value.length - 1 ? <span className="text-[#d4d4d4]">,</span> : null}
            {'\n'}
          </React.Fragment>
        ))}
        {indent}
        <span className="text-[#d4d4d4]">]</span>
      </>
    );
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return <span className="text-[#d4d4d4]">{'{}'}</span>;
    }
    return (
      <>
        <span className="text-[#d4d4d4]">{'{'}</span>
        {'\n'}
        {entries.map(([key, item], index) => (
          <React.Fragment key={key}>
            {nextIndent}
            <span className="text-[#9cdcfe]">{JSON.stringify(key)}</span>
            <span className="text-[#d4d4d4]">: </span>
            <CallLogJsonPreview value={item} indentLevel={indentLevel + 1} />
            {index < entries.length - 1 ? <span className="text-[#d4d4d4]">,</span> : null}
            {'\n'}
          </React.Fragment>
        ))}
        {indent}
        <span className="text-[#d4d4d4]">{'}'}</span>
      </>
    );
  }

  return <span className="text-[#d4d4d4]">{String(value)}</span>;
}

export function CodeTab({
  title,
  content,
  onCopy,
  renderMaskedFields = false,
}: {
  title: string;
  content: any;
  onCopy: (text: string) => void;
  /** 为 true 时，脱敏字段以 inline code 样式展示（非 JSON 字符串引号包裹） */
  renderMaskedFields?: boolean;
}) {
  const useMaskedPreview =
    renderMaskedFields && typeof content !== 'string' && hasCallLogMaskedFieldInPayload(content);

  const codeStr =
    typeof content === 'string'
      ? content
      : JSON.stringify(
          useMaskedPreview ? replaceCallLogMaskedSentinelForCopy(content) : content,
          null,
          2
        );

  return (
    <div className="flex flex-col w-full">
      <div className="h-[36px] flex items-center justify-between px-2 mb-[12px]">
        <h2 className="font-['Inter'] text-[18px] font-semibold text-[#F1F5F9] leading-[28px]">
          {title}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onCopy(codeStr)}
          className="text-[#94A3B8] hover:text-white"
        >
          <Copy className="w-4 h-4" />
        </Button>
      </div>
      <div className="rounded-[8px] border border-[#334155] overflow-hidden bg-[#020617]">
        {useMaskedPreview ? (
          <pre className="m-0 p-[24px] bg-transparent font-mono text-[13px] leading-[1.5] whitespace-pre text-[#d4d4d4]">
            <CallLogJsonPreview value={content} />
          </pre>
        ) : (
          <SyntaxHighlighter
            language="json"
            style={vscDarkPlus}
            showLineNumbers
            customStyle={{
              margin: 0,
              padding: '24px',
              background: 'transparent',
              fontSize: '13px',
            }}
          >
            {codeStr}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
}
