'use client';

import React from 'react';

interface EditorConfirmDialogProps {
  open: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  zIndex?: number;
}

export const EditorConfirmDialog: React.FC<EditorConfirmDialogProps> = ({
  open,
  message,
  onConfirm,
  onCancel,
  zIndex = 100001,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/50"
      style={{ zIndex }}
      onClick={onCancel}
    >
      <div
        className="bg-[#2A2A2A] rounded-lg shadow-xl max-w-md w-[90%] sm:w-[80%] p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="text-white mb-6 text-sm sm:text-base">{message}</div>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
};
