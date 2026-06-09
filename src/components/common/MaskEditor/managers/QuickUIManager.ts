import type { MaskEditorDialog, Point } from '../types';
import { MessageBroker } from './MessageBroker';
import { BrushShape, MaskBlendMode, Tools } from '../types';
import { showErrorToast } from '@/utils/toast';

/**
 * QuickUIManager - 精简版 UI 管理器,专门用于 QuickImageEditor
 * 只包含基础的 canvas 管理功能,不包含完整的工具栏和侧边栏
 */
export class QuickUIManager {
  private rootElement: HTMLElement;
  private brush!: HTMLDivElement;
  private brushPreviewGradient!: HTMLDivElement;
  private maskCtx!: CanvasRenderingContext2D;
  private rgbCtx!: CanvasRenderingContext2D;
  private imageCtx!: CanvasRenderingContext2D;
  private maskCanvas!: HTMLCanvasElement;
  private rgbCanvas!: HTMLCanvasElement;
  private imgCanvas!: HTMLCanvasElement;
  private pointerZone!: HTMLDivElement;
  private canvasBackground!: HTMLDivElement;
  private canvasContainer!: HTMLDivElement;
  private image!: HTMLImageElement;
  private paint_image!: HTMLImageElement;
  private imageURL!: URL;
  private darkMode: boolean = true;

  private maskEditor: MaskEditorDialog;
  private messageBroker: MessageBroker;

  private mask_opacity: number = 0.8;
  private maskBlendMode: MaskBlendMode = MaskBlendMode.Black;

  private topLevelElements: HTMLElement[] = [];

  constructor(rootElement: HTMLElement, maskEditor: MaskEditorDialog) {
    this.rootElement = rootElement;
    this.maskEditor = maskEditor;
    this.messageBroker = maskEditor.getMessageBroker();
    this.addListeners();
    this.addPullTopics();
  }

  addListeners() {
    this.messageBroker.subscribe('updateBrushPreview', async () => this.updateBrushPreview());

    this.messageBroker.subscribe('paintBucketCursor', (isPaintBucket: boolean) =>
      this.handlePaintBucketCursor(isPaintBucket)
    );

    this.messageBroker.subscribe('panCursor', (isPan: boolean) => this.handlePanCursor(isPan));

    this.messageBroker.subscribe('setBrushVisibility', (isVisible: boolean) =>
      this.setBrushVisibility(isVisible)
    );

    this.messageBroker.subscribe('setBrushPreviewGradientVisibility', (isVisible: boolean) =>
      this.setBrushPreviewGradientVisibility(isVisible)
    );

    this.messageBroker.subscribe('updateCursor', () => this.updateCursor());

    this.messageBroker.subscribe('setCursor', (cursor: string) => {
      this.pointerZone.style.cursor = cursor;
    });
  }

  addPullTopics() {
    this.messageBroker.createPullTopic('maskCanvas', async () => this.maskCanvas);
    this.messageBroker.createPullTopic('maskCtx', async () => this.maskCtx);
    this.messageBroker.createPullTopic('imageCtx', async () => this.imageCtx);
    this.messageBroker.createPullTopic('imgCanvas', async () => this.imgCanvas);
    this.messageBroker.createPullTopic('rgbCtx', async () => this.rgbCtx);
    this.messageBroker.createPullTopic('rgbCanvas', async () => this.rgbCanvas);
    this.messageBroker.createPullTopic('screenToCanvas', async (coords: Point) =>
      this.screenToCanvas(coords)
    );
    this.messageBroker.createPullTopic('getCanvasContainer', async () => this.canvasContainer);
    this.messageBroker.createPullTopic('canvasBackground', async () => this.canvasBackground);
    this.messageBroker.createPullTopic('getMaskColor', async () => this.getMaskColor());
    this.messageBroker.createPullTopic('getRootElement', async () => this.rootElement);
  }

