import React, { useState } from 'react';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import translateIcon from '@/assets/images/playground/translate.svg';
import translateHoverIcon from '@/assets/images/playground/translate-hover.svg';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePlaygroundStore } from '../../store/playgroundStore';
import { playgroundService } from '@/services/playgroundService';
import { cn } from '@/lib/utils';
import { isComponentVisible } from '../../utils/materials';

export const PromptTranslatorWidget: React.FC = () => {
  const { schema, formData, setPrompt, uiState } = usePlaygroundStore();
  const [isTranslating, setIsTranslating] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const activeLayoutId = uiState.activeLayoutId;
  const config = schema?.payloads?.find(
    (p: any) => p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
  )?.config?.advanced_config?.translator;
  if (!config?.enable) return null;

  const options = config.options || [
    { label: '中文', value: 'auto2zh' },
    { label: '英文', value: 'auto2en' },
  ];

  const handleTranslate = async (targetLang: string) => {
    if (!formData.prompt) return;
    setIsTranslating(true);
    setIsOpen(false);
    try {
      // 处理配置中可能的老属性
      let transType = targetLang;
      if (targetLang === 'zh-CN') transType = 'auto2zh';
      if (targetLang === 'en-US') transType = 'auto2en';
      // 1. 采用浏览器原生 DOMParser 方案：更安全地解析 Tiptap 渲染的富文本
      const htmlPrompt = formData.prompt || '';
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlPrompt, 'text/html');

      const mentionsMap = new Map<string, string>();
      let counter = 1;

      // 在 AST 层面抽取并替换真实的标签，彻底杜绝正则漏配错配
      const mentions = doc.querySelectorAll('span[data-type="mention"]');
      mentions.forEach(span => {
        // 使用单花括号占位符 {1}, {2}，防止双花括号在某些模型下被截断或改写
        const placeholder = `{${counter}}`;
        mentionsMap.set(placeholder, span.outerHTML);
        // 原地替换节点
        span.replaceWith(doc.createTextNode(placeholder));
        counter++;
      });

      // 提取转换化 HTML 中的纯文本部分
      const textWithPlaceholders = doc.body.innerHTML
        .replace(/<\/p>\s*<p>/g, '\n')
        .replace(/<br\s*\/?>/g, '\n')
        .replace(/<[^>]+>/g, ''); // 去除剩余全部 HTML 标签

      // 进行一次彻底的 HTML Entities 解码（保证大模型看到的是翻译前的干净文本，如 "&amp;" 变 "&"）
      const textarea = document.createElement('textarea');
      textarea.innerHTML = textWithPlaceholders;
      const promptToTranslate = textarea.value.trim();

      const response = await playgroundService.translate(transType, promptToTranslate);

      if (response?.translated) {
        const translatedText = response.translated;

        // 2. 将返回的清洗字符串，转义关键符号，防止 XSS 或破坏 Tiptap 引擎
        const escapeHtml = (str: string) =>
          str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

        // 重组 Tiptap 可识别的底层结构 段落 <p>
        let safeHtml = translatedText
          .split('\n')
          .map(line => `<p>${escapeHtml(line) || ''}</p>`)
          .join('');

        // 3. 将 {1}, {2} 精准安全地还原回 <span data-type="mention"...>
        mentionsMap.forEach((elementHtml, placeholder) => {
          const num = placeholder.match(/\d+/)?.[0];
          // 正则支持宽容匹配如 "{ 1 }" 等模型乱加空格的情形
          const regex = new RegExp(`\\{\\s*${num}\\s*\\}`, 'gi');
          safeHtml = safeHtml.replace(regex, elementHtml);
        });

        // 将最终安全的完整 HTML 压回富文本编辑器
        setPrompt(safeHtml);
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setIsTranslating(false);
    }
  };

  const isEmptyPrompt =
    !formData.prompt || formData.prompt.replace(/<[^>]*>?/gm, '').trim().length === 0;

  return (
    <TooltipProvider delayDuration={120}>
      <Tooltip>
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          {/* 用 span 承载 PopoverTrigger，避免与 TooltipTrigger 同时 asChild 抢同一个 DOM ref */}
          <PopoverTrigger asChild>
            <span className="inline-flex">
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="翻译"
                  disabled={isTranslating || isEmptyPrompt}
                  className="group inline-flex items-center justify-center w-[38px] h-[38px] rounded-xl bg-black disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isTranslating ? (
                    <Loader2 className="w-4 h-4 text-slate-200 animate-spin" />
                  ) : (
                    <span className="relative inline-block size-6 shrink-0">
                      <Image
                        src={translateIcon}
                        alt=""
                        width={24}
                        height={24}
                        className={cn(
                          'size-6 opacity-100 transition-opacity',
                          !isEmptyPrompt && 'group-hover:opacity-0'
                        )}
                      />
                      <Image
                        src={translateHoverIcon}
                        alt=""
                        width={24}
                        height={24}
                        className={cn(
                          'pointer-events-none absolute left-0 top-0 size-6 opacity-0 transition-opacity',
                          !isEmptyPrompt && 'group-hover:opacity-100'
                        )}
                      />
                    </span>
                  )}
                </button>
              </TooltipTrigger>
            </span>
          </PopoverTrigger>

          {options.length > 0 && (
            <PopoverContent
              align="center"
              className="w-fit rounded-xl p-1.5 shadow-lg bg-black border border-white/20 z-50"
            >
              <div className="flex flex-col gap-1">
                {options.map((opt: any) => (
                  <button
                    key={opt.value}
                    onClick={() => handleTranslate(opt.value)}
                    className="w-full text-left px-3 py-2 hover:bg-white/5 rounded-lg text-sm transition-colors text-slate-300 hover:text-white"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </PopoverContent>
          )}
        </Popover>

        <TooltipContent className="bg-slate-800 text-white dark:bg-slate-700 rounded-lg px-3 py-2 text-xs border-none shadow-xl mb-1 relative z-50">
          翻译
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700" />
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
