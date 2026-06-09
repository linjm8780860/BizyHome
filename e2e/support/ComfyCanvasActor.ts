import { Page, expect } from '@playwright/test';

/** 与 graph._nodes[index] 对应，只读 ComfyNode._pos */
export interface NodePos {
  id: number;
  x: number;
  y: number;
}

/**
 * 冻结/解冻 拖拽行为断言的可选配置。
 * 例：固定模版中已知某 id 的节点视口内始终可拖，可传 `nodeIdForDragTest: 9`；不传则由 {@link ComfyCanvasActor.pickDraggableNodeId} 自动解析。
 */
export interface ComfyAssertDragOptions {
  nodeIdForDragTest?: number;
}

export class ComfyCanvasActor {
  constructor(private page: Page) {}

  get iframe() {
    return this.page.frameLocator('iframe');
  }

  get canvas() {
    return this.iframe.locator('canvas').first();
  }

  // ─── 冻结标志 DOM 元素 ───

  get freezeOverlay() {
    return this.iframe.locator('#aiapp-freeze-overlay');
  }

  get bottomTip() {
    return this.iframe.locator('#aiapp-bottom-tip');
  }

  get nodeSearchDisabledStyle() {
    return this.iframe.locator('#aiapp-disable-node-search-style');
  }

  // ─── 基础操作 ───

  async waitForCanvasReady(timeoutMs = 30000) {
    await this.canvas.waitFor({ state: 'visible', timeout: timeoutMs });
  }