  async setlayout() {
    this.detectLightMode();

    // 创建 canvas 容器
    const canvasContainer = this.createBackgroundUI();

    // 为精简模式设置 canvas 容器的样式
    canvasContainer.style.position = 'absolute';
    canvasContainer.style.top = '0';
    canvasContainer.style.left = '0';
    canvasContainer.style.right = '0';
    canvasContainer.style.bottom = '0';
    // Note: width and height will be set by PanAndZoomManager based on zoom and pan
    // Don't set 100% here as it conflicts with pixel-based sizing from PanAndZoomManager
    canvasContainer.style.minHeight = '0';
    canvasContainer.style.minWidth = '0';

    // 创建画笔预览
    const brush = await this.createBrush();
    await this.setBrushBorderRadius();
    this.setBrushOpacity(0);

    // 创建指针区域（用于交互）
    const pointerZone = this.createPointerZone();
    pointerZone.style.position = 'absolute';
    pointerZone.style.top = '0';
    pointerZone.style.left = '0';
    pointerZone.style.width = '100%';
    pointerZone.style.height = '100%';
    pointerZone.style.cursor = 'default';
    pointerZone.style.zIndex = '10';
    pointerZone.dataset.popover = 'closed';

    // 将 pointerZone 添加到 canvasContainer 内部，而不是 rootElement
    // 这样它只覆盖 canvas 区域，不会干扰工具栏上的 Popover
    canvasContainer.appendChild(pointerZone);

    // 添加到根元素
    this.rootElement.style.position = 'relative';
    this.rootElement.style.width = '100%';
    this.rootElement.style.height = '100%';
    this.rootElement.style.minHeight = '400px';
    this.rootElement.style.overflow = 'hidden';

    this.rootElement.appendChild(canvasContainer);
    document.body.appendChild(brush);

    // Track created elements
    this.topLevelElements.push(canvasContainer, brush);
  }

  // Add a destroy method to clean up all created elements
  public destroy() {
    this.topLevelElements.forEach(el => el.remove());
    this.topLevelElements = [];
  }

  private createBackgroundUI() {
    const canvasContainer = document.createElement('div');
    canvasContainer.id = 'maskEditorCanvasContainer';
    canvasContainer.style.backgroundColor = 'transparent';

    const imgCanvas = document.createElement('canvas');
    imgCanvas.id = 'imageCanvas';

    const maskCanvas = document.createElement('canvas');
    maskCanvas.id = 'maskCanvas';

    const rgbCanvas = document.createElement('canvas');
    rgbCanvas.id = 'rgbCanvas';

    const canvas_background = document.createElement('div');
    canvas_background.id = 'canvasBackground';

    canvasContainer.appendChild(imgCanvas);
    canvasContainer.appendChild(rgbCanvas);
    canvasContainer.appendChild(maskCanvas);
    canvasContainer.appendChild(canvas_background);

    // prepare content
    this.imgCanvas = imgCanvas!;
    this.rgbCanvas = rgbCanvas!;
    this.maskCanvas = maskCanvas!;
    this.canvasContainer = canvasContainer!;
    this.canvasBackground = canvas_background!;

    const maskCtx = maskCanvas!.getContext('2d', { willReadFrequently: true });
    if (maskCtx) {
      this.maskCtx = maskCtx;
    }
    const rgbCtx = rgbCanvas.getContext('2d', { willReadFrequently: true });
    if (rgbCtx) {
      this.rgbCtx = rgbCtx;
    }
    const imgCtx = imgCanvas!.getContext('2d', { willReadFrequently: true });
    if (imgCtx) {
      this.imageCtx = imgCtx;
    }
    this.setEventHandler();

    // Set canvas styles for compact mode - positioning will be handled by PanAndZoomManager
    this.imgCanvas.style.position = 'absolute';
    this.imgCanvas.style.backgroundColor = 'transparent';

    this.rgbCanvas.style.position = 'absolute';
    this.rgbCanvas.style.backgroundColor = 'transparent';

    this.maskCanvas.style.position = 'absolute';
    this.maskCanvas.style.backgroundColor = 'transparent';

    // Prevent white edges during image scaling
    this.imgCanvas.style.imageRendering = 'pixelated';

    // Set z-index to ensure canvases are above background
    this.imgCanvas.style.zIndex = '1';
    this.rgbCanvas.style.zIndex = '2';
    this.maskCanvas.style.zIndex = '3';
    canvas_background.style.position = 'absolute';
    canvas_background.style.zIndex = '0';

    // FIX: Ensure canvasBackground covers the entire container but doesn't show anything
    canvas_background.style.width = '100%';
    canvas_background.style.height = '100%';
    canvas_background.style.top = '0';
    canvas_background.style.left = '0';
    canvas_background.style.backgroundColor = 'transparent';
    canvas_background.style.pointerEvents = 'none'; // Make it non-interactive

    // Note: Positioning (top, left, transform) will be handled by PanAndZoomManager
    // in compact mode to ensure proper fit and centering

    const maskCanvasStyle = this.getMaskCanvasStyle();
    this.maskCanvas.style.mixBlendMode = maskCanvasStyle.mixBlendMode;
    this.maskCanvas.style.opacity = maskCanvasStyle.opacity.toString();

    return canvasContainer;
  }

