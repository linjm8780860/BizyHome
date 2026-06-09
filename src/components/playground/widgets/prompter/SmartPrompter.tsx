import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useEditor, EditorContent, ReactRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Mention from '@tiptap/extension-mention';
import Placeholder from '@tiptap/extension-placeholder';
import { Node as ProseMirrorNode } from 'prosemirror-model';
import tippy, { Instance as TippyInstance } from 'tippy.js';
import { usePlaygroundStore } from '../../store';
import { MentionList, MentionListRef } from './MentionList';
import { isComponentVisible } from '../../utils/materials';
import dynamic from 'next/dynamic';
const MentionPreview = dynamic(() => import('./MentionPreview').then(mod => mod.MentionPreview), {
  ssr: false,
});
import { useMentionPreview } from './useMentionPreview';
import { cn } from '@/lib/utils';
import { setGlobalEditor, getSmartPrompterEditor } from './editorBridge';
import { getVideoSnapshotUrl } from '@/utils/utils';
import audioIcon from '@/assets/images/user_space/audioIcon.svg';

// 重新导出 editorBridge 中的方法，方便外部按原路径引用
export { insertMentionFromOutside, getSmartPrompterEditor } from './editorBridge';

const DraggableMention = Mention.extend({
  draggable: true,
  selectable: false,
});

export interface SmartPrompterProps {
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  value?: string;
  onChange?: (val: string) => void;
  maxVisibleLines?: number;
}

