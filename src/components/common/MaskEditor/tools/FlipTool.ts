import { FlipDirection } from '../types';

// Forward declaration for MessageBroker type
interface MessageBroker {
  subscribe(topic: string, callback: (data?: any) => void): void;
  publish(topic: string, data?: any): void;
  pull<T>(topic: string, data?: any): Promise<T>;
  createPullTopic(topic: string, callback: (data?: any) => Promise<any>): void;
}

// Forward declaration for MaskEditorDialog type
interface MaskEditorDialog {
  getMessageBroker(): MessageBroker;
}

export class FlipTool {
  maskEditor: MaskEditorDialog;
  messageBroker: MessageBroker;

  private maskCanvas!: HTMLCanvasElement;
  private rgbCanvas!: HTMLCanvasElement;
  private imgCanvas!: HTMLCanvasElement;
  private maskCtx!: CanvasRenderingContext2D;
  private rgbCtx!: CanvasRenderingContext2D;
  private imgCtx!: CanvasRenderingContext2D;

  constructor(maskEditor: MaskEditorDialog) {
    this.maskEditor = maskEditor;
    this.messageBroker = maskEditor.getMessageBroker();
    this.createListeners();
  }

  async initFlipTool() {
    await this.pullCanvases();
  }

  private async pullCanvases() {
    this.maskCanvas = await this.messageBroker.pull('maskCanvas');
    this.maskCtx = await this.messageBroker.pull('maskCtx');
    this.rgbCanvas = await this.messageBroker.pull('rgbCanvas');
    this.rgbCtx = await this.messageBroker.pull('rgbCtx');
    this.imgCanvas = await this.messageBroker.pull('imgCanvas');
    this.imgCtx = await this.messageBroker.pull('imageCtx');
  }

  private createListeners() {
    this.messageBroker.subscribe('flipHorizontal', () => this.flip(FlipDirection.Horizontal));
    this.messageBroker.subscribe('flipVertical', () => this.flip(FlipDirection.Vertical));
  }

  private async flip(direction: FlipDirection) {
    // Apply flip to all layers
    this.flipLayer(this.imgCtx, direction);
    this.flipLayer(this.maskCtx, direction);
    this.flipLayer(this.rgbCtx, direction);

    // Save state for undo
    this.messageBroker.publish('saveState');

    // Notify UI update
    this.messageBroker.publish('updateCanvas');
  }

  private flipLayer(ctx: CanvasRenderingContext2D, direction: FlipDirection) {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;

    // Create temporary canvas to store current content
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext('2d')!;

    // Copy current content
    tempCtx.drawImage(canvas, 0, 0);

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Save current state
    ctx.save();

    // Apply transformation
    if (direction === FlipDirection.Horizontal) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    } else if (direction === FlipDirection.Vertical) {
      ctx.translate(0, height);
      ctx.scale(1, -1);
    }

    // Draw flipped image
    ctx.drawImage(tempCanvas, 0, 0);

    // Restore state
    ctx.restore();
  }
}
