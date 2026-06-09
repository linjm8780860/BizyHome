import React from 'react';

interface PublishChoiceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onPublishWorkflow: () => void;
  onPublishAIApp: () => void;
}

const PublishChoiceDialog = ({
  isOpen,
  onClose,
  onPublishWorkflow,
  onPublishAIApp,
}: PublishChoiceDialogProps) => {
  if (!isOpen) return null;

  return (
    <div
      className="w-screen h-screen flex justify-center items-center fixed top-0 left-0 z-50 bg-black/90"
      onClick={onClose}
    >
      <div className="w-96" onClick={e => e.stopPropagation()}>
        <h2 className="text-center text-2xl font-bold">发布到社区</h2>
        <p className="text-center text-sm text-gray-400 mt-4">选择你想要的发布方式</p>
        <div className="flex justify-center items-center gap-4 mt-8">
          <div
            onClick={onPublishWorkflow}
            className="flex flex-col items-center gap-2 cursor-pointer hover:scale-105 transition-all duration-300 p-10 bg-blue-900/20 rounded-xl border border-slate-700"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-blue-800 to-blue-400 flex justify-center items-center rounded-xl">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <h3 className="text-sm font-bold">发布工作流</h3>
          </div>
          <div
            onClick={onPublishAIApp}
            className="flex flex-col items-center gap-2 cursor-pointer hover:scale-105 transition-all duration-300 p-10 bg-purple-900/20 rounded-xl border border-slate-700"
          >
            <div className="w-24 h-24 bg-gradient-to-bl from-purple-800 to-purple-400 flex justify-center items-center rounded-xl">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 8c.5 0 1-.2 1.4-.6.4-.4.6-.9.6-1.4s-.2-1-.6-1.4c-.4-.4-.9-.6-1.4-.6s-1 .2-1.4.6c-.4.4-.6.9-.6 1.4s.2 1 .6 1.4c.4.4.9.6 1.4.6z" />
                <path d="m22 17.4-7-1.9-4 3.8-1-10.8 4.6 5.7 7.4.8z" />
                <path d="M15 20c-2.9.9-5.9-.2-7.9-2.5L2 11" />
              </svg>
            </div>
            <h3 className="text-sm font-bold">发布AI应用</h3>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublishChoiceDialog;