export const SmartPrompter: React.FC<SmartPrompterProps> = ({
  placeholder = '快输入您的创意吧...',
  className,
  disabled = false,
  value,
  onChange,
  maxVisibleLines,
}) => {
  const { assets, schema, uiState } = usePlaygroundStore();
  const lastSyncPrompt = useRef<string>('');
  const editorContainerRef = useRef<HTMLDivElement>(null);

  // 使用 mention preview hook
  const {
    hoveredMentionId,
    hoveredMentionEl,
    isPreviewVisible,
    getAssetByMentionId,
    onHoverPreview,
  } = useMentionPreview({
    disabled,
    assets,
    editorContainerRef,
  });

  // 使用 Ref 引用最新的 assets，避免 useEditor 频繁重载
  const assetsRef = useRef(assets);
  const placeholderRef = useRef(placeholder);

  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);

  useEffect(() => {
    placeholderRef.current = placeholder;
  }, [placeholder]);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: false,
          blockquote: false,
          bulletList: false,
          orderedList: false,
          codeBlock: false,
          bold: false,
          italic: false,
          strike: false,
        }),
        Placeholder.configure({
          placeholder: () => placeholderRef.current,
          showOnlyWhenEditable: false,
        }),
        DraggableMention.configure({
          deleteTriggerWithBackspace: true,
          HTMLAttributes: {
            class:
              'mention-pill inline-flex items-center gap-1 px-1.5 py-0.5 m-0.5 bg-slate-600 text-white rounded-md cursor-grab active:cursor-grabbing transition-colors text-xs font-medium leading-none h-[18px] align-middle whitespace-nowrap select-none',
            draggable: 'true',
          },
          renderText({ node }) {
            return node.attrs.label || node.attrs.id;
          },
          renderHTML({ options, node }) {
            const assets = usePlaygroundStore.getState().assets;
            const asset = assets.find(a => a.id === node.attrs.id);
            const labelText = node.attrs.label || node.attrs.id;

            const attrs = {
              ...options.HTMLAttributes,
              'data-type': 'mention',
              'data-id': node.attrs.id,
              'data-label': labelText,
              'data-mention-suggestion-char': '@',
            };

            if (asset && asset.url) {
              let imgSrc = asset.url;
              if (asset.type === 'video') {
                imgSrc = getVideoSnapshotUrl(asset.url);
              } else if (asset.type === 'audio') {
                imgSrc = audioIcon.src;
              }

              return [
                'span',
                attrs,
                [
                  'img',
                  {
                    src: imgSrc,
                    alt: '',
                    class:
                      'inline-block w-[11px] h-[11px] object-cover align-middle mr-1 pointer-events-none rounded-sm',
                  },
                ],
                labelText,
              ];
            }

            return ['span', attrs, labelText];
          },
          suggestion: {
            allowedPrefixes: null,
            command: ({ editor, range, props }) => {
              const nodeAfter = editor.view.state.selection.$to.nodeAfter;
              const overrideSpace = nodeAfter?.text?.startsWith(' ');
              if (overrideSpace) {
                range.to += 1;
              }
              editor
                .chain()
                .focus()
                .insertContentAt(range, [
                  {
                    type: 'mention',
                    attrs: props,
                  },
                  {
                    type: 'text',
                    text: ' ',
                  },
                ])
                .run();
            },
            items: ({ query }) => {
              const state = usePlaygroundStore.getState();
              const activeLayoutId = state.uiState.activeLayoutId;
              const prompterConfig = state.schema?.payloads?.find(
                (p: any) => p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
              )?.config;
              const isSupported = !!prompterConfig?.advanced_config?.reference_selector?.enable;

              if (!isSupported) {
                return [];
              }

              return assetsRef.current
                .filter(
                  item =>
                    item.status === 'done' &&
                    (item.refId.toLowerCase().includes(query.toLowerCase()) || query === '')
                )
                .slice(0, 10);
            },
            render: () => {
              let component: ReactRenderer<MentionListRef>;
              let popup: TippyInstance | null = null;

              const isSupported = () => {
                const state = usePlaygroundStore.getState();
                const activeLayoutId = state.uiState.activeLayoutId;
                const prompterConfig = state.schema?.payloads?.find(
                  (p: any) => p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
                )?.config;
                return !!prompterConfig?.advanced_config?.reference_selector?.enable;
              };

              return {
                onStart: props => {
                  if (!isSupported()) return;

                  component = new ReactRenderer(MentionList, {
                    props,
                    editor: props.editor,
                  });

                  if (!props.clientRect) return;

                  popup = tippy('body', {
                    getReferenceClientRect: props.clientRect as any,
                    appendTo: () => document.body,
                    content: component.element,
                    showOnCreate: true,
                    interactive: true,
                    trigger: 'manual',
                    placement: 'bottom-start',
                    onShow() {
                      if (typeof window !== 'undefined') {
                        (window as any)._isMentionPopupVisible = true;
                      }
                    },
                    onHidden() {
                      if (typeof window !== 'undefined') {
                        (window as any)._isMentionPopupVisible = false;
                      }
                    },
                  })[0];
                },

                onUpdate(props) {
                  if (!isSupported()) return;
                  component?.updateProps(props);
                  if (!props.clientRect) return;
                  popup?.setProps({
                    getReferenceClientRect: props.clientRect as any,
                  });
                },

                onKeyDown(props) {
                  if (!isSupported()) return false;
                  if (props.event.key === 'Escape') {
                    popup?.hide();
                    return true;
                  }
                  return component?.ref?.onKeyDown(props) || false;
                },

                onExit() {
                  if (!isSupported()) return;
                  if (typeof window !== 'undefined') {
                    (window as any)._isMentionPopupVisible = false;
                  }
                  popup?.destroy();
                  component?.destroy();
                },
              };
            },
          },
        }),
      ],
      content: value || '',
      editorProps: {
        handlePaste: (view, event) => {
          const text = event.clipboardData?.getData('text/plain');
          const html = event.clipboardData?.getData('text/html');
          // 如果纯粹是纯文本类型的粘贴，并且包含了多次换行（如点击复制按钮、从纯文本编辑器复制过来等）
          // 我们需要用 <p> 逐行保持，因为 ProseMirror 默认会在粘贴纯文本时把连续的换行压缩为一个段落
          if (text && !html && text.includes('\n')) {
            event.preventDefault();
            const escapeHtml = (str: string) =>
              str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const formattedHTML = text
              .split(/\r?\n/)
              .map(line => `<p>${escapeHtml(line)}</p>`)
              .join('');

            const currentEditor = getSmartPrompterEditor();
            if (currentEditor) {
              currentEditor.commands.insertContent(formattedHTML);
            }
            return true;
          }
          return false;
        },
        handleKeyDown: (view, event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            if (typeof window !== 'undefined' && (window as any)._isMentionPopupVisible) {
              return false;
            }
            event.preventDefault();
            const state = usePlaygroundStore.getState();
            if (state.uiState.isSubmitting) return true;

            const registry = Array.from(state.widgetRegistry.values());
            let isValid = true;
            for (const widget of registry) {
              if (widget.isValid && !widget.isValid().valid) {
                isValid = false;
                break;
              }
            }

            if (!isValid) return true;

            state
              .triggerSubmit()
              .then(() => {
                // vToast.success('任务已提交');
              })
              .catch(err => {
                console.error(err);
              });
            return true;
          }
          return false;
        },
      },
      onUpdate: ({ editor }) => {
        const html = editor.getHTML();
        lastSyncPrompt.current = html;
        if (onChange) {
          onChange(html);
        }
      },
      editable: !disabled,
      immediatelyRender: false,
    },
    []
  ); // 关键：依赖项为空，防止因 assets 变动（如进度条走动）导致编辑器销毁重建

  // 同步全局 editor 引用
  useEffect(() => {
    setGlobalEditor(editor);
    return () => {
      setGlobalEditor(null);
    };
  }, [editor]);

  useEffect(() => {
    // 当 placeholder 属性变更时，手动触发编辑器状态更新以重新渲染占位符
    if (editor && !editor.isDestroyed) {
      editor.view.dispatch(editor.state.tr);
    }
  }, [placeholder, editor]);

  // 处理内容外部同步 (例如翻译结果回填或初始化)
  useEffect(() => {
    if (editor && value !== undefined && value !== lastSyncPrompt.current) {
      editor.commands.setContent(value, { emitUpdate: false });
      lastSyncPrompt.current = value;
    }
  }, [value, editor]);

  // 处理 disabled 状态同步
  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [disabled, editor]);

  // 物理联动：当物料池中的图片被删除或模型不再支持引用时，自动清理编辑器中失效的引用节点
  useEffect(() => {
    if (!editor) return;

    const activeLayoutId = uiState.activeLayoutId;
    const prompterConfig = schema?.payloads?.find(
      (p: any) => p.component === 'prompter' && isComponentVisible(p, activeLayoutId)
    )?.config;
    const isSupported = !!prompterConfig?.advanced_config?.reference_selector?.enable;

    const idToRefId = new Map(assets.map(a => [a.id, a.refId]));
    const validAssetIds = new Set(assets.map(a => a.id));
    const { doc } = editor.state;

    const invalidPositions: number[] = [];
    const labelUpdates: { pos: number; node: ProseMirrorNode; newLabel: string }[] = [];
    let hasMentions = false;
    doc.descendants((node, pos) => {
      if (node.type.name !== 'mention') return;
      hasMentions = true;
      if (!isSupported || !validAssetIds.has(node.attrs.id)) {
        invalidPositions.push(pos);
        return;
      }
      const newLabel = idToRefId.get(node.attrs.id);
      if (newLabel != null && node.attrs.label !== newLabel) {
        labelUpdates.push({ pos, node, newLabel });
      }
    });

    if (!isSupported && hasMentions) {
      editor.commands.setContent('', { emitUpdate: false });
      lastSyncPrompt.current = '';
      if (onChange) onChange('');
      return;
    }

    if (invalidPositions.length === 0 && labelUpdates.length === 0) return;

    editor.commands.command(({ tr }) => {
      let modified = false;
      labelUpdates.forEach(({ pos, node, newLabel }) => {
        tr.setNodeMarkup(pos, null, { ...node.attrs, label: newLabel });
        modified = true;
      });
      invalidPositions
        .sort((a, b) => b - a)
        .forEach(pos => {
          const node = tr.doc.nodeAt(pos);
          if (node) {
            tr.delete(pos, pos + node.nodeSize);
            modified = true;
          }
        });
      return modified;
    });

    const html = editor.getHTML();
    lastSyncPrompt.current = html;
    if (onChange) onChange(html);
  }, [assets, editor, onChange, schema, uiState.activeLayoutId]);

  const clampedEditorHeight =
    typeof maxVisibleLines === 'number' && maxVisibleLines > 0
      ? `${maxVisibleLines * 20}px`
      : undefined;

  return (
    <div
      ref={editorContainerRef}
      onMouseDown={event => {
        if (!editor || editor.isDestroyed || disabled) return;

        const target = event.target as HTMLElement;
        if (target.closest('.ProseMirror')) return;

        event.preventDefault();
        editor.commands.focus('end');
      }}
      className={cn(
        'relative transition-all duration-300 min-h-[120px] flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm focus-within:ring-2 focus-within:ring-blue-500/40 focus-within:border-blue-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100',
        !disabled && 'cursor-text',
        disabled && 'bg-slate-50 text-slate-400 dark:bg-slate-900 cursor-not-allowed grayscale',
        className
      )}
    >
      <EditorContent
        editor={editor}
        className={cn(
          'outline-none flex-1 prose prose-sm max-w-none dark:prose-invert',
          clampedEditorHeight && 'overflow-hidden'
        )}
        style={
          clampedEditorHeight ? { maxHeight: clampedEditorHeight, lineHeight: '20px' } : undefined
        }
      />

      {/* Mention 预览：挂到 body，避免 Playground 外层 transform + overflow-hidden 把 fixed 裁切掉 */}
      {hoveredMentionId &&
        hoveredMentionEl &&
        createPortal(
          <MentionPreview
            asset={getAssetByMentionId(hoveredMentionId)!}
            anchorElement={hoveredMentionEl}
            isVisible={isPreviewVisible}
            onHoverPreview={onHoverPreview}
          />,
          document.body
        )}

      <style jsx global>{`
        .tiptap .mention-pill {
          background-color: #334155;
          color: white;
          border-radius: 6px;
          padding: 0 5px;
          margin: 0 2px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-weight: 500;
          box-shadow: 0 2px 4px -1px rgb(59 130 246 / 0.3);
          text-decoration: none;
          cursor: default;
          user-select: none;
          font-size: 12px;
          line-height: 1;
          height: 18px;
          white-space: nowrap;
          vertical-align: baseline;
          box-sizing: border-box;
        }
        .tiptap p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #adb5bd;
          pointer-events: none;
          height: 0;
        }
        .tiptap {
          outline: none !important;
        }
        .tiptap p {
          margin: 0;
        }
      `}</style>
    </div>
  );
};
