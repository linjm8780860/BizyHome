import { test, expect } from '@playwright/test';
import { ENV } from '../support/env';
import { ComfyCanvasActor, type ComfyAssertDragOptions } from '../support/ComfyCanvasActor';
import { PublishFlowActor } from '../support/PublishFlowActor';
import { initScript } from '../support/init-script';
import { waitForExportMode, waitForFunctionResult, clearMessageLog } from '../support/waiters';
import {
  createBlankWorkflowFromWorkbench,
  waitForDraftRunSucceed,
  fillPublishWorkflowSideForm,
  publishWorkflowSubmitButton,
} from '../support/workbench-flow';

/** 模版工作流中用于拖拽校验的固定节点 id */
const DRAG_TEST: ComfyAssertDragOptions = { nodeIdForDragTest: 9 };

test.describe('@canvas Comfy 发布', () => {
  test.describe.configure({ mode: 'serial' });
  test('工作台创建 → 运行 → 发布 AI 应用与发布工作流 → 详情编辑入口 → 工作流侧栏冻结', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    test.skip(!ENV.TOKEN, '需设置 E2E_TOKEN');

    await page.addInitScript(initScript);
    const canvas = new ComfyCanvasActor(page);
    const publish = new PublishFlowActor(page);

    const publishName = `${ENV.PUBLISH_NAME_PREFIX}-${Date.now()}`;

    // 工作台：新建空白草稿并进入画布
    await page.goto('/workbench');
    const { draftId } = await createBlankWorkflowFromWorkbench(page);
    await expect(page).toHaveURL(new RegExp(`[?&]id=${draftId}`));

    await waitForFunctionResult(page, 'loadWorkflow', 90_000);
    await canvas.waitForCanvasReady(90_000);
    await clearMessageLog(page);
    await canvas.assertResponsive(DRAG_TEST);

    // 运行直至草稿出现 run_succeed（发布校验依赖）
    await page.getByRole('button', { name: '运行' }).click();
    await waitForDraftRunSucceed(page, draftId, 300_000);

    // —— 发布 AI 应用：弹窗/侧栏打开前可拖 → 打开后冻结 → 关闭后恢复 ——
    await clearMessageLog(page);
    await canvas.assertResponsive(DRAG_TEST);
    await publish.openPublishChoice();
    await publish.choosePublishAIApp();
    await waitForExportMode(page, true);
    await canvas.assertFrozenForAIApp(DRAG_TEST);
    await publish.closeExportDialog();
    await waitForExportMode(page, false);
    await canvas.assertResponsive(DRAG_TEST);

    // —— 发布到社区 - 工作流：填表、提交、前往查看 ——
    await clearMessageLog(page);
    await publish.openPublishChoice();
    await publish.choosePublishWorkflow();

    await fillPublishWorkflowSideForm(page, {
      name: publishName,
      baseModelLabel: ENV.BASE_MODEL_OPTION_LABEL || undefined,
      intro: 'e2e 自动发布工作流介绍',
    });

    await publishWorkflowSubmitButton(page).click();
    const confirm2 = page.getByRole('button', { name: '确认发布' });
    await expect(confirm2).toBeVisible({ timeout: 30_000 });
    await confirm2.click();
    const navMy = page.waitForURL(/\/community\/models\/my\//, { timeout: 120_000 });
    await expect(page.getByText('工作流发布成功!')).toBeVisible({ timeout: 90_000 });
    await page.getByRole('button', { name: '前往查看' }).click();
    await navMy;
    const modelUrl = page.url();
    const m = modelUrl.match(/models\/my\/(\d+)/);
    if (!m?.[1]) throw new Error('前往查看后未解析到 modelId');
    const modelId = m[1];

    // —— 从「我的」工作流点「修改」→ 回编辑态（editType=workflow&modelId） ——
    const navEdit = page.waitForURL(
      url => {
        const u = url instanceof URL ? url : new URL(String(url));
        return (
          u.pathname.replace(/^\/(pc|wap)/, '') === '/comfy-ui' &&
          u.searchParams.get('editType') === 'workflow' &&
          u.searchParams.get('modelId') === modelId
        );
      },
      { timeout: 120_000 }
    );
    await page.locator('button:has(svg.lucide-pencil)').first().click();
    const newDraft = page.getByRole('button', { name: '新建草稿' });
    if (await newDraft.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await newDraft.click();
    }
    await navEdit;

    await waitForFunctionResult(page, 'loadWorkflow', 90_000);
    await canvas.waitForCanvasReady(90_000);
    await publish.waitForEditWorkflowDialog();
    await waitForExportMode(page, true);
    await clearMessageLog(page);

    // 编辑工作流：侧栏「展开」= 冻结；「折叠」= 可拖（与发布 AI 应用整页侧栏的开关语义不同）
    await canvas.assertFrozenForWorkflow(DRAG_TEST);

    await publish.collapseEditWorkflowPanel();
    await waitForExportMode(page, false);
    await canvas.assertResponsive(DRAG_TEST);

    await clearMessageLog(page);
    await publish.expandEditWorkflowPanel();
    await waitForExportMode(page, true);
    await canvas.assertFrozenForWorkflow(DRAG_TEST);

    await publish.collapseEditWorkflowPanel();
    await waitForExportMode(page, false);
    await canvas.assertResponsive(DRAG_TEST);
  });
});
