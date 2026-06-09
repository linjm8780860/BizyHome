import { CropMode } from '../types';
import type { Point, CropRatio, CropSelection, CropSettings } from '../types';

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

// Predefined aspect ratios
export const CROP_RATIOS: CropRatio[] = [
  { label: '1:1', width: 1, height: 1 },
  { label: '4:3', width: 4, height: 3 },
  { label: '3:4', width: 3, height: 4 },
  { label: '16:9', width: 16, height: 9 },
  { label: '9:16', width: 9, height: 16 },
];

enum DragHandle {
  None = 'none',
  TopLeft = 'topLeft',
  TopRight = 'topRight',
  BottomLeft = 'bottomLeft',
  BottomRight = 'bottomRight',
  Top = 'top',
  Bottom = 'bottom',
  Left = 'left',
  Right = 'right',
  Move = 'move',
}

export class CropTool {
  maskEditor: MaskEditorDialog;
  messageBroker: MessageBroker;

  private maskCanvas!: HTMLCanvasElement;
  private rgbCanvas!: HTMLCanvasElement;
  private imgCanvas!: HTMLCanvasElement;
  private maskCtx!: CanvasRenderingContext2D;
  private rgbCtx!: CanvasRenderingContext2D;
  private imgCtx!: CanvasRenderingContext2D;

  // Crop settings
  private settings: CropSettings = {
    mode: CropMode.FreeRect,
    ratio: null, // 自由矩形模式下不需要固定比例
    selection: null,
  };

  // Drag state
  private isDragging: boolean = false;
  private dragHandle: DragHandle = DragHandle.None;
  private dragStartPoint: Point | null = null;
  private selectionStartState: CropSelection | null = null;

  // UI elements
  private overlayElement: HTMLDivElement | null = null;
  private selectionElement: HTMLDivElement | null = null;
  private isActive: boolean = false;

  constructor(maskEditor: MaskEditorDialog) {
    this.maskEditor = maskEditor;
    this.messageBroker = maskEditor.getMessageBroker();
    this.createListeners();
    this.addPullTopics();
  }

  async initCropTool() {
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
    this.messageBroker.subscribe('cropStart', (point: Point) => this.handleCropStart(point));
    this.messageBroker.subscribe('cropMove', (point: Point) => this.handleCropMove(point));
    this.messageBroker.subscribe('cropEnd', () => this.handleCropEnd());
    this.messageBroker.subscribe('applyCrop', () => this.applyCrop());
    this.messageBroker.subscribe('cancelCrop', () => this.cancelCrop());
    this.messageBroker.subscribe('setCropMode', (mode: CropMode) => this.setCropMode(mode));
    this.messageBroker.subscribe('setCropRatio', (ratio: CropRatio) => this.setCropRatio(ratio));
    this.messageBroker.subscribe('activateCropTool', (active: boolean) => this.setActive(active));
    this.messageBroker.subscribe('panZoomUpdated', () => this.updateOverlay());

    this.messageBroker.subscribe('pointerMove', (event: PointerEvent) => {
      this.handlePointerMove(event);
    });
  }

  private addPullTopics() {
    this.messageBroker.createPullTopic('getCropSettings', async () => this.settings);
    this.messageBroker.createPullTopic(
      'hasCropSelection',
      async () => this.settings.selection !== null
    );
  }

  setActive(active: boolean) {
    this.isActive = active;
    if (active) {
      this.createOverlay();
    } else {
      this.removeOverlay();
      this.settings.selection = null;
    }
  }

  private async createOverlay() {
    if (this.overlayElement) return;

    // Always use canvasContainer as parent - this keeps the coordinate system simple
    // cropOverlay and canvas are in the same container, so coordinates align perfectly
    const canvasContainer = (await this.messageBroker.pull('getCanvasContainer')) as HTMLElement;
    if (!canvasContainer) return;

    this.overlayElement = document.createElement('div');
    this.overlayElement.id = 'maskEditor_cropOverlay';

    // Position relative to canvasContainer
    Object.assign(this.overlayElement.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '9999', // 高z-index来确保剪裁框的按钮在最上层可以被点击
    });

