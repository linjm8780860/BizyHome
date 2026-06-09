import type { Editor } from '@tiptap/core';

// 全局 editor 引用，供外部组件（如工具栏 @ 按钮）插入 mention
let _globalEditorRef: Editor | null = null;

export function setGlobalEditor(editor: Editor | null) {
  _globalEditorRef = editor;
}

export function getSmartPrompterEditor(): Editor | null {
  return _globalEditorRef;
}

export function insertMentionFromOutside(id: string, label: string) {
  const editor = _globalEditorRef;
  if (!editor || editor.isDestroyed) return;
  editor
    .chain()
    .focus()
    .insertContent([
      { type: 'mention', attrs: { id, label } },
      { type: 'text', text: ' ' },
    ])
    .run();
}
