'use client';

import React, { useCallback, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { API_DOC_ENUM_JSON_END, API_DOC_ENUM_JSON_START } from './utils/apiDocUtils';

interface MarkdownRendererProps {
  content: string;
  currentPlatform?: string;
}

const getCellChildren = (cell: React.ReactNode): React.ReactNode => {
  if (React.isValidElement(cell)) return (cell.props as any).children;
  return cell;
};

const stringifyCellContent = (cell: React.ReactNode): string => {
  const walk = (node: React.ReactNode): string => {
    if (node == null || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(walk).join('');
    if (React.isValidElement(node)) {
      return walk((node.props as any).children);
    }
    return '';
  };
  return walk(getCellChildren(cell));
};

const ParameterDescription: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const baseClass = 'text-[12px] text-[rgba(148,163,184,1)] leading-[160%]';
  const flat = stringifyCellContent(children);
  const startIdx = flat.indexOf(API_DOC_ENUM_JSON_START);
  const endIdx = flat.indexOf(API_DOC_ENUM_JSON_END);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return <div className={baseClass}>{children}</div>;
  }

  const jsonStr = flat.slice(startIdx + API_DOC_ENUM_JSON_START.length, endIdx);
  let tail = flat.slice(endIdx + API_DOC_ENUM_JSON_END.length).trimStart();
  tail = tail.replace(/^<br\s*\/?>/i, '').trim();

  let items: string[] = [];
  try {
    const parsed = JSON.parse(jsonStr) as unknown;
    if (!Array.isArray(parsed)) {
      return <div className={baseClass}>{children}</div>;
    }
    items = parsed.map(v => String(v)).filter(s => s.length > 0);
  } catch {
    return <div className={baseClass}>{children}</div>;
  }

  return (
    <div className={baseClass}>
      <div className="flex flex-wrap items-center gap-x-[6px] gap-y-[4px] mb-[6px] text-[12px] text-[rgba(148,163,184,1)] leading-[160%]">
        <span className="shrink-0">枚举值：</span>
        {items.map((v, i) => (
          <span
            key={`${i}-${v}`}
            className="inline-flex items-center px-[6px] py-[1px] rounded-full border border-[rgba(148,163,184,0.35)] text-[12px] text-[rgba(148,163,184,1)] leading-[160%] shrink-0"
          >
            {v}
          </span>
        ))}
      </div>
      {tail ? <div>{tail}</div> : null}
    </div>
  );
};

interface ParameterRow {
  name: React.ReactNode;
  type: React.ReactNode;
  description: React.ReactNode;
  required: boolean;
  level: number;
  displayName: string;
  children: ParameterRow[];
}

const buildTree = (rows: any[]): ParameterRow[] => {
  const tree: ParameterRow[] = [];
  const stack: { level: number; children: ParameterRow[] }[] = [{ level: -1, children: tree }];

  rows.forEach(row => {
    const newNode: ParameterRow = { ...row, children: [] };
    while (stack.length > 1 && stack[stack.length - 1].level >= row.level) {
      stack.pop();
    }
    stack[stack.length - 1].children.push(newNode);
    stack.push(newNode);
  });

  return tree;
};