    canvasContainer.appendChild(this.overlayElement);
  }

  private removeOverlay() {
    if (this.overlayElement) {
      this.overlayElement.remove();
      this.overlayElement = null;
    }
    if (this.selectionElement) {
      this.selectionElement.remove();
      this.selectionElement = null;
    }
  }

  private async updateOverlay() {
    if (!this.overlayElement || !this.settings.selection) {
      if (this.selectionElement) {
        this.selectionElement.remove();
      }
      return;
    }

    // Clear existing selection
    if (this.selectionElement) {
      this.selectionElement.remove();
    }

    // Create selection box
    this.selectionElement = document.createElement('div');
    this.selectionElement.id = 'maskEditor_cropSelection';

    // 强制设置为 pointer-events: none，让事件穿透到 pointerZone
    // 这样 ToolManager 才能接收到事件
    this.selectionElement.style.pointerEvents = 'none';

    const sel = this.settings.selection;

    // Convert canvas coordinates to screen coordinates
    const screenCoords = await this.canvasToScreen({ x: sel.x, y: sel.y });
    const screenEnd = await this.canvasToScreen({ x: sel.x + sel.width, y: sel.y + sel.height });

    this.selectionElement.style.left = `${screenCoords.x}px`;
    this.selectionElement.style.top = `${screenCoords.y}px`;
    this.selectionElement.style.width = `${screenEnd.x - screenCoords.x}px`;
    this.selectionElement.style.height = `${screenEnd.y - screenCoords.y}px`;

    // Add handles
    this.addHandles();

    // Add dimensions display
    const dimensions = document.createElement('div');
    dimensions.className = 'maskEditor_cropDimensions';
    dimensions.textContent = `${Math.round(sel.width)} × ${Math.round(sel.height)}`;
    // dimensions 元素也需要 pointer-events: none
    dimensions.style.pointerEvents = 'none';
    this.selectionElement.appendChild(dimensions);

    this.addActionButtons();

    this.overlayElement.appendChild(this.selectionElement);
  }

  private addHandles() {
    if (!this.selectionElement) return;

    const handles = [
      'topLeft',
      'topRight',
      'bottomLeft',
      'bottomRight',
      'top',
      'bottom',
      'left',
      'right',
    ];

    handles.forEach(handle => {
      const handleElement = document.createElement('div');
      handleElement.className = `maskEditor_cropHandle maskEditor_cropHandle_${handle}`;
      handleElement.dataset.handle = handle;
      // 强制设置为 pointer-events: none，让事件穿透到 pointerZone
      handleElement.style.pointerEvents = 'none';
      this.selectionElement!.appendChild(handleElement);
    });
  }

  private addActionButtons() {
    if (!this.selectionElement) return;

    // Create button container
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'maskEditor_cropButtonContainer';
    // 按钮容器需要 pointer-events: none，但按钮本身需要 auto
    buttonContainer.style.pointerEvents = 'none';

    // Create cancel button
    const cancelButton = document.createElement('button');
    cancelButton.className = 'maskEditor_cropButton maskEditor_cropButton_cancel';
    cancelButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    `;
    cancelButton.title = '取消剪裁';
    cancelButton.style.pointerEvents = 'auto';

    // Prevent all pointer events from bubbling
    cancelButton.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
    });
    cancelButton.addEventListener('pointerup', e => {
      e.stopPropagation();
      e.preventDefault();
    });
    cancelButton.addEventListener('click', e => {
      e.stopPropagation();
      e.preventDefault();
      this.cancelCrop();
    });

    // Create confirm button
    const confirmButton = document.createElement('button');
    confirmButton.className = 'maskEditor_cropButton maskEditor_cropButton_confirm';
    confirmButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    `;
    confirmButton.title = '确定剪裁';
    confirmButton.style.pointerEvents = 'auto';

    // Prevent all pointer events from bubbling
    confirmButton.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
    });
    confirmButton.addEventListener('pointerup', e => {
      e.stopPropagation();
      e.preventDefault();
    });
    confirmButton.addEventListener('click', e => {
      e.stopPropagation();
      e.preventDefault();
      this.applyCrop();
    });

    buttonContainer.appendChild(cancelButton);
    buttonContainer.appendChild(confirmButton);
    this.selectionElement.appendChild(buttonContainer);
  }

  private async canvasToScreen(point: Point): Promise<Point> {
    // Convert canvas-space pixels to container-local CSS pixels using current zoom
    // Since cropOverlay is in canvasContainer (same as canvas), we only need to scale
    const zoomRatio = (await this.messageBroker.pull('zoomRatio')) as number;
    return { x: point.x * zoomRatio, y: point.y * zoomRatio };
  }

  private async screenToCanvas(point: Point): Promise<Point> {
    return await this.messageBroker.pull('screenToCanvas', point);
  }

  setCropMode(mode: CropMode) {
    this.settings.mode = mode;
  }

  setCropRatio(ratio: CropRatio | null) {
    this.settings.ratio = ratio;
  }

  private async handleCropStart(screenPoint: Point) {
    if (!this.isActive) return;

    const canvasPoint = await this.screenToCanvas(screenPoint);

    // Constrain to canvas bounds immediately to prevent out-of-bounds coordinates
    // This is crucial because pointerZone may extend beyond canvas boundaries
    const constrainedPoint = {
      x: Math.max(0, Math.min(canvasPoint.x, this.imgCanvas.width)),
      y: Math.max(0, Math.min(canvasPoint.y, this.imgCanvas.height)),
    };

    // Check if clicking on existing selection
    if (this.settings.selection) {
      const handle = this.getHandleAtPoint(constrainedPoint);
      if (handle !== DragHandle.None) {
        this.dragHandle = handle;
        this.isDragging = true;
        this.dragStartPoint = constrainedPoint;
        this.selectionStartState = { ...this.settings.selection };
        return;
      }
    }

    // Start new selection
    this.isDragging = true;
    this.dragHandle = DragHandle.BottomRight; // Creating new selection
    this.dragStartPoint = constrainedPoint;
    this.settings.selection = {
      x: constrainedPoint.x,
      y: constrainedPoint.y,
      width: 0,
      height: 0,
    };
    this.selectionStartState = { ...this.settings.selection };
    await this.updateOverlay();
  }

  private async handleCropMove(screenPoint: Point) {
    if (!this.isDragging || !this.dragStartPoint || !this.settings.selection) return;

    const canvasPoint = await this.screenToCanvas(screenPoint);

    // Constrain to canvas bounds to prevent dragging outside canvas area
    const constrainedPoint = {
      x: Math.max(0, Math.min(canvasPoint.x, this.imgCanvas.width)),
      y: Math.max(0, Math.min(canvasPoint.y, this.imgCanvas.height)),
    };

    const dx = constrainedPoint.x - this.dragStartPoint.x;
    const dy = constrainedPoint.y - this.dragStartPoint.y;

    const newSelection = { ...this.selectionStartState! };

    switch (this.dragHandle) {
      case DragHandle.BottomRight:
        if (!this.selectionStartState!.width && !this.selectionStartState!.height) {
          // Creating new selection
          newSelection.width = dx;
          newSelection.height = dy;
        } else {
          newSelection.width = this.selectionStartState!.width + dx;
          newSelection.height = this.selectionStartState!.height + dy;
        }
        break;
      case DragHandle.TopLeft:
        newSelection.x = this.selectionStartState!.x + dx;
        newSelection.y = this.selectionStartState!.y + dy;
        newSelection.width = this.selectionStartState!.width - dx;
        newSelection.height = this.selectionStartState!.height - dy;
        break;
      case DragHandle.TopRight:
        newSelection.y = this.selectionStartState!.y + dy;
        newSelection.width = this.selectionStartState!.width + dx;
        newSelection.height = this.selectionStartState!.height - dy;
        break;
      case DragHandle.BottomLeft:
        newSelection.x = this.selectionStartState!.x + dx;
        newSelection.width = this.selectionStartState!.width - dx;
        newSelection.height = this.selectionStartState!.height + dy;
        break;
      case DragHandle.Top:
        newSelection.y = this.selectionStartState!.y + dy;
        newSelection.height = this.selectionStartState!.height - dy;
        break;
      case DragHandle.Bottom:
        newSelection.height = this.selectionStartState!.height + dy;
        break;
      case DragHandle.Left:
        newSelection.x = this.selectionStartState!.x + dx;
        newSelection.width = this.selectionStartState!.width - dx;
        break;
      case DragHandle.Right:
        newSelection.width = this.selectionStartState!.width + dx;
        break;
      case DragHandle.Move:
        newSelection.x = this.selectionStartState!.x + dx;
        newSelection.y = this.selectionStartState!.y + dy;
        break;
    }

    // Normalize negative dimensions first
    if (newSelection.width < 0) {
      newSelection.x += newSelection.width;
      newSelection.width = Math.abs(newSelection.width);
    }
    if (newSelection.height < 0) {
      newSelection.y += newSelection.height;
      newSelection.height = Math.abs(newSelection.height);
    }

    // Apply aspect ratio if needed
    if (this.settings.ratio && this.settings.ratio.width > 0) {
      const aspectRatio = this.settings.ratio.width / this.settings.ratio.height;
      if (this.dragHandle === DragHandle.Move) {
        // Keep aspect ratio when moving
      } else {
        newSelection.height = newSelection.width / aspectRatio;
      }
    }

    // Constrain to canvas bounds
    newSelection.x = Math.max(0, Math.min(newSelection.x, this.imgCanvas.width));
    newSelection.y = Math.max(0, Math.min(newSelection.y, this.imgCanvas.height));
    newSelection.width = Math.max(
      10,
      Math.min(newSelection.width, this.imgCanvas.width - newSelection.x)
    );
    newSelection.height = Math.max(
      10,
      Math.min(newSelection.height, this.imgCanvas.height - newSelection.y)
    );

    this.settings.selection = newSelection;
    await this.updateOverlay();
  }

  private handleCropEnd() {
    this.isDragging = false;
    this.dragHandle = DragHandle.None;
    this.dragStartPoint = null;
    this.selectionStartState = null;
  }

  private getHandleAtPoint(point: Point): DragHandle {
    if (!this.settings.selection) return DragHandle.None;

    const sel = this.settings.selection;
    const handleSize = 10; // pixels

    // Check corners
    if (this.isNearPoint(point, { x: sel.x, y: sel.y }, handleSize)) return DragHandle.TopLeft;
    if (this.isNearPoint(point, { x: sel.x + sel.width, y: sel.y }, handleSize))
      return DragHandle.TopRight;
    if (this.isNearPoint(point, { x: sel.x, y: sel.y + sel.height }, handleSize))
      return DragHandle.BottomLeft;
    if (this.isNearPoint(point, { x: sel.x + sel.width, y: sel.y + sel.height }, handleSize))
      return DragHandle.BottomRight;

    // Check edges
    if (
      point.x >= sel.x - handleSize &&
      point.x <= sel.x + handleSize &&
      point.y >= sel.y &&
      point.y <= sel.y + sel.height
    )
      return DragHandle.Left;
    if (
      point.x >= sel.x + sel.width - handleSize &&
      point.x <= sel.x + sel.width + handleSize &&
      point.y >= sel.y &&
      point.y <= sel.y + sel.height
    )
      return DragHandle.Right;
    if (
      point.y >= sel.y - handleSize &&
      point.y <= sel.y + handleSize &&
      point.x >= sel.x &&
      point.x <= sel.x + sel.width
    )
      return DragHandle.Top;
    if (
      point.y >= sel.y + sel.height - handleSize &&
      point.y <= sel.y + sel.height + handleSize &&
      point.x >= sel.x &&
      point.x <= sel.x + sel.width
    )
      return DragHandle.Bottom;

    // Check if inside (move)
    if (
      point.x >= sel.x &&
      point.x <= sel.x + sel.width &&
      point.y >= sel.y &&
      point.y <= sel.y + sel.height
    )
      return DragHandle.Move;

    return DragHandle.None;
  }

  private isNearPoint(p1: Point, p2: Point, threshold: number): boolean {
    return Math.abs(p1.x - p2.x) <= threshold && Math.abs(p1.y - p2.y) <= threshold;
  }

  async applyCrop() {
    if (!this.settings.selection) return;

    const sel = this.settings.selection;

    const cropCanvasInPlace = (srcCanvas: HTMLCanvasElement, srcCtx: CanvasRenderingContext2D) => {
      const temp = document.createElement('canvas');
      temp.width = sel.width;
      temp.height = sel.height;
      const tctx = temp.getContext('2d')!;
      tctx.drawImage(srcCanvas, sel.x, sel.y, sel.width, sel.height, 0, 0, sel.width, sel.height);

      // Resize the original canvas to selection size and draw back
      srcCanvas.width = sel.width;
      srcCanvas.height = sel.height;
      srcCtx.clearRect(0, 0, srcCanvas.width, srcCanvas.height);
      srcCtx.drawImage(temp, 0, 0);
    };

    cropCanvasInPlace(this.imgCanvas, this.imgCtx);
    cropCanvasInPlace(this.maskCanvas, this.maskCtx);
    cropCanvasInPlace(this.rgbCanvas, this.rgbCtx);

    // Save state for undo
    this.messageBroker.publish('saveState');

    // Clear selection UI
    this.settings.selection = null;
    if (this.selectionElement) {
      this.selectionElement.remove();
      this.selectionElement = null;
    }

    // Re-init pan & zoom with new image size
    const rootEl = (await this.messageBroker.pull('getRootElement')) as HTMLElement;
    const newImage = await new Promise<HTMLImageElement>(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.src = this.imgCanvas.toDataURL('image/png');
    });
    this.messageBroker.publish('initZoomPan', [newImage, rootEl]);

    // 通知UI更新并在下一帧稳定比例显示
    this.messageBroker.publish('updateCanvas');
    requestAnimationFrame(() => {
      this.messageBroker.publish('resetZoom');
    });
  }

  cancelCrop() {
    this.settings.selection = null;
    if (this.selectionElement) {
      this.selectionElement.remove();
      this.selectionElement = null;
    }
  }

  async autoCropToMask() {
    // Analyze mask to find bounding box
    const imageData = this.maskCtx.getImageData(
      0,
      0,
      this.maskCanvas.width,
      this.maskCanvas.height
    );
    const data = imageData.data;

    let minX = this.maskCanvas.width;
    let minY = this.maskCanvas.height;
    let maxX = 0;
    let maxY = 0;

    // Find bounds of non-transparent pixels
    for (let y = 0; y < this.maskCanvas.height; y++) {
      for (let x = 0; x < this.maskCanvas.width; x++) {
        const index = (y * this.maskCanvas.width + x) * 4;
        const alpha = data[index + 3];

        if (alpha > 10) {
          // Consider pixels with alpha > 10 as part of mask
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
    }

    // Check if any mask was found
    if (maxX > minX && maxY > minY) {
      // Add some padding
      const padding = 10;
      this.settings.selection = {
        x: Math.max(0, minX - padding),
        y: Math.max(0, minY - padding),
        width: Math.min(this.maskCanvas.width - minX, maxX - minX + padding * 2),
        height: Math.min(this.maskCanvas.height - minY, maxY - minY + padding * 2),
      };
      await this.updateOverlay();
    }
  }

  private async handlePointerMove(event: PointerEvent) {
    if (!this.isActive || this.isDragging) return;

    const canvasPoint = await this.screenToCanvas({ x: event.clientX, y: event.clientY });
    const handle = this.getHandleAtPoint(canvasPoint);

    let cursor = 'crosshair'; // Default for crop tool

    switch (handle) {
      case DragHandle.Move:
        cursor = 'move';
        break;
      case DragHandle.TopLeft:
      case DragHandle.BottomRight:
        cursor = 'nwse-resize';
        break;
      case DragHandle.TopRight:
      case DragHandle.BottomLeft:
        cursor = 'nesw-resize';
        break;
      case DragHandle.Top:
      case DragHandle.Bottom:
        cursor = 'ns-resize';
        break;
      case DragHandle.Left:
      case DragHandle.Right:
        cursor = 'ew-resize';
        break;
    }

    this.messageBroker.publish('setCursor', cursor);
  }
}
