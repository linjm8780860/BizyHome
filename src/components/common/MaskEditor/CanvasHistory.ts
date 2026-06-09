import type { MaskEditorDialog } from './types';
import { MessageBroker } from './managers/MessageBroker';
import { HistoryItem, SerializableHistoryState } from './types';

export class CanvasHistory {
  private maskEditor: MaskEditorDialog;
  private messageBroker: MessageBroker;

  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private rgbCanvas!: HTMLCanvasElement;
  private rgbCtx!: CanvasRenderingContext2D;
  private imgCanvas!: HTMLCanvasElement;
  private imgCtx!: CanvasRenderingContext2D;
  private states: HistoryItem[] = [];
  private currentStateIndex: number = -1;
  private maxStates: number = 20;
  private initialized: boolean = false;

  constructor(maskEditor: MaskEditorDialog, maxStates = 20) {
    this.maskEditor = maskEditor;
    this.messageBroker = maskEditor.getMessageBroker();
    this.maxStates = maxStates;
    this.createListeners();
  }

  private async pullCanvas() {
    this.canvas = await this.messageBroker.pull('maskCanvas');
    this.ctx = await this.messageBroker.pull('maskCtx');
    this.rgbCanvas = await this.messageBroker.pull('rgbCanvas');
    this.rgbCtx = await this.messageBroker.pull('rgbCtx');
    this.imgCanvas = await this.messageBroker.pull('imgCanvas');
    this.imgCtx = await this.messageBroker.pull('imageCtx');
  }

  private createListeners() {
    this.messageBroker.subscribe('saveState', () => this.saveState());
    this.messageBroker.subscribe('undo', () => this.undo());
    this.messageBroker.subscribe('redo', () => this.redo());
  }

  clearStates() {
    this.states = [];
    this.currentStateIndex = -1;
    this.initialized = false;
    this.notifyHistoryStateChanged();
  }

  private notifyHistoryStateChanged() {
    this.messageBroker.publish('historyStateChanged', {
      canUndo: this.currentStateIndex > 0,
      canRedo: this.currentStateIndex < this.states.length - 1,
    });
  }

  async saveInitialState() {
    await this.pullCanvas();
    if (
      !this.canvas.width ||
      !this.canvas.height ||
      !this.rgbCanvas.width ||
      !this.rgbCanvas.height
    ) {
      // Canvas not ready yet, defer initialization
      requestAnimationFrame(() => this.saveInitialState());
      return;
    }

    this.clearStates();
    const maskState = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const rgbState = this.rgbCtx.getImageData(0, 0, this.rgbCanvas.width, this.rgbCanvas.height);
    const imgState = this.imgCtx.getImageData(0, 0, this.imgCanvas.width, this.imgCanvas.height);

    this.states.push({
      mask: maskState,
      rgb: rgbState,
      img: imgState,
      width: this.canvas.width,
      height: this.canvas.height,
    });
    this.currentStateIndex = 0;
    this.initialized = true;
    this.notifyHistoryStateChanged();
  }

  saveState() {
    // Ensure we have an initial state
    if (!this.initialized || this.currentStateIndex === -1) {
      this.saveInitialState();
      return;
    }

    this.states = this.states.slice(0, this.currentStateIndex + 1);
    const maskState = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const rgbState = this.rgbCtx.getImageData(0, 0, this.rgbCanvas.width, this.rgbCanvas.height);
    const imgState = this.imgCtx.getImageData(0, 0, this.imgCanvas.width, this.imgCanvas.height);

    this.states.push({
      mask: maskState,
      rgb: rgbState,
      img: imgState,
      width: this.canvas.width,
      height: this.canvas.height,
    });
    this.currentStateIndex++;

    if (this.states.length > this.maxStates) {
      this.states.shift();
      this.currentStateIndex--;
    }

    this.notifyHistoryStateChanged();
  }

  undo() {
    if (this.states.length > 1 && this.currentStateIndex > 0) {
      this.currentStateIndex--;
      this.restoreState(this.states[this.currentStateIndex]);
      this.notifyHistoryStateChanged();
    }
  }

