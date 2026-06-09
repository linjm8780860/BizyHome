import { test, expect } from '@playwright/test';
import { ENV } from '../support/env';
import {
  waitForRecentSuccessTaskWithOutputs,
  waitForWebappTaskCreate,
} from '../support/task-list-poll';

/** 社区应用 e2e 固定 id */
const COMMUNITY_APP_ID = '51791';

test.describe('社区应用运行', () => {
  test('打开应用 → 运行 → task/list 存在带 outputs 的成功任务', async ({ page }) => {
    test.setTimeout(180_000);
    test.skip(!ENV.TOKEN, '需设置 E2E_TOKEN');

    await page.goto(`/community/app/${COMMUNITY_APP_ID}`, { waitUntil: 'domcontentloaded' });

    const runBtn = page.getByRole('button', { name: '运行' });
    await expect(runBtn).toBeVisible({ timeout: 60_000 });

    await runBtn.click();
    const taskId = await waitForWebappTaskCreate(page, { timeoutMs: 120_000 });
    const task = await waitForRecentSuccessTaskWithOutputs(page, {
      taskId,
      timeoutMs: 150_000,
    });

    expect(task.outputs?.[0]?.object_url || task.outputs?.[0]?.output_ext).toBeTruthy();
  });
});
