'use client';

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from 'react';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface MaterialImage {
  material_idx: number;
  url: string; // 缩略图
  fullUrl?: string; // 大图，未提供时用 url
  name?: string;
}

export type ContentSegment =
  | { meta_type: 'text'; text: string }
  | { meta_type: 'image'; text: ''; material_ref: { material_idx: number } };

export interface RichTextEditorRef {
  getContent: () => ContentSegment[];
  openPicker: () => void;
}

interface Props {
  /** 接口返回的图片列表 */
  images: MaterialImage[];
  /** 初始内容 */
  defaultValue?: ContentSegment[];
  placeholder?: string;
  onChange?: (value: ContentSegment[]) => void;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const PLACEHOLDER_TEXT = '输入描述，输入 @ 插入图片';
const IMG_THUMB_SIZE = 28; // px，行内缩略图尺寸

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** 从 contenteditable 的 DOM 序列化为 ContentSegment[] */
function serializeDOM(container: HTMLElement): ContentSegment[] {
  const segments: ContentSegment[] = [];

  const flush = (text: string) => {
    const cleaned = text.replaceAll('\u200B', '');
    if (!cleaned) return;
    const last = segments[segments.length - 1];
    if (last && last.meta_type === 'text') {
      last.text += cleaned;
    } else {
      segments.push({ meta_type: 'text', text: cleaned });
    }
  };

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      flush(node.textContent ?? '');
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (el.tagName === 'IMG' && el.dataset.materialIdx !== undefined) {
        segments.push({
          meta_type: 'image',
          text: '',
          material_ref: { material_idx: Number(el.dataset.materialIdx) },
        });
      } else if (el.dataset.pad) {
        // 图片前后的视觉间距节点，序列化时忽略
      } else if (el.tagName === 'BR') {
        flush('\n');
      } else {
        el.childNodes.forEach(walk);
        // block 元素后加换行（div/p）
        if (['DIV', 'P'].includes(el.tagName)) flush('\n');
      }
    }
  };

  container.childNodes.forEach(walk);

  // 去掉末尾多余换行
  if (segments.length > 0) {
    const last = segments[segments.length - 1];
    if (last.meta_type === 'text') {
      last.text = last.text.replace(/\n+$/, '');
      if (!last.text) segments.pop();
    }
  }

  return segments;
}

/** 将 ContentSegment[] 渲染为 DOM（用于初始化或外部数据同步） */
function segmentsToHTML(segments: ContentSegment[], images: MaterialImage[]): string {
  return segments
    .map(seg => {
      if (seg.meta_type === 'text') {
        return seg.text
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br>');
      }
      const img = images.find(i => i.material_idx === seg.material_ref.material_idx);
      if (!img) return '';
      return buildImgTag(img);
    })
    .join('');
}

function buildImgTag(img: MaterialImage): string {
  return `<img
    src="${img.url}"
    data-material-idx="${img.material_idx}"
    data-full-url="${img.fullUrl ?? img.url}"
    draggable="true"
    class="rich-editor-thumb"
    style="width:${IMG_THUMB_SIZE}px;height:${IMG_THUMB_SIZE}px;display:inline-block;vertical-align:middle;border-radius:4px;cursor:grab;user-select:none;object-fit:cover;"
    alt="${img.name ?? `图片${img.material_idx}`}"
  />`;
}

// ─── ImagePicker ─────────────────────────────────────────────────────────────

interface ImagePickerProps {
  images: MaterialImage[];
  position: { top: number; left: number };
  onSelect: (img: MaterialImage) => void;
  onClose: () => void;
}

function ImagePicker({ images, position, onSelect, onClose }: ImagePickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const activeItemRef = useRef<HTMLButtonElement>(null);

  // 点击外部关闭
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [onClose]);

  // 键盘上下选择 + Enter 确认
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx(i => Math.min(i + 1, images.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx(i => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (images[activeIdx]) onSelect(images[activeIdx]);
      }
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [activeIdx, images, onSelect]);

  // 高亮项滚动到可见区域
  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  return (
    <div
      ref={ref}
      style={{ top: position.top, left: position.left }}
      className="absolute z-50 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xl py-1 w-56 max-h-64 overflow-y-auto"
    >
      {images.length === 0 ? (
        <p className="text-xs text-zinc-400 py-3 text-center">暂无图片</p>
      ) : (
        images.map((img, i) => (
          <button
            key={img.material_idx}
            ref={i === activeIdx ? activeItemRef : null}
            onMouseDown={e => {
              e.preventDefault();
              onSelect(img);
            }}
            onMouseEnter={() => setActiveIdx(i)}
            className={[
              'flex items-center gap-3 w-full px-3 py-2 text-left transition-colors',
              i === activeIdx
                ? 'bg-blue-50 dark:bg-blue-900/30'
                : 'hover:bg-zinc-50 dark:hover:bg-zinc-700/50',
            ].join(' ')}
          >
            <img
              src={img.url}
              alt={img.name ?? `图片${img.material_idx}`}
              className="w-9 h-9 rounded-md object-cover flex-shrink-0"
            />
            <span className="text-sm text-zinc-700 dark:text-zinc-200 truncate">
              {img.name ?? `图片${img.material_idx}`}
            </span>
          </button>
        ))
      )}
    </div>
  );
}

