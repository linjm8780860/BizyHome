import { Page } from '@playwright/test';
import { IFRAME_MESSAGES } from './iframe-protocol';

/**
 * 与 comfy-ui 内 clientFetch 拉草稿详情一致；比监听 functionResult/loadWorkflow 更稳
 *（避免 iframe 上报格式与 __msgLog 不一致或时序问题）。
 */
export async function gotoComfyUiAndWaitForDraftDetail(page: Page, url: string) {
  await Promise.all([
    page.waitForResponse(
      r =>
        /\/comfy\/draft\/[^/]+\/detail/.test(r.url()) && r.request().method() === 'GET' && r.ok(),
      { timeout: 45000 }
    ),
    page.goto(url),
  ]);
}

export async function waitForExportMode(page: Page, enabled: boolean, timeoutMs = 15000) {
  return page.waitForFunction(
    args => {
      const logs = (window as any).__msgLog || [];
      return logs.some(
        (msg: any) =>
          msg.type === args.type &&
          (msg.enabled === args.enabled || msg.payload?.enabled === args.enabled)
      );
    },
    { type: IFRAME_MESSAGES.EXPORT_MODE_CHANGED, enabled },
    { timeout: timeoutMs }
  );
}

export async function waitForFunctionResult(page: Page, method: string, timeoutMs = 15000) {
  const resultType = IFRAME_MESSAGES.FUNCTION_RESULT;
  return page.waitForFunction(
    args => {
      const logs = (window as any).__msgLog || [];
      return logs.some(
        (msg: any) =>
          msg.type === args.resultType &&
          (msg.method === args.method || msg.payload?.method === args.method)
      );
    },
    { method, resultType },
    { timeout: timeoutMs }
  );
}

export async function clearMessageLog(page: Page) {
  await page.evaluate(() => {
    (window as any).__msgLog = [];
  });
}