  async setBrushBorderRadius() {
    const brushSettings = await this.messageBroker.pull('brushSettings');

    if (brushSettings.type === BrushShape.Rect) {
      this.brush.style.borderRadius = '0%';
      // @ts-expect-error - Vendor-specific CSS properties not in standard TypeScript types
      this.brush.style.MozBorderRadius = '0%';
      // @ts-expect-error - Vendor-specific CSS properties not in standard TypeScript types
      this.brush.style.WebkitBorderRadius = '0%';
    } else {
      this.brush.style.borderRadius = '50%';
      // @ts-expect-error - Vendor-specific CSS properties not in standard TypeScript types
      this.brush.style.MozBorderRadius = '50%';
      // @ts-expect-error - Vendor-specific CSS properties not in standard TypeScript types
      this.brush.style.WebkitBorderRadius = '50%';
    }
  }

  async initUI(imageUrl: string, maskUrl?: string, paintUrl?: string) {
    await this.setImages(imageUrl, maskUrl, paintUrl);
  }

  private createPointerZone() {
    const pointer_zone = document.createElement('div');
    pointer_zone.id = 'maskEditor_pointerZone';

    this.pointerZone = pointer_zone;

    pointer_zone.addEventListener('pointerdown', (event: PointerEvent) => {
      this.messageBroker.publish('pointerDown', event);
    });

    pointer_zone.addEventListener('pointermove', (event: PointerEvent) => {
      this.messageBroker.publish('pointerMove', event);
    });

    pointer_zone.addEventListener('pointerup', (event: PointerEvent) => {
      this.messageBroker.publish('pointerUp', event);
    });

    pointer_zone.addEventListener('pointerleave', () => {
      this.brush.style.opacity = '0';
      this.pointerZone.style.cursor = '';
    });

    pointer_zone.addEventListener('touchstart', (event: TouchEvent) => {
      this.messageBroker.publish('handleTouchStart', event);
    });

    pointer_zone.addEventListener('touchmove', (event: TouchEvent) => {
      this.messageBroker.publish('handleTouchMove', event);
    });

    pointer_zone.addEventListener('touchend', (event: TouchEvent) => {
      this.messageBroker.publish('handleTouchEnd', event);
    });

    pointer_zone.addEventListener('wheel', event => this.messageBroker.publish('wheel', event));

    pointer_zone.addEventListener('pointerenter', async () => {
      this.updateCursor();
    });

    return pointer_zone;
  }

  async screenToCanvas(clientPoint: Point): Promise<Point> {
    // Get the zoom ratio
    const zoomRatio = await this.messageBroker.pull('zoomRatio');

    // Get the bounding rectangles for both canvases
    const maskCanvasRect = this.maskCanvas.getBoundingClientRect();
    const rgbCanvasRect = this.rgbCanvas.getBoundingClientRect();

    // Check which canvas is currently being used for drawing
    const currentTool = await this.messageBroker.pull('currentTool');
    const isUsingRGBCanvas = currentTool === Tools.PaintPen;

    // Use the appropriate canvas rect based on the current tool
    const canvasRect = isUsingRGBCanvas ? rgbCanvasRect : maskCanvasRect;

    // Calculate the offset between pointer zone and canvas
    const offsetX = clientPoint.x - canvasRect.left;
    const offsetY = clientPoint.y - canvasRect.top;

    // Adjust for zoom ratio
    const x = offsetX / zoomRatio;
    const y = offsetY / zoomRatio;

    return { x: x, y: y };
  }

  private setEventHandler() {
    this.maskCanvas.addEventListener('contextmenu', (event: Event) => {
      event.preventDefault();
    });

    this.rgbCanvas.addEventListener('contextmenu', (event: Event) => {
      event.preventDefault();
    });

    this.rootElement.addEventListener('contextmenu', (event: Event) => {
      event.preventDefault();
    });

    this.rootElement.addEventListener('dragstart', event => {
      if (event.ctrlKey) {
        event.preventDefault();
      }
    });
  }

