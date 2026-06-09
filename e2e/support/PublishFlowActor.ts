import { Page } from '@playwright/test';
import { IFRAME_MESSAGES } from './iframe-protocol';

export class PublishFlowActor {
  constructor(private page: Page) {}

  async openPublishChoice() {
    await this.page.click('button:has-text("发布")');
  }

  async choosePublishAIApp() {
    await Promise.all([
      this.page.waitForResponse(
        res =>
          res.url().includes('/comfy/draft/') &&
          res.url().includes('/detail') &&
          res.request().method() === 'GET'
      ),
      this.page.getByRole('heading', { name: /发布\s*AI\s*应用/ }).click(),
    ]);
    // validateAndConfirmPublish：校验通过后弹「即将发布的是最近一次成功运行…」，需点「确认发布」才会打开导出
    await this.page.getByRole('button', { name: '确认发布' }).click();
  }

  async choosePublishWorkflow() {
    const [request] = await Promise.all([
      this.page.waitForResponse(
        res => res.url().includes('/comfy/draft/') && res.url().includes('/detail')
      ),
      this.page.getByRole('heading', { name: '发布工作流' }).click(),
    ]);
    return request.ok();
  }

  /**
   * 与 DOM 中 `data-testid="comfy-export-aiapp-close"` 对齐（见 ExportDialog），避免多侧栏上同名 `aria-label="关闭"`
   */
  async closeExportDialog() {
    await this.page.getByTestId('comfy-export-aiapp-close').click({ timeout: 30_000 });
  }

  /** 非「编辑工作流」态侧栏的关闭（data-testid 见 PublishWorkflowDialog） */
  async closePublishWorkflowDialog() {
    await this.page.getByTestId('comfy-publish-workflow-close').click({ timeout: 15_000 });
  }

  async collapsePublishWorkflowDialog() {
    // 模拟 iframe 发 collapsePublishWorkflowDialog
    await this.page.evaluate(type => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type },
        })
      );
    }, IFRAME_MESSAGES.COLLAPSE_PUBLISH_WORKFLOW_DIALOG);
  }

  /** 编辑工作流入口：iframe 加载完成后自动弹出「编辑工作流」侧栏 */
  async waitForEditWorkflowDialog() {
    await this.page.getByRole('heading', { name: '编辑工作流' }).waitFor({
      state: 'visible',
      timeout: 30000,
    });
  }

  /** 编辑侧栏标题栏上的折叠（ChevronsLeft） */
  async collapseEditWorkflowPanel() {
    await this.page.getByRole('button', { name: '折叠' }).click();
  }

  /** 折叠条上的展开 */
  async expandEditWorkflowPanel() {
    await this.page.getByRole('button', { name: '展开' }).click();
  }
}