// ─── HoverPreview ─────────────────────────────────────────────────────────────

interface HoverPreviewProps {
  src: string;
  position: { top: number; left: number };
}

function HoverPreview({ src, position }: HoverPreviewProps) {
  return (
    <div
      style={{ top: position.top, left: position.left }}
      className="fixed z-50 pointer-events-none"
    >
      <img
        src={src}
        className="max-w-[240px] max-h-[240px] rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-700 object-contain bg-white dark:bg-zinc-900"
        alt="preview"
      />
    </div>
  );
}

// ─── RichTextEditor ───────────────────────────────────────────────────────────

const RichTextEditor = forwardRef<RichTextEditorRef, Props>(function RichTextEditor(
  { images, defaultValue, placeholder = PLACEHOLDER_TEXT, onChange },
  ref
) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [picker, setPicker] = useState<{ top: number; left: number } | null>(null);
  const [preview, setPreview] = useState<{ src: string; top: number; left: number } | null>(null);

  // drag state
  const dragSrcRef = useRef<HTMLImageElement | null>(null);

  // ── 打开图片选择面板（供外部按钮调用） ──────────────────────────────────
  const openPicker = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;

    // 优先用已保存的光标位置，否则把光标移到编辑器末尾
    const sel = window.getSelection();
    if (!savedRangeRef.current || !editor.contains(sel?.anchorNode ?? null)) {
      editor.focus();
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
      savedRangeRef.current = range.cloneRange();
    }

    const range = savedRangeRef.current;
    const rect = range.getBoundingClientRect();
    const containerRect = editor.getBoundingClientRect();

    // 如果 range 没有尺寸（空编辑器），fallback 到编辑器左下角
    const top = rect.height > 0 ? rect.bottom - containerRect.top + 6 : containerRect.height + 6;
    const left =
      rect.height > 0 ? Math.min(rect.left - containerRect.left, containerRect.width - 288) : 0;

    setPicker({ top, left });
  }, []);

  // ── 暴露 getContent / openPicker ─────────────────────────────────────────
  useImperativeHandle(ref, () => ({
    getContent: () => (editorRef.current ? serializeDOM(editorRef.current) : []),
    openPicker,
  }));

  // ── 初始化内容 ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!editorRef.current || !defaultValue?.length) return;
    editorRef.current.innerHTML = segmentsToHTML(defaultValue, images);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── 当 images 列表变化时，同步更新编辑器内已插入的缩略图 ──────────────
  useEffect(() => {
    if (!editorRef.current) return;
    const thumbs = editorRef.current.querySelectorAll<HTMLImageElement>('img[data-material-idx]');
    thumbs.forEach(thumb => {
      const idx = Number(thumb.dataset.materialIdx);
      const match = images.find(i => i.material_idx === idx);
      if (match) {
        thumb.src = match.url;
        thumb.dataset.fullUrl = match.fullUrl ?? match.url;
      } else {
        // 图片已从接口中删除 → 移除该节点
        thumb.remove();
      }
    });
    triggerOnChange();
  }, [images]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── onChange ─────────────────────────────────────────────────────────────
  const triggerOnChange = useCallback(() => {
    if (!editorRef.current || !onChange) return;
    onChange(serializeDOM(editorRef.current));
  }, [onChange]);

  // ── 保存光标位置 ─────────────────────────────────────────────────────────
  const saveRange = useCallback(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  }, []);

  // ── 恢复光标位置 ─────────────────────────────────────────────────────────
  const restoreRange = useCallback(() => {
    const range = savedRangeRef.current;
    if (!range) return;
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(range);
  }, []);

  // ── 在光标处插入图片 ─────────────────────────────────────────────────────
  const insertImage = useCallback(
    (img: MaterialImage) => {
      restoreRange();
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;

      const range = sel.getRangeAt(0);

      // 删除触发 @ 的字符
      const startContainer = range.startContainer;
      if (startContainer.nodeType === Node.TEXT_NODE) {
        const text = startContainer.textContent ?? '';
        const offset = range.startOffset;
        if (text[offset - 1] === '@') {
          startContainer.textContent = text.slice(0, offset - 1) + text.slice(offset);
          range.setStart(startContainer, offset - 1);
          range.collapse(true);
        }
      }

      // 创建图片元素
      const imgEl = document.createElement('img');
      imgEl.src = img.url;
      imgEl.dataset.materialIdx = String(img.material_idx);
      imgEl.dataset.fullUrl = img.fullUrl ?? img.url;
      imgEl.draggable = true;
      imgEl.className = 'rich-editor-thumb';
      imgEl.style.cssText = `width:${IMG_THUMB_SIZE}px;height:${IMG_THUMB_SIZE}px;display:inline-block;vertical-align:middle;border-radius:4px;cursor:grab;user-select:none;object-fit:cover;`;
      imgEl.alt = img.name ?? `图片${img.material_idx}`;

      range.deleteContents();

      // 图片前后各插入一个带标记的空格节点，仅用于视觉间距，序列化时会被忽略
      const mkPad = () => {
        const s = document.createElement('span');
        s.dataset.pad = '1';
        s.style.cssText = 'user-select:none;';
        s.textContent = ' ';
        return s;
      };
      const padBefore = mkPad();
      const padAfter = mkPad();

      // 先插入前置空格，再用 DOM 操作在其后依次插入图片、后置空格
      range.insertNode(padBefore);
      padBefore.after(imgEl);
      imgEl.after(padAfter);

      // 在 padAfter 后插入一个普通文本节点作为光标落点，
      // 避免光标停在 user-select:none 的 span 内导致输入法异常
      const cursor = document.createTextNode('\u200B');
      padAfter.after(cursor);

      // 光标移到文本节点起始位置（零宽字符之后）
      range.setStart(cursor, 1);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);

      setPicker(null);
      triggerOnChange();
      editorRef.current?.focus();
    },
    [restoreRange, triggerOnChange]
  );

  // ── keydown：检测 @ ──────────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === '@') {
        saveRange();
        // 等输入完成后计算位置
        requestAnimationFrame(() => {
          const sel = window.getSelection();
          if (!sel || !sel.rangeCount) return;
          const rect = sel.getRangeAt(0).getBoundingClientRect();
          const containerRect = editorRef.current!.getBoundingClientRect();
          setPicker({
            top: rect.bottom - containerRect.top + 6,
            left: Math.min(rect.left - containerRect.left, containerRect.width - 288),
          });
        });
      } else if (e.key === 'Escape') {
        setPicker(null);
      }
    },
    [saveRange]
  );

  // ── input 事件：触发 onChange ────────────────────────────────────────────
  const handleInput = useCallback(() => {
    triggerOnChange();
  }, [triggerOnChange]);

  // ── 鼠标移到缩略图：显示大图预览 ────────────────────────────────────────
  const handleMouseOver = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG' && target.dataset.materialIdx !== undefined) {
      const rect = target.getBoundingClientRect();
      setPreview({
        src: target.dataset.fullUrl ?? (target as HTMLImageElement).src,
        top: rect.top - 10,
        left: rect.right + 8,
      });
    }
  }, []);

  const handleMouseOut = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG' && target.dataset.materialIdx !== undefined) {
      setPreview(null);
    }
  }, []);

  // ── 拖拽排序 ────────────────────────────────────────────────────────────
  const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG' && target.dataset.materialIdx !== undefined) {
      dragSrcRef.current = target as HTMLImageElement;
      e.dataTransfer.effectAllowed = 'move';
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const src = dragSrcRef.current;
      if (!src) return;

      // 找到 drop 位置最近的节点
      const range = document.caretRangeFromPoint?.(e.clientX, e.clientY);
      if (!range) return;

      src.remove();
      range.insertNode(src);

      // 光标移到图片后面
      range.setStartAfter(src);
      range.collapse(true);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);

      dragSrcRef.current = null;
      triggerOnChange();
    },
    [triggerOnChange]
  );

  const handleDragEnd = useCallback(() => {
    dragSrcRef.current = null;
  }, []);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="relative">
      {/* 编辑区 */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        onMouseUp={saveRange}
        onKeyUp={saveRange}
        onMouseOver={handleMouseOver}
        onMouseOut={handleMouseOut}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
        data-placeholder={placeholder}
        className={[
          'relative min-h-[96px] max-h-[320px] overflow-y-auto',
          'w-full rounded-xl border border-zinc-200 dark:border-zinc-700',
          'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100',
          'px-3 py-2 text-sm leading-6 outline-none',
          'focus:ring-2 focus:ring-blue-500 focus:border-transparent',
          'transition-shadow',
          // placeholder via CSS
          'empty:before:content-[attr(data-placeholder)]',
          'empty:before:text-zinc-400 empty:before:pointer-events-none',
          'empty:before:absolute empty:before:top-2 empty:before:left-3',
        ].join(' ')}
      />

      {/* 图片选择面板 */}
      {picker && (
        <ImagePicker
          images={images}
          position={picker}
          onSelect={insertImage}
          onClose={() => setPicker(null)}
        />
      )}

      {/* hover 大图预览 */}
      {preview && <HoverPreview src={preview.src} position={preview} />}
    </div>
  );
});

export default RichTextEditor;