  private async createBrush() {
    const brush = document.createElement('div');
    await this.messageBroker.pull('brushSettings');
    brush.id = 'maskEditor_brush';

    // Set initial brush styles
    brush.style.position = 'fixed';
    brush.style.pointerEvents = 'none';
    brush.style.zIndex = '999999';
    brush.style.opacity = '0';
    brush.style.transition = 'opacity 0.1s ease';

    const brush_preview_gradient = document.createElement('div');
    brush_preview_gradient.id = 'maskEditor_brushPreviewGradient';
    brush_preview_gradient.style.width = '100%';
    brush_preview_gradient.style.height = '100%';
    brush_preview_gradient.style.borderRadius = '50%';

    brush.appendChild(brush_preview_gradient);

    this.brush = brush;
    this.brushPreviewGradient = brush_preview_gradient;

    return brush;
  }

  /**
   * Process image URL - for blob/data URLs use directly, others will be handled by addChannelParam
   */
  private processImageUrl(url: string): string {
    // If it's a blob URL or data URL, use it directly
    if (url.startsWith('blob:') || url.startsWith('data:')) {
      return url;
    }

    // If it's a relative path or local path, use it directly
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return url;
    }

    // For HTTP/HTTPS URLs, return as-is and let addChannelParam handle the proxy
    return url;
  }

  /**
   * 添加 channel 参数到图像 URL
   * 通过 image-proxy 转发到 ComfyUI，由 ComfyUI 处理通道分离
   * @param url 原始 URL
   * @param channel 'rgb' 或 'a'
   * @returns 通过 image-proxy 的 URL
   */
  private addChannelParam(url: string, channel: 'rgb' | 'a'): string {
    // If it's a blob/data URL, return as-is
    if (url.startsWith('blob:') || url.startsWith('data:')) {
      return url;
    }

    // If it's a relative path or local path, return as-is
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return url;
    }

    // For HTTP/HTTPS URLs, use image-proxy to forward to ComfyUI
    // ComfyUI will handle channel separation
    const params = new URLSearchParams({
      filename: url, // Original image URL (can be OSS URL)
      subfolder: '', // Empty string means no subfolder
      type: 'input', // Type is input
      channel: channel, // rgb or a
    });

    return `/api/special/image-proxy?${params.toString()}`;
  }

  async setImages(imageUrl: string, maskUrl?: string, paintUrl?: string) {
    const imgCtx = this.imgCanvas.getContext('2d', { willReadFrequently: true });
    const maskCtx = this.maskCtx;
    const maskCanvas = this.maskCanvas;
    const rgbCanvas = this.rgbCanvas;

    imgCtx!.clearRect(0, 0, this.imgCanvas.width, this.imgCanvas.height);
    maskCtx.clearRect(0, 0, this.maskCanvas.width, this.maskCanvas.height);

    // ✅ 关键修改：使用后端通道分离（模仿 ComfyUI）
    // 1. 加载 RGB 通道图像（通过后端分离，无 alpha 通道）
    const rgbImageUrl = this.addChannelParam(imageUrl, 'rgb');
    const processedRgbUrl = this.processImageUrl(rgbImageUrl);

    this.image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (processedRgbUrl.startsWith('http')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = error => {
        console.error('RGB image load error:', error);
        showErrorToast('图片加载失败，文件过大（最大 15MB）');
        reject(new Error(`Failed to load RGB image: ${rgbImageUrl}`));
      };
      img.src = processedRgbUrl;
    });

    // Store original imageUrl
    try {
      this.imageURL = new URL(imageUrl);
    } catch {
      this.imageURL = { href: imageUrl } as URL;
    }

    // Set canvas dimensions
    maskCanvas.width = this.image.width;
    maskCanvas.height = this.image.height;
    rgbCanvas.width = this.image.width;
    rgbCanvas.height = this.image.height;
    this.imgCanvas.width = this.image.width;
    this.imgCanvas.height = this.image.height;

    // Clear all canvases
    imgCtx!.clearRect(0, 0, this.image.width, this.image.height);
    maskCtx.clearRect(0, 0, this.image.width, this.image.height);
    const rgbCtx = rgbCanvas.getContext('2d', { willReadFrequently: true });
    rgbCtx!.clearRect(0, 0, this.image.width, this.image.height);

    // 2. 直接绘制 RGB 图像（后端已处理，无需前端提取）
    imgCtx!.drawImage(this.image, 0, 0);

    // 3. 加载 Alpha 通道作为 mask
    const alphaImageUrl = this.addChannelParam(imageUrl, 'a');
    const processedAlphaUrl = this.processImageUrl(alphaImageUrl);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const alphaImage = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (processedAlphaUrl.startsWith('http')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = error => {
        console.error('Alpha channel load error:', error);
        // Alpha 加载失败不致命，使用全白 mask（全选中）
        const emptyImg = new Image();
        emptyImg.width = this.image.width;
        emptyImg.height = this.image.height;
        resolve(emptyImg);
      };
      img.src = processedAlphaUrl;
    });

    // 4. 准备 mask（使用 alpha 通道）
    await this.prepare_mask(alphaImage, maskCanvas, maskCtx, await this.getMaskColor());

    // Load optional paint layer (if provided)
    if (paintUrl) {
      const processedPaintUrl = this.processImageUrl(paintUrl);

      this.paint_image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        if (processedPaintUrl.startsWith('http')) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => resolve(img);
        img.onerror = error => {
          console.error('Paint layer load error:', error);
          reject(new Error(`Failed to load paint layer: ${paintUrl}`));
        };
        img.src = processedPaintUrl;
      });

      const rgbCtx = rgbCanvas.getContext('2d', { willReadFrequently: true });
      rgbCtx!.drawImage(this.paint_image, 0, 0);
    }

    // Initialize pan and zoom
    this.messageBroker.publish('initZoomPan', [this.image, this.rootElement]);
  }

  async invalidateCanvas(
    orig_image: HTMLImageElement | HTMLCanvasElement,
    mask_image: HTMLImageElement | HTMLCanvasElement,
    paint_image: HTMLImageElement | HTMLCanvasElement
  ) {
    this.imgCanvas.width = orig_image.width;
    this.imgCanvas.height = orig_image.height;

    this.maskCanvas.width = orig_image.width;
    this.maskCanvas.height = orig_image.height;

    this.rgbCanvas.width = orig_image.width;
    this.rgbCanvas.height = orig_image.height;

    const imgCtx = this.imgCanvas.getContext('2d', { willReadFrequently: true });
    const maskCtx = this.maskCanvas.getContext('2d', {
      willReadFrequently: true,
    });
    const rgbCtx = this.rgbCanvas.getContext('2d', {
      willReadFrequently: true,
    });

    // Clear all canvases before drawing
    imgCtx!.clearRect(0, 0, orig_image.width, orig_image.height);
    maskCtx!.clearRect(0, 0, orig_image.width, orig_image.height);
    rgbCtx!.clearRect(0, 0, orig_image.width, orig_image.height);

    imgCtx!.drawImage(orig_image, 0, 0, orig_image.width, orig_image.height);
    if (paint_image) {
      rgbCtx!.drawImage(paint_image, 0, 0, paint_image.width, paint_image.height);
    }
    await this.prepare_mask(mask_image, this.maskCanvas, maskCtx!, await this.getMaskColor());
  }

  private async prepare_mask(
    image: HTMLImageElement | HTMLCanvasElement,
    maskCanvas: HTMLCanvasElement,
    maskCtx: CanvasRenderingContext2D,
    maskColor: { r: number; g: number; b: number }
  ) {
    // Clear the entire canvas first to ensure no residual content
    maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);

    // paste mask data into alpha channel
    maskCtx.drawImage(image, 0, 0, maskCanvas.width, maskCanvas.height);
    const maskData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

    // invert mask
    for (let i = 0; i < maskData.data.length; i += 4) {
      const alpha = maskData.data[i + 3];
      maskData.data[i] = maskColor.r;
      maskData.data[i + 1] = maskColor.g;
      maskData.data[i + 2] = maskColor.b;
      maskData.data[i + 3] = 255 - alpha;
    }

    maskCtx.putImageData(maskData, 0, 0);
  }

  private async updateMaskColor() {
    // update mask canvas css styles
    const maskCanvasStyle = this.getMaskCanvasStyle();
    this.maskCanvas.style.mixBlendMode = maskCanvasStyle.mixBlendMode;
    this.maskCanvas.style.opacity = maskCanvasStyle.opacity.toString();

    // update mask canvas rgb colors
    const maskColor = await this.getMaskColor();
    this.maskCtx.fillStyle = `rgb(${maskColor.r}, ${maskColor.g}, ${maskColor.b})`;

    //set canvas background color
    this.setCanvasBackground();

    const maskData = this.maskCtx.getImageData(0, 0, this.maskCanvas.width, this.maskCanvas.height);
    for (let i = 0; i < maskData.data.length; i += 4) {
      maskData.data[i] = maskColor.r;
      maskData.data[i + 1] = maskColor.g;
      maskData.data[i + 2] = maskColor.b;
    }
    this.maskCtx.putImageData(maskData, 0, 0);
  }

  getMaskCanvasStyle() {
    if (this.maskBlendMode === MaskBlendMode.Negative) {
      return {
        mixBlendMode: 'difference',
        opacity: '1',
      };
    } else {
      return {
        mixBlendMode: 'initial',
        opacity: this.mask_opacity,
      };
    }
  }

  private detectLightMode() {
    this.darkMode = document.body.classList.contains('dark-theme');
  }

  async updateBrushPreview() {
    const cursorPoint = await this.messageBroker.pull('cursorPoint');
    const pan_offset = await this.messageBroker.pull('panOffset');
    const brushSettings = await this.messageBroker.pull('brushSettings');
    const zoom_ratio = await this.messageBroker.pull('zoomRatio');
    const centerX = cursorPoint.x + pan_offset.x;
    const centerY = cursorPoint.y + pan_offset.y;
    const brush = this.brush;
    const hardness = brushSettings.hardness;

    const brushRadius = brushSettings.size * zoom_ratio;
    const previewSize = brushRadius * 2;

    brush.style.width = previewSize + 'px';
    brush.style.height = previewSize + 'px';
    brush.style.left = centerX - brushRadius + 'px';
    brush.style.top = centerY - brushRadius + 'px';

    // 根据当前工具和图层设置预览颜色
    const currentTool = await this.messageBroker.pull('currentTool');
    const activeLayer = await this.messageBroker.pull('activeLayer');

    let previewColor;
    if (activeLayer === 'mask' || currentTool === Tools.MaskPen) {
      // 遮罩工具使用遮罩颜色（白色）
      previewColor = { r: 255, g: 255, b: 255 };
    } else if (activeLayer === 'rgb' || currentTool === Tools.PaintPen) {
      // 画笔工具使用RGB颜色
      const rgbColorString = await this.messageBroker.pull('rgbColor');
      if (rgbColorString) {
        // 将hex颜色转换为RGB对象
        const hex = rgbColorString.replace('#', '');
        previewColor = {
          r: parseInt(hex.substr(0, 2), 16),
          g: parseInt(hex.substr(2, 2), 16),
          b: parseInt(hex.substr(4, 2), 16),
        };
      } else {
        previewColor = { r: 255, g: 0, b: 0 };
      }
    } else {
      // 默认使用红色
      previewColor = { r: 255, g: 0, b: 0 };
    }

    if (hardness === 1) {
      this.brushPreviewGradient.style.background = `rgba(${previewColor.r}, ${previewColor.g}, ${previewColor.b}, 0.5)`;
      return;
    }

    const midStop = hardness * 100;
    const outerStop = 100;

    this.brushPreviewGradient.style.background = `
      radial-gradient(
        circle,
        rgba(${previewColor.r}, ${previewColor.g}, ${previewColor.b}, 0.5) 0%,
        rgba(${previewColor.r}, ${previewColor.g}, ${previewColor.b}, 0.25) ${midStop}%,
        rgba(${previewColor.r}, ${previewColor.g}, ${previewColor.b}, 0) ${outerStop}%
      )
    `;
  }

  getMaskBlendMode() {
    return this.maskBlendMode;
  }

  async getMaskColor() {
    if (this.maskBlendMode === MaskBlendMode.Black) {
      return { r: 0, g: 0, b: 0 };
    }
    if (this.maskBlendMode === MaskBlendMode.White) {
      return { r: 255, g: 255, b: 255 };
    }
    if (this.maskBlendMode === MaskBlendMode.Negative) {
      return { r: 255, g: 255, b: 255 };
    }

    return { r: 0, g: 0, b: 0 };
  }

  async getMaskFillStyle() {
    const maskColor = await this.getMaskColor();
    return 'rgb(' + maskColor.r + ',' + maskColor.g + ',' + maskColor.b + ')';
  }

  async setCanvasBackground() {
    if (this.canvasBackground) {
      // In QuickEditor, keep background transparent to avoid showing unwanted background
      // when image is scaled down
      this.canvasBackground.style.background = 'transparent';
    }
  }

  getMaskCanvas() {
    return this.maskCanvas;
  }

  getImgCanvas() {
    return this.imgCanvas;
  }

  getRgbCanvas() {
    return this.rgbCanvas;
  }

  getImage() {
    return this.image;
  }

  getCanvasContainer() {
    return this.canvasContainer;
  }

  setBrushOpacity(opacity: number) {
    this.brush.style.opacity = String(opacity);
  }

  handlePaintBucketCursor(isPaintBucket: boolean) {
    if (isPaintBucket) {
      this.pointerZone.style.cursor = "url('/cursor/paintBucket.png') 30 25, auto";
    } else {
      this.pointerZone.style.cursor = 'none';
    }
  }

  async handlePanCursor(isPanning: boolean) {
    if (isPanning) {
      this.pointerZone.style.cursor = 'grabbing';
    } else {
      const currentTool = await this.messageBroker.pull('currentTool');
      if (currentTool === Tools.Pan) {
        this.pointerZone.style.cursor = 'grab';
      } else {
        this.pointerZone.style.cursor = 'none';
      }
    }
  }

  setBrushVisibility(visible: boolean) {
    this.brush.style.opacity = visible ? '1' : '0';
  }

  setBrushPreviewGradientVisibility(visible: boolean) {
    this.brushPreviewGradient.style.display = visible ? 'block' : 'none';
  }

  async updateCursor() {
    const currentTool = await this.messageBroker.pull('currentTool');
    if (currentTool === Tools.Pan) {
      this.pointerZone.style.cursor = 'grab';
      this.setBrushOpacity(0);
    } else if (currentTool === Tools.MaskBucket) {
      this.pointerZone.style.cursor = "url('/cursor/paintBucket.png') 30 25, auto";
      this.setBrushOpacity(0);
    } else if (currentTool === Tools.MaskColorFill) {
      this.pointerZone.style.cursor = "url('/cursor/colorSelect.png') 15 25, auto";
      this.setBrushOpacity(0);
    } else if (currentTool === Tools.Crop) {
      this.pointerZone.style.cursor = 'crosshair';
      this.setBrushOpacity(0);
    } else {
      this.pointerZone.style.cursor = 'none';
      this.setBrushOpacity(1);
      this.setBrushPreviewGradientVisibility(true);
    }

    this.updateBrushPreview();
  }

  // Simplified setToolTo for compact mode - only handles cursor and crop tool activation
  setToolTo(tool: Tools) {
    this.messageBroker.publish('setTool', tool);

    // Handle crop tool activation
    if (tool === Tools.Crop) {
      this.messageBroker.publish('activateCropTool', true);
    } else {
      this.messageBroker.publish('activateCropTool', false);
    }

    // Update cursor based on tool
    const toolCursors: Record<Tools, string | undefined> = {
      [Tools.Pan]: 'grab',
      [Tools.MaskPen]: 'none',
      [Tools.Eraser]: 'none',
      [Tools.PaintPen]: 'none',
      [Tools.MaskBucket]: "url('/cursor/paintBucket.png') 30 25, auto",
      [Tools.MaskColorFill]: "url('/cursor/colorSelect.png') 15 25, auto",
      [Tools.Crop]: 'crosshair',
      [Tools.Flip]: 'default',
    };

    const cursor = toolCursors[tool];
    this.pointerZone.style.cursor = cursor ?? 'none';

    // Hide brush for non-drawing tools
    if (cursor && cursor !== 'none') {
      this.brush.style.opacity = '0';
      this.setBrushPreviewGradientVisibility(false);
    }
    // 对于绘图工具（cursor === 'none'），不要立即显示画笔
    // 让 pointerenter 或 pointermove 事件自然触发，这样只有鼠标真正在 canvas 上时才显示画笔
  }
}