  /**
   * 读取指定节点 ComfyNode._pos。
   */
  async getNodePos(nodeId?: number): Promise<NodePos | null> {
    return this.canvas.evaluate((_el, id: number | null) => {
      const nodes = (window as any).app?.graph?._nodes ?? [];
      const node =
        id == null
          ? (nodes.find((n: any) => !n?.flags?.pinned) ?? nodes[0])
          : nodes.find((n: any) => Number(n?.id) === id);
      const p = node?._pos;
      if (!p || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
      return { id: node.id, x: p[0], y: p[1] };
    }, nodeId ?? null);
  }

  /**
   * 从当前图中解析一个用于拖拽试位的节点 id（优先首个未 pin，否则取第一个节点）。
   * 业务侧若对节点有强假设（如模版固定 id），在 assertFrozen / assertResponsive 上通过 {@link ComfyAssertDragOptions.nodeIdForDragTest} 显式指定即可。
   */
  async pickDraggableNodeId(): Promise<number | null> {
    return this.canvas.evaluate(() => {
      const nodes = (window as any).app?.graph?._nodes ?? [];
      const node = (nodes as any[]).find((n: any) => !n?.flags?.pinned) ?? nodes[0];
      return node?.id != null ? Number(node.id) : null;
    });
  }

  private async nodeIdForDragAssert(options?: ComfyAssertDragOptions): Promise<number | null> {
    if (options?.nodeIdForDragTest !== undefined) {
      return options.nodeIdForDragTest;
    }
    return this.pickDraggableNodeId();
  }

  /**
   * 读取指定节点的抓取几何信息：
   */
  private async getNodeGrabGeometry(nodeId: number): Promise<{
    id: number;
    graph: { gcx: number; gcy: number; w: number };
    canvasPx: { px: number; py: number };
  } | null> {
    return this.canvas.evaluate((_el, id: number) => {
      const app = (window as any).app;
      const LG = (window as any).LiteGraph;
      const node = app?.graph?._nodes?.find((n: any) => Number(n?.id) === id);
      const p = node?._pos;
      if (!p || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;

      const titleHeight = LG?.NODE_TITLE_HEIGHT ?? 30;
      const sz = node._size ?? node._posSize?._size;
      const w = sz && sz.length >= 2 ? sz[0] : 140;

      const gcx = p[0] + w / 2;
      const gcy = p[1] - titleHeight / 2;

      const canvas = app.canvas;
      let px: number;
      let py: number;
      if (typeof canvas?.convertOffsetToCanvas === 'function') {
        const out = canvas.convertOffsetToCanvas([gcx, gcy]);
        px = out[0];
        py = out[1];
      } else {
        const ds = canvas?.ds || {};
        const s = ds.scale ?? 1;
        const ox = ds.offset?.[0] ?? 0;
        const oy = ds.offset?.[1] ?? 0;
        px = gcx * s + ox;
        py = gcy * s + oy;
      }

      return { id: node.id, graph: { gcx, gcy, w }, canvasPx: { px, py } };
    }, nodeId);
  }

  /**
   * 获取节点标题区抓取点（主页面视口坐标）。
   */
  private async getNodeHeaderGrabPoint(nodeId: number): Promise<{ x: number; y: number } | null> {
    const geo = await this.getNodeGrabGeometry(nodeId);
    if (!geo) return null;

    const nodeDom = this.iframe.locator(`[data-node-id="${geo.id}"]`).first();
    if ((await nodeDom.count()) > 0) {
      const box = await nodeDom.boundingBox();
      if (box) {
        const titleHeight = 30;
        return {
          x: box.x + box.width / 2,
          y: box.y + Math.min(titleHeight / 2, box.height / 2),
        };
      }
    }

    const canvasBox = await this.canvas.boundingBox();
    if (!canvasBox) return null;
    return {
      x: canvasBox.x + geo.canvasPx.px,
      y: canvasBox.y + geo.canvasPx.py,
    };
  }

  /**
   * 从指定节点标题区按下并拖拽
   */
  async tryDragOnCanvas(deltaX: number, deltaY: number, nodeId: number) {
    const start = await this.getNodeHeaderGrabPoint(nodeId);
    if (!start) throw new Error('Cannot resolve node header grab point in viewport');

    await this.page.mouse.move(start.x, start.y);
    await this.page.mouse.down();
    // 先超过拖拽阈值，再整体位移，避免首帧被当成单击
    await this.page.mouse.move(start.x + 6, start.y + 6, { steps: 2 });
    await this.page.mouse.move(start.x + deltaX, start.y + deltaY, { steps: 12 });
    await this.page.mouse.up();
    await this.page.waitForTimeout(200);
  }

  // ─── 冻结断言（DOM 指标 + 行为验证） ───

  /**
   * 断言冻结 DOM 指标存在
   */
  async assertFreezeIndicatorsPresent() {
    await expect(this.freezeOverlay).toBeAttached();
    await expect(this.bottomTip).toBeVisible();
    await expect(this.nodeSearchDisabledStyle).toBeAttached();
  }

  /**
   * 断言画布处于真正的冻结状态
   * 1. 检查 DOM 指标（遮罩层、提示、样式注入）
   * 2. 尝试拖拽节点，验证节点位置未改变
   */
  async assertFrozen(options?: ComfyAssertDragOptions) {
    await this.assertFreezeIndicatorsPresent();

    const nodeId = await this.nodeIdForDragAssert(options);
    expect(
      nodeId,
      '拖拽校验需解析到节点 id；未传 nodeIdForDragTest 时图中须至少有一个节点'
    ).not.toBeNull();
    const before = await this.getNodePos(nodeId!);
    expect(
      before,
      `冻结时拖拽试位需能读取节点 #${nodeId} 的 _pos（本地模版无该 id 时请调整 nodeIdForDragTest）`
    ).not.toBeNull();

    const b = before!;
    await this.tryDragOnCanvas(80, 80, nodeId!);
    const after = await this.getNodePos(nodeId!);
    expect(after?.id).toBe(b.id);
    expect(after?.x).toBe(b.x);
    expect(after?.y).toBe(b.y);
  }

  /**
   * 断言冻结且为 AI 应用模式
   */
  async assertFrozenForAIApp(options?: ComfyAssertDragOptions) {
    await this.assertFrozen(options);
    await expect(this.bottomTip).toContainText('AI应用');
  }

  /**
   * 断言冻结且为工作流模式
   */
  async assertFrozenForWorkflow(options?: ComfyAssertDragOptions) {
    await this.assertFrozen(options);
    await expect(this.bottomTip).toContainText('发布工作流');
  }

  /**
   * 断言画布处于响应状态（解冻）
   * 1. 冻结 DOM 指标已移除
   * 2. 拖拽同一节点后仅比对该节点 _pos 是否变化
   */
  async assertResponsive(options?: ComfyAssertDragOptions) {
    await expect(this.freezeOverlay).not.toBeAttached();
    await expect(this.bottomTip).not.toBeAttached();
    await expect(this.nodeSearchDisabledStyle).not.toBeAttached();

    const nodeId = await this.nodeIdForDragAssert(options);
    expect(nodeId).not.toBeNull();
    const before = await this.getNodePos(nodeId!);
    expect(before).not.toBeNull();

    await this.tryDragOnCanvas(30, 30, nodeId!);
    await this.page.waitForTimeout(150);
    const after = await this.getNodePos(nodeId!);
    expect(after).not.toBeNull();
    expect(after!.x !== before!.x || after!.y !== before!.y).toBe(true);

    await this.tryDragOnCanvas(-30, -30, nodeId!);
  }

  /**
   * 断言 export mode 信号从未触发过
   * 用于异常分支测试
   */
  async assertExportModeNeverTriggered() {
    const hasExportModeMsg = await this.page.evaluate(() => {
      const logs = (window as any).__msgLog || [];
      return logs.some((msg: any) => msg.type === 'EXPORT_MODE_CHANGED');
    });
    expect(hasExportModeMsg).toBe(false);
  }

  // ─── 预留接口 ───

  async clickAtCenter(offset = { x: 0, y: 0 }) {
    const box = await this.canvas.boundingBox();
    if (!box) throw new Error('Canvas not found or not visible');

    await this.canvas.click({
      position: {
        x: box.width / 2 + offset.x,
        y: box.height / 2 + offset.y,
      },
      force: true,
    });
    await this.page.waitForTimeout(100);
  }

  async clickAt(x: number, y: number) {
    await this.canvas.click({
      position: { x, y },
      force: true,
    });
    await this.page.waitForTimeout(100);
  }
}
