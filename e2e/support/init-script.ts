export const initScript = `
  window.__msgLog = window.__msgLog || [];
  window.addEventListener('message', (event) => {
    const d = event.data;
    if (d && typeof d === 'object' && d.type) {
      window.__msgLog.push({
        type: d.type,
        method: d.method,
        enabled: d.enabled,
        payload: d.payload,
        timestamp: Date.now()
      });
    }
  });
`;