const ParameterNode: React.FC<{ node: ParameterRow; level?: number }> = ({ node, level = 0 }) => {
  return (
    <div
      className={cn(
        'w-full flex flex-col bg-[rgba(15,23,42,1)] rounded-[8px]',
        node.children && node.children.length > 0 && 'pb-[8px]'
      )}
    >
      {/* 字段主卡片 */}
      <div className="w-full rounded-[8px] bg-[rgba(15,23,42,1)] p-[12px] flex flex-col justify-center gap-[8px] transition-all hover:bg-[rgba(30,41,59,0.5)]">
        <div className="flex flex-row flex-nowrap items-center gap-[8px]">
          <div className="px-[6px] h-[18px] rounded-[2px] border border-[rgba(110,41,246,0.5)] bg-[rgba(110,41,246,0.2)] flex justify-center items-center">
            <span className="text-[12px] text-[rgba(230,217,255,1)] font-[590]">
              {node.displayName}
            </span>
          </div>
          <div className="px-[8px] h-[18px] rounded-[2px] bg-[rgba(30,41,59,1)] flex justify-center items-center">
            <span className="text-[12px] text-[rgba(148,163,184,1)] font-[590]">{node.type}</span>
          </div>
          {node.required && (
            <div className="px-[6px] h-[18px] rounded-[22px] bg-[rgba(255,77,79,0.2)] flex justify-center items-center">
              <span className="text-[10px] text-[rgba(255,77,79,1)] font-[590]">必填</span>
            </div>
          )}
        </div>
        {node.description && <ParameterDescription>{node.description}</ParameterDescription>}
      </div>

      {/* 子字段容器：引导线连贯 */}
      {node.children && node.children.length > 0 && (
        <div className="flex flex-col gap-[8px] ml-[24px] border-l border-[rgba(71,85,105,1)] pl-[7px]">
          {node.children.map((child, idx) => (
            <ParameterNode key={idx} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

const isLanguageMismatch = (
  lang: string | undefined,
  currentPlatform: string | undefined
): boolean => {
  if (!lang || !currentPlatform) {
    return false;
  }
  const p = currentPlatform.toLowerCase();
  const l = lang.toLowerCase();

  let mismatch = false;
  if (l === 'json' || l === 'http' || l === 'text' || l === 'plaintext') {
    mismatch = false;
  } else if (p === 'python') {
    mismatch = l !== 'python';
  } else if (p === 'js' || p === 'javascript') {
    mismatch = !['js', 'javascript', 'ts', 'typescript'].includes(l);
  } else if (p === 'curl') {
    mismatch = l !== 'curl' && l !== 'bash' && l !== 'shell';
  }

  return mismatch;
};

const mapLanguage = (lang: string) => {
  const l = lang.toLowerCase();
  if (l === 'curl') return 'bash';
  return l;
};

type CodeElementProps = { className?: string; children?: React.ReactNode };

interface MarkdownCodeBlockProps {
  languageLabel: string;
  displayLang: string;
  codeText: string;
}

type MarkdownCodeRendererProps = React.HTMLAttributes<HTMLElement> & {
  inline?: boolean;
  children?: React.ReactNode;
};

const MarkdownCodeBlock: React.FC<MarkdownCodeBlockProps> = ({
  languageLabel,
  displayLang,
  codeText,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    void navigator.clipboard.writeText(codeText);
    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  }, [codeText]);

  return (
    <div className="w-full rounded-[8px] border border-[rgba(30,41,59,1)] bg-[rgba(15,23,42,1)] p-[16px] group">
      <div className="w-full flex justify-between items-center mb-[12px]">
        <span className="text-[14px] text-[rgba(226,232,240,1)] uppercase">{languageLabel}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-[4px] px-[8px] py-[4px] rounded-[8px] hover:bg-[rgba(30,41,59,1)] transition-colors"
        >
          {copied ? (
            <Check size={14} className="text-green-500" />
          ) : (
            <Copy size={14} className="text-slate-400" />
          )}
          <span className="text-[12px] text-[rgba(241,245,249,1)]">
            {copied ? '已复制' : '复制代码'}
          </span>
        </button>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={displayLang}
        PreTag="div"
        showLineNumbers={true}
        customStyle={{
          background: 'transparent',
          padding: 0,
          margin: 0,
          fontSize: '13px',
        }}
        lineNumberStyle={{
          minWidth: '2.5em',
          paddingRight: '1em',
          color: 'rgba(148,163,184,0.5)',
          textAlign: 'right',
        }}
      >
        {codeText}
      </SyntaxHighlighter>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, currentPlatform }) => {
  return (
    <div className="text-[rgba(241,245,249,1)] font-['PingFang_SC']">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSlug]}
        components={{
          h1: ({ id, children }) => (
            <h1 id={id} className="text-[24px] font-semibold mb-[20px] text-center scroll-mt-24">
              {children}
            </h1>
          ),
          h2: ({ id, children }) => (
            <div
              id={id}
              className="w-full flex flex-row flex-nowrap justify-start items-center mt-[40px] mb-[20px] scroll-mt-24"
            >
              <div className="w-full text-[24px] font-semibold text-[rgba(255,255,255,1)] leading-[26px]">
                {children}
              </div>
            </div>
          ),
          h3: ({ id, children }) => (
            <div
              id={id}
              className="w-full flex flex-row flex-nowrap justify-start items-center mt-[24px] mb-[12px] scroll-mt-24"
            >
              <div className="w-[2px] h-[23px] rounded-[99px] bg-[rgba(110,41,246,1)] mr-[8px]"></div>
              <div className="text-[16px] font-semibold text-[rgba(241,245,249,1)] leading-[26px]">
                {children}
              </div>
            </div>
          ),
          h4: ({ children }) => (
            <h4 className="text-[14px] font-medium text-[rgba(148,163,184,1)] mb-[12px]">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="text-[14px] leading-[26px] text-[rgba(241,245,249,1)] mb-[16px]">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 mb-4 text-slate-300 space-y-2">{children}</ul>
          ),
          li: ({ children }) => <li className="text-[14px] leading-[24px]">{children}</li>,
          a: ({ children, href }) => (
            <a
              href={href}
              className="text-[rgba(110,41,246,1)] hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),

          pre({ children }) {
            const childrenArray = React.Children.toArray(children);
            const codeElement = childrenArray.find(
              (child): child is React.ReactElement<CodeElementProps> => React.isValidElement(child)
            );

            if (codeElement) {
              const className = codeElement.props.className ?? '';
              const langMatch = /language-(\w+)/.exec(className);
              if (langMatch) {
                const lang = langMatch[1];
                if (isLanguageMismatch(lang, currentPlatform)) {
                  return null;
                }
              }
            }
            return <div className="relative mb-[20px]">{children}</div>;
          },

          code({ inline, className, children, ...props }: MarkdownCodeRendererProps) {
            const match = /language-(\w+)/.exec(className || '');
            const lang = match ? match[1] : undefined;

            if (!inline && isLanguageMismatch(lang, currentPlatform)) {
              return null;
            }

            if (!inline && match) {
              const codeText = String(children).replace(/\n$/, '');
              return (
                <MarkdownCodeBlock
                  languageLabel={match[1]}
                  displayLang={mapLanguage(match[1])}
                  codeText={codeText}
                />
              );
            }
            return (
              <code className={cn('bg-slate-800 px-1 rounded text-pink-400', className)} {...props}>
                {children}
              </code>
            );
          },

          table({ children }) {
            return <div className="w-full flex flex-col gap-[8px] my-[20px]">{children}</div>;
          },
          thead: () => null,
          tbody: ({ children }) => {
            const trs = React.Children.toArray(children).filter(child =>
              React.isValidElement(child)
            );

            const rowsData = trs
              .map(tr => {
                const cells = React.Children.toArray((tr as any).props.children).filter(c =>
                  React.isValidElement(c)
                );
                if (cells.length < 2) return null;

                const nameCell = cells[0];
                const typeCell = cells[1];
                const isFourCols = cells.length === 4;
                const isThreeCols = cells.length === 3;

                const requiredCell = isFourCols ? cells[2] : null;
                const descCell = isFourCols ? cells[3] : isThreeCols ? cells[2] : null;

                const fullText = stringifyCellContent(nameCell);
                const indentMatch = fullText.match(/^([\s\u00A0]+)/);
                let level = indentMatch ? Math.floor(indentMatch[0].length / 2) : 0;

                const cleanText = fullText.trim();
                const dotParts = cleanText.split('.');
                if (level === 0 && dotParts.length > 1) {
                  level = dotParts.length - 1;
                }

                const displayName =
                  level > 0 && dotParts.length > 1 ? dotParts[dotParts.length - 1] : cleanText;

                return {
                  name: getCellChildren(nameCell),
                  type: getCellChildren(typeCell),
                  description: descCell ? getCellChildren(descCell) : null,
                  required: requiredCell
                    ? stringifyCellContent(requiredCell).includes('是')
                    : false,
                  level,
                  displayName,
                };
              })
              .filter(Boolean);

            if (rowsData.length === 0) return <tbody>{children}</tbody>;

            const tree = buildTree(rowsData);
            return (
              <div className="w-full flex flex-col gap-[8px]">
                {tree.map((node, i) => (
                  <ParameterNode key={i} node={node} />
                ))}
              </div>
            );
          },
          tr: ({ children }) => <>{children}</>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