  redo() {
    if (this.states.length > 1 && this.currentStateIndex < this.states.length - 1) {
      this.currentStateIndex++;
      this.restoreState(this.states[this.currentStateIndex]);
      this.notifyHistoryStateChanged();
    }
  }

  restoreState(state: {
    mask: ImageData;
    rgb: ImageData;
    img: ImageData;
    width: number;
    height: number;
  }) {
    if (state && this.initialized) {
      // 记录画布尺寸是否发生变化（例如裁剪操作）
      const sizeChanged = this.canvas.width !== state.width || this.canvas.height !== state.height;

      // 恢复画布尺寸
      this.canvas.width = state.width;
      this.canvas.height = state.height;
      this.rgbCanvas.width = state.width;
      this.rgbCanvas.height = state.height;
      this.imgCanvas.width = state.width;
      this.imgCanvas.height = state.height;

      // 恢复画布内容
      this.ctx.putImageData(state.mask, 0, 0);
      this.rgbCtx.putImageData(state.rgb, 0, 0);
      this.imgCtx.putImageData(state.img, 0, 0);

      // 如果画布尺寸改变了（如裁剪），需要重新初始化缩放和平移
      if (sizeChanged) {
        this.messageBroker.publish('canvasResized', {
          width: state.width,
          height: state.height,
        });
      } else {
        // 画布尺寸未变化，只需要更新显示，保持当前的缩放和平移
        this.messageBroker.publish('updateCanvas');
      }
    }
  }

  /**
   * 将 ImageData 转换为 DataURL
   */
  private imageDataToDataUrl(imageData: ImageData): string {
    const canvas = document.createElement('canvas');
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    const ctx = canvas.getContext('2d')!;
    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL('image/png');
  }

  /**
   * 将 DataURL 转换为 ImageData
   */
  private async dataUrlToImageData(
    dataUrl: string,
    width: number,
    height: number
  ): Promise<ImageData> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        resolve(ctx.getImageData(0, 0, width, height));
      };
      img.onerror = reject;
      img.src = dataUrl;
    });
  }

  /**
   * 导出所有历史状态（用于编辑器间传递）
   */
  async exportStates(): Promise<SerializableHistoryState[]> {
    if (!this.initialized || this.states.length === 0) {
      return [];
    }

    return this.states.map(state => ({
      maskDataUrl: this.imageDataToDataUrl(state.mask),
      rgbDataUrl: this.imageDataToDataUrl(state.rgb),
      imgDataUrl: this.imageDataToDataUrl(state.img),
      width: state.width,
      height: state.height,
    }));
  }

  /**
   * 获取当前状态索引
   */
  getCurrentStateIndex(): number {
    return this.currentStateIndex;
  }

  /**
   * 导入历史状态（从其他编辑器传递过来）
   */
  async importStates(
    serializableStates: SerializableHistoryState[],
    targetStateIndex: number
  ): Promise<void> {
    if (!serializableStates || serializableStates.length === 0) {
      return;
    }

    await this.pullCanvas();

    // 清空当前历史
    this.states = [];
    this.currentStateIndex = -1;

    // 转换所有状态
    for (const serializableState of serializableStates) {
      const maskImageData = await this.dataUrlToImageData(
        serializableState.maskDataUrl,
        serializableState.width,
        serializableState.height
      );
      const rgbImageData = await this.dataUrlToImageData(
        serializableState.rgbDataUrl,
        serializableState.width,
        serializableState.height
      );
      const imgImageData = await this.dataUrlToImageData(
        serializableState.imgDataUrl,
        serializableState.width,
        serializableState.height
      );

      this.states.push({
        mask: maskImageData,
        rgb: rgbImageData,
        img: imgImageData,
        width: serializableState.width,
        height: serializableState.height,
      });
    }

    // 设置当前状态索引
    this.currentStateIndex = Math.min(targetStateIndex, this.states.length - 1);
    this.initialized = true;

    // 恢复到指定状态
    if (this.states[this.currentStateIndex]) {
      this.restoreState(this.states[this.currentStateIndex]);
    }

    // 通知历史状态已变化
    this.notifyHistoryStateChanged();
  }
}
