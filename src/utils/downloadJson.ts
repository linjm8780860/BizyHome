export const downloadJson = (json: any, filename?: string) => {
  const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;

  let downloadName = 'workflow.json';
  if (filename) {
    const sanitized = filename.replace(/[^\w\u4e00-\u9fa5-]/g, '_');
    downloadName = sanitized.endsWith('.json') ? sanitized : `${sanitized}.json`;
  }

  a.download = downloadName;
  a.click();
  URL.revokeObjectURL(url);
};
