import { Page, expect, Locator } from '@playwright/test';

/**
 * 与 `clientFetch` 一致：Next `/api` 转发明文要求带 `Authorization: Bearer`，仅有 Cookie
 * 在 middleware 中仍可能被当成「无 token」（见 middleware 对 `Authorization` 与白名单处理）。
 * 优先用 Context 的 cookie（含 HttpOnly），与页面里读 `document.cookie` 一致时再用后者。
 */
export async function getBearerAuthHeaderForPage(page: Page): Promise<Record<string, string>> {
  const jar = await page.context().cookies();
  const t = jar.find(c => c.name === 'auth_token')?.value;
  if (t) {
    return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
  }
  return await page.evaluate(() => {
    const m = document.cookie.match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (!m) return {} as Record<string, string>;
    return {
      Authorization: `Bearer ${decodeURIComponent(m[1].trim())}`,
      'Content-Type': 'application/json',
    };
  });
}

/** 与 PublishWorkflowDialog 上 `data-testid="comfy-publish-workflow-panel"` 一一对应，避免「工作流介绍」在多处出现导致 strict 多选 */
function publishWorkflowPanel(page: Page): Locator {
  return page.getByTestId('comfy-publish-workflow-panel');
}

/**
 * 工作台：打开「选择开始方式」弹层并创建空白工作流，等待进入 Comfy 编辑页
 */
export async function createBlankWorkflowFromWorkbench(page: Page) {
  await page.getByRole('button', { name: '新建工作流' }).click();
  await expect(page.getByText('选择你想要的开始的方式', { exact: true })).toBeVisible();
  const nav = page.waitForURL(/comfy-ui/, { timeout: 60_000 });
  await page.locator('h3:has-text("新建工作流")').first().click();
  await nav;
  const id = new URL(page.url()).searchParams.get('id');
  if (!id) throw new Error('创建草稿后 URL 未包含 id');
  return { draftId: id };
}

/** 轮询草稿详情，直到有 run_succeed_at（与「至少运行一次才可发布」一致） */
export async function waitForDraftRunSucceed(page: Page, draftId: string, timeoutMs = 300_000) {
  const deadline = Date.now() + timeoutMs;
  for (; Date.now() <= deadline; ) {
    const headers = await getBearerAuthHeaderForPage(page);
    const done = await page.evaluate(
      async (args: { id: string; h: Record<string, string> }) => {
        const { id, h } = args;
        const res = await fetch(`${window.location.origin}/api/x/v1/comfy/draft/${id}/detail`, {
          credentials: 'include',
          headers: h,
        });
        if (!res.ok) return false;
        const j = await res.json();
        return j?.data?.run_succeed_at != null;
      },
      { id: draftId, h: headers }
    );
    if (done) return;
    await page.waitForTimeout(1_000);
  }
  throw new Error(
    `超过 ${timeoutMs}ms 仍未在草稿 ${draftId} 上检测到 run_succeed_at，请确认默认图能跑通`
  );
}

/** 任务列表首条出图上的「设为封面」→ 同步到 PublishWorkflowDialog 的 cover store */
export async function applyTaskOutputAsPublishWorkflowCover(page: Page) {
  const btn = page.getByTestId('comfy-task-set-cover-image').first();
  await expect(btn).toBeAttached({ timeout: 60_000 });
  await btn.click({ force: true });
}

/**
 * 在「发布工作流」侧栏中填写可提交的最小项（工作流 sign 由草稿/运行回显；封面从右侧任务出图点「设为封面」）
 */
export async function fillPublishWorkflowSideForm(
  page: Page,
  opts: { name: string; baseModelLabel?: string; intro: string }
) {
  const root = publishWorkflowPanel(page);
  await expect(root).toBeVisible();

  await applyTaskOutputAsPublishWorkflowCover(page);

  await root.getByLabel('工作流名称').fill(opts.name);
  const combo = root.getByRole('combobox').first();
  await combo.click();
  if (opts.baseModelLabel) {
    await page.getByRole('option', { name: opts.baseModelLabel, exact: false }).first().click();
  } else {
    await page.getByRole('option').first().click();
  }
  const md = root.getByRole('textbox', { name: '请输入 Markdown 内容' });
  await md.click();
  await md.fill(opts.intro);
}

export function publishWorkflowSubmitButton(page: Page): Locator {
  return publishWorkflowPanel(page).getByRole('button', { name: '发布' });
}
