import { createElement } from 'react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import remarkGfm from 'remark-gfm';
import styles from './MarkdownContentServer.module.css';

interface MarkdownContentServerProps {
  value?: string;
}

// rehypeRaw 会允许原始 HTML 进入渲染流程，因此这里通过标签白名单、
// 属性清洗和 URL 协议校验来阻断脚本、样式等注入风险。
const SAFE_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:'];
const SAFE_MEDIA_PROTOCOLS = ['http:', 'https:'];
const ALLOWED_HTML_TAGS = [
  'a',
  'blockquote',
  'br',
  'code',
  'del',
  'details',
  'div',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'img',
  'li',
  'ol',
  'p',
  'pre',
  'source',
  'span',
  'strong',
  'summary',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'ul',
  'video',
] as const;
const ALLOWED_HTML_TAG_SET = new Set<string>(ALLOWED_HTML_TAGS);
const BLOCKED_PROPS = new Set([
  'className',
  'dangerouslySetInnerHTML',
  'href',
  'innerHTML',
  'src',
  'srcDoc',
  'srcSet',
  'style',
]);

function isSafeUrl(value?: string, protocols = SAFE_PROTOCOLS) {
  if (!value) return false;
  if (value.startsWith('/') || value.startsWith('#')) return true;

  try {
    return protocols.includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function sanitizeHtmlProps(props: any) {
  const safeProps: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(props)) {
    if (key === 'node' || key === 'children') continue;
    if (BLOCKED_PROPS.has(key)) continue;
    if (key.toLowerCase().startsWith('on')) continue;

    safeProps[key] = value;
  }

  return safeProps;
}

function makeSafeElement(tagName: (typeof ALLOWED_HTML_TAGS)[number]) {
  return function SafeElement({ children, ...props }: any) {
    return createElement(tagName, sanitizeHtmlProps(props), children);
  };
}

const safeComponents = Object.fromEntries(
  ALLOWED_HTML_TAGS.filter(tag => !['a', 'img', 'source', 'video'].includes(tag)).map(tag => [
    tag,
    makeSafeElement(tag),
  ])
) as Components;

export default function MarkdownContentServer({ value = '' }: MarkdownContentServerProps) {
  if (!value) return null;

  return (
    <div
      className={styles.markdown}
      data-color-mode="dark"
      data-preview-mode="true"
      data-server-markdown="true"
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        allowedElements={ALLOWED_HTML_TAGS}
        allowElement={element => ALLOWED_HTML_TAG_SET.has(element.tagName)}
        unwrapDisallowed
        components={{
          ...safeComponents,
          a: ({ href, children, ...props }) => {
            if (!isSafeUrl(href)) return <>{children}</>;

            return (
              <a {...sanitizeHtmlProps(props)} href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            );
          },
          img: ({ src, alt, ...props }) => {
            if (!isSafeUrl(src, SAFE_MEDIA_PROTOCOLS)) return null;

            return <img {...sanitizeHtmlProps(props)} src={src} alt={alt || ''} loading="lazy" />;
          },
          source: ({ src, type, ...props }) => {
            if (!isSafeUrl(src, SAFE_MEDIA_PROTOCOLS)) return null;

            return <source {...sanitizeHtmlProps(props)} src={src} type={type} />;
          },
          video: ({ children, src, poster, ...props }) => {
            const safeProps = sanitizeHtmlProps(props);
            if (isSafeUrl(src, SAFE_MEDIA_PROTOCOLS)) {
              safeProps.src = src;
            }
            if (isSafeUrl(poster, SAFE_MEDIA_PROTOCOLS)) {
              safeProps.poster = poster;
            }

            return (
              <video
                {...safeProps}
                controls
                preload="metadata"
                playsInline
                className={styles.video}
              >
                {children}
              </video>
            );
          },
        }}
      >
        {value}
      </ReactMarkdown>
    </div>
  );
}
