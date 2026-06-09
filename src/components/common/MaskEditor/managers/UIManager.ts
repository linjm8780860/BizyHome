import type { MaskEditorDialog, ImageLayer, Point, ToolInternalSettings } from '../types';
import { MessageBroker } from './MessageBroker';
import {
  BrushShape,
  ColorComparisonMethod,
  CropMode,
  MaskBlendMode,
  Tools,
  allImageLayers,
  allTools,
} from '../types';
import { CROP_RATIOS } from '../tools/CropTool';
import { iconsHtml } from '../constants';
import { showErrorToast } from '@/utils/toast';

export class UIManager {
  private rootElement: HTMLElement;
  private brush!: HTMLDivElement;
  private brushPreviewGradient!: HTMLDivElement;
  private maskCtx!: CanvasRenderingContext2D;
  private rgbCtx!: CanvasRenderingContext2D;
  private imageCtx!: CanvasRenderingContext2D;
  private maskCanvas!: HTMLCanvasElement;
  private rgbCanvas!: HTMLCanvasElement;
  private imgCanvas!: HTMLCanvasElement;
  private brushSettingsHTML!: HTMLDivElement;
  private paintBucketSettingsHTML!: HTMLDivElement;
  private colorSelectSettingsHTML!: HTMLDivElement;
  private cropSettingsHTML!: HTMLDivElement;
  private flipSettingsHTML!: HTMLDivElement;
  private maskOpacitySlider!: HTMLInputElement;
  private brushHardnessSlider!: HTMLInputElement;
  private brushSizeSlider!: HTMLInputElement;
  private brushOpacitySlider!: HTMLInputElement;
  private sidebarImage!: HTMLImageElement;
  private saveButton!: HTMLButtonElement;
  private undoButton!: HTMLDivElement;
  private redoButton!: HTMLDivElement;
  private invertButton!: HTMLButtonElement;
  private clearButton!: HTMLButtonElement;
  private cancelButton!: HTMLButtonElement;
  private toolPanel!: HTMLDivElement;
  private sidePanel!: HTMLDivElement;
  private pointerZone!: HTMLDivElement;
  private canvasBackground!: HTMLDivElement;
  private canvasContainer!: HTMLDivElement;
  private image!: HTMLImageElement;
  private paint_image!: HTMLImageElement;
  private imageURL!: URL;
  private darkMode: boolean = true;
  private maskLayerContainer: HTMLElement | null = null;
  private paintLayerContainer: HTMLElement | null = null;

  private createColorPicker(): HTMLInputElement {
    const colorPicker = document.createElement('input');
    colorPicker.type = 'color';
    colorPicker.id = 'maskEditor_colorPicker';
    colorPicker.value = '#FF0000'; // Default color
    colorPicker.addEventListener('input', event => {
      const color = (event.target as HTMLInputElement).value;
      this.messageBroker.publish('setRGBColor', color);
    });
    return colorPicker;
  }

  private maskEditor: MaskEditorDialog;
  private messageBroker: MessageBroker;
  private topLevelElements: HTMLElement[] = [];

  private mask_opacity: number = 0.8;
  private maskBlendMode: MaskBlendMode = MaskBlendMode.Black;

  private zoomTextHTML!: HTMLSpanElement;
  private dimensionsTextHTML!: HTMLSpanElement;
  private translations: Record<string, string>;

  constructor(
    rootElement: HTMLElement,
    maskEditor: MaskEditorDialog,
    translations?: Record<string, string>
  ) {
    this.rootElement = rootElement;
    this.maskEditor = maskEditor;
    this.messageBroker = maskEditor.getMessageBroker();
    this.translations = translations || {
      save: '保存',
      cancel: '取消',
      undo: '撤销',
      redo: '重做',
      invert: '反转',
      clear: '清除',
      saving: '保存中',
      brushSettings: '画笔设置',
      brushShape: '画笔形状',
      thickness: '粗细',
      opacity: '透明度',
      hardness: '硬度',
      smoothingPrecision: '平滑精度',
      resetToDefault: '重置为默认',
      paintBucketSettings: '油漆桶设置',
      tolerance: '容差',
      fillOpacity: '填充透明度',
      colorSelectSettings: '颜色选择设置',
      selectionOpacity: '选择透明度',
      livePreview: '实时预览',
      applyToWholeImage: '应用到整张图片',
      method: '方法',
      stopAtMask: '在遮罩处停止',
      maskTolerance: '遮罩容差',
      layers: '图层',
      maskOpacity: '遮罩透明度',
      maskBlendingOptions: '遮罩混合选项',
      maskLayer: 'Mask Layer',
      paintLayer: 'Paint Layer',
      baseImageLayer: 'Base Image Layer',
      activateLayer: 'Activate Layer',
      colorSelector: 'Color Selector',
    };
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

    this.messageBroker.subscribe('setZoomText', (text: string) => this.setZoomText(text));

    this.messageBroker.subscribe('setCursor', (cursor: string) => {
      this.pointerZone.style.cursor = cursor;
    });

    this.messageBroker.subscribe('setSavingState', (isSaving: boolean) =>
      this.handleSavingStateChange(isSaving)
    );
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

    // [Fix] Create and append synchronous elements first
    const canvasContainer = this.createBackgroundUI();
    this.rootElement.appendChild(canvasContainer);

    // [Fix] Track the core element immediately, before any await calls
    this.topLevelElements.push(canvasContainer);

    // Now handle async parts
    const user_ui = await this.createUI();
    const brush = await this.createBrush();
    await this.setBrushBorderRadius();
    this.setBrushOpacity(1);

    this.rootElement.appendChild(user_ui);
    document.body.appendChild(brush);

    // [Fix] Track the remaining async elements
    this.topLevelElements.push(user_ui, brush);
  }

  // Add a destroy method to clean up all created elements
  public destroy() {
    this.topLevelElements.forEach(el => el.remove());
    this.topLevelElements = [];
  }

  private async createUI() {
    const ui_container = document.createElement('div');
    ui_container.id = 'maskEditor_uiContainer';

    const top_bar = await this.createTopBar();

    const ui_horizontal_container = document.createElement('div');
    ui_horizontal_container.id = 'maskEditor_uiHorizontalContainer';

    const side_panel_container = await this.createSidePanel();

    const pointer_zone = this.createPointerZone();

    const tool_panel = this.createToolPanel();

    ui_horizontal_container.appendChild(tool_panel);
    ui_horizontal_container.appendChild(pointer_zone);
    ui_horizontal_container.appendChild(side_panel_container);

    ui_container.appendChild(top_bar);
    ui_container.appendChild(ui_horizontal_container);

    return ui_container;
  }

  private createBackgroundUI() {
    const canvasContainer = document.createElement('div');
    canvasContainer.id = 'maskEditorCanvasContainer';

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

    //remove styling and move to css file

    this.imgCanvas.style.position = 'absolute';
    this.rgbCanvas.style.position = 'absolute';
    this.maskCanvas.style.position = 'absolute';

    this.imgCanvas.style.top = '0';
    this.imgCanvas.style.left = '0';

    this.rgbCanvas.style.top = this.imgCanvas.style.top;
    this.rgbCanvas.style.left = this.imgCanvas.style.left;

    this.maskCanvas.style.top = this.imgCanvas.style.top;
    this.maskCanvas.style.left = this.imgCanvas.style.left;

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
    this.saveButton.innerText = this.translations.save;
    this.saveButton.disabled = false;

    await this.setImages(imageUrl, maskUrl, paintUrl);
  }

  private async createSidePanel() {
    const sidePanelWrapper = this.createContainer(true);
    const side_panel = document.createElement('div');
    sidePanelWrapper.id = 'maskEditor_sidePanel';
    side_panel.id = 'maskEditor_sidePanelContent';

    const brush_settings = await this.createBrushSettings();
    brush_settings.id = 'maskEditor_brushSettings';
    this.brushSettingsHTML = brush_settings;

    const paint_bucket_settings = await this.createPaintBucketSettings();
    paint_bucket_settings.id = 'maskEditor_paintBucketSettings';
    this.paintBucketSettingsHTML = paint_bucket_settings;

    const color_select_settings = await this.createColorSelectSettings();
    color_select_settings.id = 'maskEditor_colorSelectSettings';
    this.colorSelectSettingsHTML = color_select_settings;

    const crop_settings = await this.createCropSettings();
    crop_settings.id = 'maskEditor_cropSettings';
    this.cropSettingsHTML = crop_settings;

    const flip_settings = await this.createFlipSettings();
    flip_settings.id = 'maskEditor_flipSettings';
    this.flipSettingsHTML = flip_settings;

    const image_layer_settings = await this.createImageLayerSettings();

    const separator = this.createSeparator();

    side_panel.appendChild(brush_settings);
    side_panel.appendChild(paint_bucket_settings);
    side_panel.appendChild(color_select_settings);
    side_panel.appendChild(crop_settings);
    side_panel.appendChild(flip_settings);
    side_panel.appendChild(separator);
    side_panel.appendChild(image_layer_settings);
    sidePanelWrapper.appendChild(side_panel);

    return sidePanelWrapper;
  }

  private async createBrushSettings() {
    const shapeColor = this.darkMode ? 'maskEditor_brushShape_dark' : 'maskEditor_brushShape_light';
    const brush_settings_container = this.createContainer(true);

    const brush_settings_title = this.createHeadline(this.translations.brushSettings);

    const brush_shape_outer_container = this.createContainer(true);

    const brush_shape_title = this.createContainerTitle(this.translations.brushShape);

    const brush_shape_container = this.createContainer(false);

    const accentColor = this.darkMode ? 'maskEditor_accent_bg_dark' : 'maskEditor_accent_bg_light';

    brush_shape_container.classList.add(accentColor);
    brush_shape_container.classList.add('maskEditor_layerRow');

    const circle_shape = document.createElement('div');
    circle_shape.id = 'maskEditor_sidePanelBrushShapeCircle';
    circle_shape.classList.add(shapeColor);
    circle_shape.addEventListener('click', () => {
      this.messageBroker.publish('setBrushShape', BrushShape.Arc);
      this.setBrushBorderRadius();
      circle_shape.style.background = 'var(--p-button-text-primary-color)';
      square_shape.style.background = '';
    });

    const square_shape = document.createElement('div');
    square_shape.id = 'maskEditor_sidePanelBrushShapeSquare';
    square_shape.classList.add(shapeColor);
    square_shape.addEventListener('click', () => {
      this.messageBroker.publish('setBrushShape', BrushShape.Rect);
      this.setBrushBorderRadius();
      square_shape.style.background = 'var(--p-button-text-primary-color)';
      circle_shape.style.background = '';
    });

    if ((await this.messageBroker.pull('brushSettings')).type === BrushShape.Arc) {
      circle_shape.style.background = 'var(--p-button-text-primary-color)';
      square_shape.style.background = '';
    } else {
      circle_shape.style.background = '';
      square_shape.style.background = 'var(--p-button-text-primary-color)';
    }

    brush_shape_container.appendChild(circle_shape);
    brush_shape_container.appendChild(square_shape);

    brush_shape_outer_container.appendChild(brush_shape_title);
    brush_shape_outer_container.appendChild(brush_shape_container);

    const thicknesSliderObj = this.createSlider(
      this.translations.thickness,
      1,
      100,
      1,
      (await this.messageBroker.pull('brushSettings')).size,
      (_, value) => {
        this.messageBroker.publish('setBrushSize', parseInt(value));
        this.updateBrushPreview();
      }
    );
    this.brushSizeSlider = thicknesSliderObj.slider;

    const opacitySliderObj = this.createSlider(
      this.translations.opacity,
      0,
      1,
      0.01,
      (await this.messageBroker.pull('brushSettings')).opacity,
      (_, value) => {
        this.messageBroker.publish('setBrushOpacity', parseFloat(value));
        this.updateBrushPreview();
      }
    );
    this.brushOpacitySlider = opacitySliderObj.slider;

    const hardnessSliderObj = this.createSlider(
      this.translations.hardness,
      0,
      1,
      0.01,
      (await this.messageBroker.pull('brushSettings')).hardness,
      (_, value) => {
        this.messageBroker.publish('setBrushHardness', parseFloat(value));
        this.updateBrushPreview();
      }
    );
    this.brushHardnessSlider = hardnessSliderObj.slider;

    const brushSmoothingPrecisionSliderObj = this.createSlider(
      this.translations.smoothingPrecision,
      1,
      100,
      1,
      (await this.messageBroker.pull('brushSettings')).smoothingPrecision,
      (_, value) => {
        this.messageBroker.publish('setBrushSmoothingPrecision', parseInt(value));
      }
    );

    const resetBrushSettingsButton = document.createElement('button');
    resetBrushSettingsButton.id = 'resetBrushSettingsButton';
    resetBrushSettingsButton.innerText = this.translations.resetToDefault;

    resetBrushSettingsButton.addEventListener('click', () => {
      this.messageBroker.publish('setBrushShape', BrushShape.Arc);
      this.messageBroker.publish('setBrushSize', 20);
      this.messageBroker.publish('setBrushOpacity', 1);
      this.messageBroker.publish('setBrushHardness', 1);
      this.messageBroker.publish('setBrushSmoothingPrecision', 60);

      circle_shape.style.background = 'var(--p-button-text-primary-color)';
      square_shape.style.background = '';

      thicknesSliderObj.slider.value = '20';
      opacitySliderObj.slider.value = '1';
      hardnessSliderObj.slider.value = '1';
      brushSmoothingPrecisionSliderObj.slider.value = '60';

      this.setBrushBorderRadius();
      this.updateBrushPreview();
    });

    brush_settings_container.appendChild(brush_settings_title);
    brush_settings_container.appendChild(resetBrushSettingsButton);
    brush_settings_container.appendChild(brush_shape_outer_container);

    // Create a new container for the color picker and its title
    const color_picker_container = this.createContainer(true);

    // Add the color picker title
    const colorPickerTitle = document.createElement('span');
    colorPickerTitle.innerText = 'Color Selector';
    colorPickerTitle.classList.add('maskEditor_sidePanelSubTitle'); // Mimic brush shape title style
    color_picker_container.appendChild(colorPickerTitle);

    // Add the color picker
    const colorPicker = this.createColorPicker();
    color_picker_container.appendChild(colorPicker);

    // Add the color picker container to the main settings container
    brush_settings_container.appendChild(color_picker_container);

    brush_settings_container.appendChild(thicknesSliderObj.container);
    brush_settings_container.appendChild(opacitySliderObj.container);
    brush_settings_container.appendChild(hardnessSliderObj.container);
    brush_settings_container.appendChild(brushSmoothingPrecisionSliderObj.container);

    return brush_settings_container;
  }

  private async createPaintBucketSettings() {
    const paint_bucket_settings_container = this.createContainer(true);

    const paint_bucket_settings_title = this.createHeadline(this.translations.paintBucketSettings);

    const tolerance = await this.messageBroker.pull('getTolerance');
    const paintBucketToleranceSliderObj = this.createSlider(
      this.translations.tolerance,
      0,
      255,
      1,
      tolerance,
      (_, value) => {
        this.messageBroker.publish('setPaintBucketTolerance', parseInt(value));
      }
    );

    // Add new slider for fill opacity
    const fillOpacity = (await this.messageBroker.pull('getFillOpacity')) || 100;
    const fillOpacitySliderObj = this.createSlider(
      this.translations.fillOpacity,
      0,
      100,
      1,
      fillOpacity,
      (_, value) => {
        this.messageBroker.publish('setFillOpacity', parseInt(value));
      }
    );

    paint_bucket_settings_container.appendChild(paint_bucket_settings_title);
    paint_bucket_settings_container.appendChild(paintBucketToleranceSliderObj.container);
    // Add the new opacity slider to the UI
    paint_bucket_settings_container.appendChild(fillOpacitySliderObj.container);

    return paint_bucket_settings_container;
  }

  private async createColorSelectSettings() {
    const color_select_settings_container = this.createContainer(true);

    const color_select_settings_title = this.createHeadline(this.translations.colorSelectSettings);

    const tolerance = await this.messageBroker.pull('getTolerance');
    const colorSelectToleranceSliderObj = this.createSlider(
      this.translations.tolerance,
      0,
      255,
      1,
      tolerance,
      (_, value) => {
        this.messageBroker.publish('setColorSelectTolerance', parseInt(value));
      }
    );

    // Add new slider for selection opacity
    const selectionOpacitySliderObj = this.createSlider(
      this.translations.selectionOpacity,
      0,
      100,
      1,
      100, // Default to 100%
      (_, value) => {
        this.messageBroker.publish('setSelectionOpacity', parseInt(value));
      }
    );

    const livePreviewToggle = this.createToggle(this.translations.livePreview, (_, value) => {
      this.messageBroker.publish('setLivePreview', value);
    });

    const wholeImageToggle = this.createToggle(this.translations.applyToWholeImage, (_, value) => {
      this.messageBroker.publish('setWholeImage', value);
    });

    const methodOptions = Object.values(ColorComparisonMethod);
    const methodSelect = this.createDropdown(
      this.translations.method,
      methodOptions,
      (_, value) => {
        this.messageBroker.publish('setColorComparisonMethod', value);
      }
    );

    const maskBoundaryToggle = this.createToggle(this.translations.stopAtMask, (_, value) => {
      this.messageBroker.publish('setMaskBoundary', value);
    });

    const maskToleranceSliderObj = this.createSlider(
      this.translations.maskTolerance,
      0,
      255,
      1,
      0,
      (_, value) => {
        this.messageBroker.publish('setMaskTolerance', parseInt(value));
      }
    );

    color_select_settings_container.appendChild(color_select_settings_title);
    color_select_settings_container.appendChild(colorSelectToleranceSliderObj.container);
    // Add the new opacity slider to the UI
    color_select_settings_container.appendChild(selectionOpacitySliderObj.container);
    color_select_settings_container.appendChild(livePreviewToggle);
    color_select_settings_container.appendChild(wholeImageToggle);
    color_select_settings_container.appendChild(methodSelect);
    color_select_settings_container.appendChild(maskBoundaryToggle);
    color_select_settings_container.appendChild(maskToleranceSliderObj.container);

    return color_select_settings_container;
  }

  private async createCropSettings() {
    const crop_settings_container = this.createContainer(true);

    const crop_settings_title = this.createHeadline('剪裁设置');

    // Crop mode buttons
    const modeButtonsContainer = document.createElement('div');
    modeButtonsContainer.className = 'maskEditor_cropModeButtons';
    modeButtonsContainer.style.cssText = `
      display: flex;
      gap: 5px;
      margin: 10px 0;
    `;

    // Aspect ratio dropdown - 需要先创建，以便在按钮点击事件中引用
    const ratioOptions = CROP_RATIOS.map(r => r.label);
    const ratioSelect = this.createDropdown('固定比例', ratioOptions, (_, value) => {
      const ratio = CROP_RATIOS.find(r => r.label === value);
      if (ratio) {
        this.messageBroker.publish('setCropRatio', ratio);
      }
    });

    // 获取下拉框的 select 元素（从 createDropdown 返回的容器中）
    const selectElement = ratioSelect.querySelector('select') as HTMLSelectElement;

    const createModeButton = (label: string, mode: CropMode) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.className = 'maskEditor_cropModeButton';
      button.style.cssText = `
        flex: 1;
        padding: 8px;
        font-size: 12px;
        background: var(--p-surface-700);
        color: var(--input-text);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        cursor: pointer;
      `;
      button.addEventListener('click', () => {
        this.messageBroker.publish('setCropMode', mode);
        // Update button styles
        modeButtonsContainer.querySelectorAll('button').forEach(btn => {
          btn.style.background = 'var(--p-surface-700)';
        });
        button.style.background = 'var(--p-primary-color)';

        // 根据模式启用/禁用下拉框
        if (mode === CropMode.FixedRatio) {
          selectElement.disabled = false;
          selectElement.style.opacity = '1';
          selectElement.style.cursor = 'pointer';
          // 设置默认比例为 1:1
          selectElement.value = '1:1';
          const defaultRatio = CROP_RATIOS.find(r => r.label === '1:1');
          if (defaultRatio) {
            this.messageBroker.publish('setCropRatio', defaultRatio);
          }
        } else {
          selectElement.disabled = true;
          selectElement.style.opacity = '0.5';
          selectElement.style.cursor = 'not-allowed';
          // 切换回自由矩形模式时，清除固定比例设置
          this.messageBroker.publish('setCropRatio', null);
        }
      });
      return button;
    };

    const freeRectBtn = createModeButton('自由矩形', CropMode.FreeRect);
    const fixedRatioBtn = createModeButton('固定比例', CropMode.FixedRatio);

    freeRectBtn.style.background = 'var(--p-primary-color)'; // Default selected

    modeButtonsContainer.appendChild(freeRectBtn);
    modeButtonsContainer.appendChild(fixedRatioBtn);

    // 默认禁用下拉框（因为默认选择的是自由矩形）
    selectElement.disabled = true;
    selectElement.style.opacity = '0.5';
    selectElement.style.cursor = 'not-allowed';

    // Apply and cancel buttons
    const buttonsContainer = document.createElement('div');
    buttonsContainer.style.cssText = `
      display: flex;
      gap: 10px;
      margin-top: 10px;
    `;

    const applyButton = document.createElement('button');
    applyButton.textContent = '应用剪裁';
    applyButton.style.cssText = `
      flex: 1;
      padding: 10px;
      font-size: 12px;
      background: var(--p-primary-color);
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    `;
    applyButton.addEventListener('click', () => {
      this.messageBroker.publish('applyCrop');
    });

    const cancelButton = document.createElement('button');
    cancelButton.textContent = '取消';
    cancelButton.style.cssText = `
      flex: 1;
      padding: 10px;
      font-size: 12px;
      background: var(--p-surface-700);
      color: var(--input-text);
      border: 1px solid var(--border-color);
      border-radius: 4px;
      cursor: pointer;
    `;
    cancelButton.addEventListener('click', () => {
      this.messageBroker.publish('cancelCrop');
    });

    buttonsContainer.appendChild(applyButton);
    buttonsContainer.appendChild(cancelButton);

    crop_settings_container.appendChild(crop_settings_title);
    crop_settings_container.appendChild(modeButtonsContainer);
    crop_settings_container.appendChild(ratioSelect);
    crop_settings_container.appendChild(buttonsContainer);

    return crop_settings_container;
  }

  private async createFlipSettings() {
    const flip_settings_container = this.createContainer(true);

    const flip_settings_title = this.createHeadline('翻转工具');

    // Buttons container
    const buttonsContainer = document.createElement('div');
    buttonsContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 10px;
    `;

    // Horizontal flip button
    const horizontalButton = document.createElement('button');
    horizontalButton.className = 'maskEditor_flipButton';
    horizontalButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; margin-right: 8px;">
        <path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"/>
        <path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/>
        <path d="M12 20v2"/>
        <path d="M12 14v2"/>
        <path d="M12 8v2"/>
        <path d="M12 2v2"/>
      </svg>
      <span>水平翻转</span>
    `;
    horizontalButton.style.cssText = `
      width: 100%;
      padding: 12px;
      font-size: 14px;
      background: var(--p-surface-700);
      color: var(--input-text);
      border: 1px solid var(--border-color);
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    horizontalButton.addEventListener('click', () => {
      this.messageBroker.publish('flipHorizontal');
    });
    horizontalButton.addEventListener('mouseenter', () => {
      horizontalButton.style.background = 'var(--p-surface-800)';
    });
    horizontalButton.addEventListener('mouseleave', () => {
      horizontalButton.style.background = 'var(--p-surface-700)';
    });

    // Vertical flip button
    const verticalButton = document.createElement('button');
    verticalButton.className = 'maskEditor_flipButton';
    verticalButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; margin-right: 8px;">
        <path d="M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3"/>
        <path d="M21 16v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3"/>
        <path d="M4 12H2"/>
        <path d="M10 12H8"/>
        <path d="M16 12h-2"/>
        <path d="M22 12h-2"/>
      </svg>
      <span>垂直翻转</span>
    `;
    verticalButton.style.cssText = `
      width: 100%;
      padding: 12px;
      font-size: 14px;
      background: var(--p-surface-700);
      color: var(--input-text);
      border: 1px solid var(--border-color);
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    `;
    verticalButton.addEventListener('click', () => {
      this.messageBroker.publish('flipVertical');
    });
    verticalButton.addEventListener('mouseenter', () => {
      verticalButton.style.background = 'var(--p-surface-800)';
    });
    verticalButton.addEventListener('mouseleave', () => {
      verticalButton.style.background = 'var(--p-surface-700)';
    });

    buttonsContainer.appendChild(horizontalButton);
    buttonsContainer.appendChild(verticalButton);

    flip_settings_container.appendChild(flip_settings_title);
    flip_settings_container.appendChild(buttonsContainer);

    return flip_settings_container;
  }

  activeLayer: 'mask' | 'rgb' = 'mask';
  layerButtons: Record<ImageLayer, HTMLButtonElement> = {
    mask: (() => {
      const btn = document.createElement('button');
      btn.style.fontSize = '12px';
      return btn;
    })(),
    rgb: (() => {
      const btn = document.createElement('button');
      btn.style.fontSize = '12px';
      return btn;
    })(),
  };
  updateButtonsVisibility() {
    allImageLayers.forEach(layer => {
      const button = this.layerButtons[layer];
      if (layer === this.activeLayer) {
        button.style.opacity = '0.5';
        button.disabled = true;
      } else {
        button.style.opacity = '1';
        button.disabled = false;
      }
    });
  }

  async updateLayerButtonsForTool() {
    const currentTool = await this.messageBroker.pull('currentTool');
    const isEraserTool = currentTool === Tools.Eraser;

    // Show/hide buttons based on whether eraser tool is active
    Object.values(this.layerButtons).forEach(button => {
      if (isEraserTool) {
        button.style.display = 'block';
      } else {
        button.style.display = 'none';
      }
    });
  }

  async setActiveLayer(layer: 'mask' | 'rgb') {
    this.messageBroker.publish('setActiveLayer', layer);
    this.activeLayer = layer;
    this.updateButtonsVisibility();
    const currentTool = await this.messageBroker.pull('currentTool');
    const maskOnlyTools = [Tools.MaskPen, Tools.MaskBucket, Tools.MaskColorFill];
    if (maskOnlyTools.includes(currentTool) && layer === 'rgb') {
      this.setToolTo(Tools.PaintPen);
    }
    if (currentTool === Tools.PaintPen && layer === 'mask') {
      this.setToolTo(Tools.MaskPen);
    }
    this.updateActiveLayerHighlight();
  }

  updateActiveLayerHighlight() {
    // Remove blue border from all containers
    if (this.maskLayerContainer) {
      this.maskLayerContainer.style.border = 'none';
    }
    if (this.paintLayerContainer) {
      this.paintLayerContainer.style.border = 'none';
    }

    // Add blue border to active layer container
    if (this.activeLayer === 'mask' && this.maskLayerContainer) {
      this.maskLayerContainer.style.border = '2px solid #007acc';
    } else if (this.activeLayer === 'rgb' && this.paintLayerContainer) {
      this.paintLayerContainer.style.border = '2px solid #007acc';
    }
  }

  private async createImageLayerSettings() {
    const accentColor = this.darkMode ? 'maskEditor_accent_bg_dark' : 'maskEditor_accent_bg_light';

    const image_layer_settings_container = this.createContainer(true);

    const image_layer_settings_title = this.createHeadline(this.translations.layers);

    // Add a new container for layer selection
    const layer_selection_container = this.createContainer(false);
    layer_selection_container.classList.add(accentColor);
    layer_selection_container.classList.add('maskEditor_layerRow');

    this.layerButtons.mask.innerText = 'Activate Layer';
    this.layerButtons.mask.addEventListener('click', async () => {
      this.setActiveLayer('mask');
    });

    this.layerButtons.rgb.innerText = 'Activate Layer';
    this.layerButtons.rgb.addEventListener('click', async () => {
      this.setActiveLayer('rgb');
    });

    // Initially hide the buttons (they'll be shown when eraser tool is selected)
    this.layerButtons.mask.style.display = 'none';
    this.layerButtons.rgb.style.display = 'none';

    this.setActiveLayer('mask');

    // 1. MASK LAYER CONTAINER
    const mask_layer_title = this.createContainerTitle('Mask Layer');
    const mask_layer_container = this.createContainer(false);
    mask_layer_container.classList.add(accentColor);
    mask_layer_container.classList.add('maskEditor_layerRow');

    const mask_layer_visibility_checkbox = document.createElement('input');
    mask_layer_visibility_checkbox.setAttribute('type', 'checkbox');
    mask_layer_visibility_checkbox.checked = true;
    mask_layer_visibility_checkbox.classList.add('maskEditor_sidePanelLayerCheckbox');
    mask_layer_visibility_checkbox.addEventListener('change', event => {
      if (!(event.target as HTMLInputElement)!.checked) {
        this.maskCanvas.style.opacity = '0';
      } else {
        this.maskCanvas.style.opacity = String(this.mask_opacity);
      }
    });

    const mask_layer_image_container = document.createElement('div');
    mask_layer_image_container.classList.add('maskEditor_sidePanelLayerPreviewContainer');
    mask_layer_image_container.innerHTML =
      '<svg viewBox="0 0 20 20" style="">   <path class="cls-1" d="M1.31,5.32v9.36c0,.55.45,1,1,1h15.38c.55,0,1-.45,1-1V5.32c0-.55-.45-1-1-1H2.31c-.55,0-1,.45-1,1ZM11.19,13.44c-2.91.94-5.57-1.72-4.63-4.63.34-1.05,1.19-1.9,2.24-2.24,2.91-.94,5.57,1.72,4.63,4.63-.34,1.05-1.19-1.9-2.24,2.24Z"/> </svg>';

    // Add checkbox, image container, and activate button to mask layer container
    mask_layer_container.appendChild(mask_layer_visibility_checkbox);
    mask_layer_container.appendChild(mask_layer_image_container);
    mask_layer_container.appendChild(this.layerButtons.mask);

    // Store reference to container for highlighting
    this.maskLayerContainer = mask_layer_container;

    // 2. MASK BLENDING OPTIONS CONTAINER
    const mask_blending_options_title = this.createContainerTitle('Mask Blending Options');
    const mask_blending_options_container = this.createContainer(false);
    // mask_blending_options_container.classList.add(accentColor)
    mask_blending_options_container.classList.add('maskEditor_layerRow');
    mask_blending_options_container.style.marginTop = '-9px';
    mask_blending_options_container.style.marginBottom = '-6px';
    const blending_options = ['black', 'white', 'negative'];
    const sidePanelDropdownAccent = this.darkMode
      ? 'maskEditor_sidePanelDropdown_dark'
      : 'maskEditor_sidePanelDropdown_light';

    const mask_layer_dropdown = document.createElement('select');
    mask_layer_dropdown.classList.add(sidePanelDropdownAccent);
    blending_options.forEach(option => {
      const option_element = document.createElement('option');
      option_element.value = option;
      option_element.innerText = option;
      mask_layer_dropdown.appendChild(option_element);

      if (option == this.maskBlendMode) {
        option_element.selected = true;
      }
    });

    mask_layer_dropdown.addEventListener('change', event => {
      const selectedValue = (event.target as HTMLSelectElement).value as MaskBlendMode;
      this.maskBlendMode = selectedValue;
      this.updateMaskColor();
    });

    // Center the dropdown in its container
    // mask_blending_options_container.style.display = 'flex'
    // mask_blending_options_container.style.justifyContent = 'center'
    mask_blending_options_container.appendChild(mask_layer_dropdown);

    // 3. MASK OPACITY SLIDER
    const mask_layer_opacity_sliderObj = this.createSlider(
      this.translations.maskOpacity,
      0.0,
      1.0,
      0.01,
      this.mask_opacity,
      (_, value) => {
        this.mask_opacity = parseFloat(value);
        this.maskCanvas.style.opacity = String(this.mask_opacity);

        if (this.mask_opacity == 0) {
          mask_layer_visibility_checkbox.checked = false;
        } else {
          mask_layer_visibility_checkbox.checked = true;
        }
      }
    );
    this.maskOpacitySlider = mask_layer_opacity_sliderObj.slider;

    // 4. PAINT LAYER CONTAINER
    const paint_layer_title = this.createContainerTitle('Paint Layer');
    const paint_layer_container = this.createContainer(false);
    paint_layer_container.classList.add(accentColor);
    paint_layer_container.classList.add('maskEditor_layerRow');

    const paint_layer_checkbox = document.createElement('input');
    paint_layer_checkbox.setAttribute('type', 'checkbox');
    paint_layer_checkbox.classList.add('maskEditor_sidePanelLayerCheckbox');
    paint_layer_checkbox.checked = true;
    paint_layer_checkbox.addEventListener('change', event => {
      if (!(event.target as HTMLInputElement)!.checked) {
        this.rgbCanvas.style.opacity = '0';
      } else {
        this.rgbCanvas.style.opacity = '1';
      }
    });

    const paint_layer_image_container = document.createElement('div');
    paint_layer_image_container.classList.add('maskEditor_sidePanelLayerPreviewContainer');
    paint_layer_image_container.innerHTML = `
      <svg viewBox="0 0 20 20">
        <path class="cls-1" d="M 17 6.965 c 0 0.235 -0.095 0.47 -0.275 0.655 l -6.51 6.52 c -0.045 0.035 -0.09 0.075 -0.135 0.11 c -0.035 -0.695 -0.605 -1.24 -1.305 -1.245 c 0.035 -0.06 0.08 -0.12 0.135 -0.17 l 6.52 -6.52 c 0.36 -0.36 0.945 -0.36 1.3 0 c 0.175 0.175 0.275 0.415 0.275 0.65 Z"/>
        <path class="cls-1" d="M 9.82 14.515 c 0 2.23 -3.23 1.59 -4.82 0 c 1.65 -0.235 2.375 -1.29 3.53 -1.29 c 0.715 0 1.29 0.58 1.29 1.29 Z"/>
      </svg>
    `;

    paint_layer_container.appendChild(paint_layer_checkbox);
    paint_layer_container.appendChild(paint_layer_image_container);
    paint_layer_container.appendChild(this.layerButtons.rgb);

    // Store reference to container for highlighting
    this.paintLayerContainer = paint_layer_container;

    // 5. BASE IMAGE LAYER CONTAINER
    const base_image_layer_title = this.createContainerTitle('Base Image Layer');
    const base_image_layer_container = this.createContainer(false);
    base_image_layer_container.classList.add(accentColor);
    base_image_layer_container.classList.add('maskEditor_layerRow');

    const base_image_layer_visibility_checkbox = document.createElement('input');
    base_image_layer_visibility_checkbox.setAttribute('type', 'checkbox');
    base_image_layer_visibility_checkbox.classList.add('maskEditor_sidePanelLayerCheckbox');
    base_image_layer_visibility_checkbox.checked = true;
    base_image_layer_visibility_checkbox.addEventListener('change', event => {
      if (!(event.target as HTMLInputElement)!.checked) {
        this.imgCanvas.style.opacity = '0';
      } else {
        this.imgCanvas.style.opacity = '1';
      }
    });

    const base_image_layer_image_container = document.createElement('div');
    base_image_layer_image_container.classList.add('maskEditor_sidePanelLayerPreviewContainer');

    const base_image_layer_image = document.createElement('img');
    base_image_layer_image.id = 'maskEditor_sidePanelImageLayerImage';
    base_image_layer_image.src = ''; // Will be set in setSidebarImage()
    this.sidebarImage = base_image_layer_image;

    base_image_layer_image_container.appendChild(base_image_layer_image);

    base_image_layer_container.appendChild(base_image_layer_visibility_checkbox);
    base_image_layer_container.appendChild(base_image_layer_image_container);

    // APPEND ALL CONTAINERS IN ORDER
    image_layer_settings_container.appendChild(image_layer_settings_title);
    image_layer_settings_container.appendChild(mask_layer_opacity_sliderObj.container);
    image_layer_settings_container.appendChild(mask_blending_options_title);
    image_layer_settings_container.appendChild(mask_blending_options_container);
    image_layer_settings_container.appendChild(mask_layer_title);
    image_layer_settings_container.appendChild(mask_layer_container);
    image_layer_settings_container.appendChild(paint_layer_title);
    image_layer_settings_container.appendChild(paint_layer_container);
    image_layer_settings_container.appendChild(base_image_layer_title);
    image_layer_settings_container.appendChild(base_image_layer_container);

    // Initialize the active layer highlighting
    this.updateActiveLayerHighlight();

    // Initialize button visibility based on current tool
    this.updateLayerButtonsForTool();

    return image_layer_settings_container;
  }

  // Method to be called when tool changes
  async onToolChange() {
    await this.updateLayerButtonsForTool();
  }

  private createHeadline(title: string) {
    const headline = document.createElement('h3');
    headline.classList.add('maskEditor_sidePanelTitle');
    headline.innerText = title;

    return headline;
  }

  private createContainer(flexDirection: boolean) {
    const container = document.createElement('div');
    if (flexDirection) {
      container.classList.add('maskEditor_sidePanelContainerColumn');
    } else {
      container.classList.add('maskEditor_sidePanelContainerRow');
    }

    return container;
  }

  private createContainerTitle(title: string) {
    const container_title = document.createElement('span');
    container_title.classList.add('maskEditor_sidePanelSubTitle');
    container_title.innerText = title;

    return container_title;
  }

  private createSlider(
    title: string,
    min: number,
    max: number,
    step: number,
    value: number,
    callback: (event: Event, value: string) => void
  ) {
    const slider_container = this.createContainer(true);
    const slider_title = this.createContainerTitle(title);
    const slider = document.createElement('input');
    slider.classList.add('maskEditor_sidePanelBrushRange');
    slider.setAttribute('type', 'range');
    slider.setAttribute('min', String(min));
    slider.setAttribute('max', String(max));
    slider.setAttribute('step', String(step));
    slider.setAttribute('value', String(value));
    slider.addEventListener('input', event => {
      callback(event, (event.target as HTMLInputElement).value);
    });
    slider_container.appendChild(slider_title);
    slider_container.appendChild(slider);

    return { container: slider_container, slider: slider };
  }

  private createToggle(title: string, callback: (event: Event, value: boolean) => void) {
    const outer_Container = this.createContainer(false);
    const toggle_title = this.createContainerTitle(title);

    const toggle_container = document.createElement('label');
    toggle_container.classList.add('maskEditor_sidePanelToggleContainer');

    const toggle_checkbox = document.createElement('input');
    toggle_checkbox.setAttribute('type', 'checkbox');
    toggle_checkbox.classList.add('maskEditor_sidePanelToggleCheckbox');
    toggle_checkbox.addEventListener('change', event => {
      callback(event, (event.target as HTMLInputElement).checked);
    });

    const toggleAccentColor = this.darkMode
      ? 'maskEditor_toggle_bg_dark'
      : 'maskEditor_toggle_bg_light';

    const toggle_switch = document.createElement('div');
    toggle_switch.classList.add('maskEditor_sidePanelToggleSwitch');
    toggle_switch.classList.add(toggleAccentColor);

    toggle_container.appendChild(toggle_checkbox);
    toggle_container.appendChild(toggle_switch);

    outer_Container.appendChild(toggle_title);
    outer_Container.appendChild(toggle_container);

    return outer_Container;
  }

  private createDropdown(
    title: string,
    options: string[],
    callback: (event: Event, value: string) => void
  ) {
    const sidePanelDropdownAccent = this.darkMode
      ? 'maskEditor_sidePanelDropdown_dark'
      : 'maskEditor_sidePanelDropdown_light';
    const dropdown_container = this.createContainer(false);
    const dropdown_title = this.createContainerTitle(title);

    const dropdown = document.createElement('select');
    dropdown.classList.add(sidePanelDropdownAccent);
    dropdown.classList.add('maskEditor_containerDropdown');

    options.forEach(option => {
      const option_element = document.createElement('option');
      option_element.value = option;
      option_element.innerText = option;
      dropdown.appendChild(option_element);
    });

    dropdown.addEventListener('change', event => {
      callback(event, (event.target as HTMLSelectElement).value);
    });

    dropdown_container.appendChild(dropdown_title);
    dropdown_container.appendChild(dropdown);

    return dropdown_container;
  }

  private createSeparator() {
    const separator = document.createElement('div');
    separator.classList.add('maskEditor_sidePanelSeparator');

    return separator;
  }

  //----------------

  private async createTopBar() {
    const buttonAccentColor = this.darkMode
      ? 'maskEditor_topPanelButton_dark'
      : 'maskEditor_topPanelButton_light';

    const iconButtonAccentColor = this.darkMode
      ? 'maskEditor_topPanelIconButton_dark'
      : 'maskEditor_topPanelIconButton_light';

    const top_bar = document.createElement('div');
    top_bar.id = 'maskEditor_topBar';

    const top_bar_title_container = document.createElement('div');
    top_bar_title_container.id = 'maskEditor_topBarTitleContainer';

    const top_bar_title = document.createElement('h1');
    top_bar_title.id = 'maskEditor_topBarTitle';
    top_bar_title.innerText = 'BizyAir';

    top_bar_title_container.appendChild(top_bar_title);

    const top_bar_shortcuts_container = document.createElement('div');
    top_bar_shortcuts_container.id = 'maskEditor_topBarShortcutsContainer';

    const top_bar_undo_button = document.createElement('div');
    top_bar_undo_button.id = 'maskEditor_topBarUndoButton';
    top_bar_undo_button.classList.add(iconButtonAccentColor);
    top_bar_undo_button.innerHTML =
      '<svg viewBox="0 0 15 15"><path d="M8.77,12.18c-.25,0-.46-.2-.46-.46s.2-.46.46-.46c1.47,0,2.67-1.2,2.67-2.67,0-1.57-1.34-2.67-3.26-2.67h-3.98l1.43,1.43c.18.18.18.47,0,.64-.18.18-.47.18-.64,0l-2.21-2.21c-.18-.18-.18-.47,0-.64l2.21-2.21c.18-.18.47-.18.64,0,.18.18.18.47,0,.64l-1.43,1.43h3.98c2.45,0,4.17,1.47,4.17,3.58,0,1.97-1.61,3.58-3.58,3.58Z"></path> </svg>';
    this.undoButton = top_bar_undo_button;

    top_bar_undo_button.addEventListener('click', () => {
      this.messageBroker.publish('undo');
    });

    const top_bar_redo_button = document.createElement('div');
    top_bar_redo_button.id = 'maskEditor_topBarRedoButton';
    top_bar_redo_button.classList.add(iconButtonAccentColor);
    top_bar_redo_button.innerHTML =
      '<svg viewBox="0 0 15 15"> <path class="cls-1" d="M6.23,12.18c-1.97,0-3.58-1.61-3.58-3.58,0-2.11,1.71-3.58,4.17-3.58h3.98l-1.43-1.43c-.18-.18-.18-.47,0-.64.18-.18.46-.18.64,0l2.21,2.21c.09.09.13.2.13.32s-.05.24-.13.32l-2.21,2.21c-.18.18-.47.18-.64,0-.18-.18-.18-.47,0-.64l1.43-1.43h-3.98c-1.92,0-3.26,1.1-3.26,2.67,0,1.47,1.2,2.67,2.67,2.67.25,0,.46.2.46.46s-.2.46-.46.46Z"/></svg>';
    this.redoButton = top_bar_redo_button;

    top_bar_redo_button.addEventListener('click', () => {
      this.messageBroker.publish('redo');
    });

    const top_bar_invert_button = document.createElement('button');
    top_bar_invert_button.id = 'maskEditor_topBarInvertButton';
    top_bar_invert_button.classList.add(buttonAccentColor);
    top_bar_invert_button.innerText = this.translations.invert;
    this.invertButton = top_bar_invert_button;
    top_bar_invert_button.addEventListener('click', () => {
      this.messageBroker.publish('invert');
    });

    const top_bar_clear_button = document.createElement('button');
    top_bar_clear_button.id = 'maskEditor_topBarClearButton';
    top_bar_clear_button.classList.add(buttonAccentColor);
    top_bar_clear_button.innerText = this.translations.clear;
    this.clearButton = top_bar_clear_button;

    top_bar_clear_button.addEventListener('click', () => {
      this.maskCtx.clearRect(0, 0, this.maskCanvas.width, this.maskCanvas.height);
      this.rgbCtx.clearRect(0, 0, this.rgbCanvas.width, this.rgbCanvas.height);
      this.messageBroker.publish('saveState');
    });

    const top_bar_save_button = document.createElement('button');
    top_bar_save_button.id = 'maskEditor_topBarSaveButton';
    top_bar_save_button.classList.add(buttonAccentColor);
    top_bar_save_button.innerText = this.translations.save;
    this.saveButton = top_bar_save_button;

    top_bar_save_button.addEventListener('click', () => {
      this.maskEditor.save();
    });

    const top_bar_cancel_button = document.createElement('button');
    top_bar_cancel_button.id = 'maskEditor_topBarCancelButton';
    top_bar_cancel_button.classList.add(buttonAccentColor);
    top_bar_cancel_button.innerText = this.translations.cancel;
    this.cancelButton = top_bar_cancel_button;

    top_bar_cancel_button.addEventListener('click', () => {
      this.maskEditor.destroy();
    });

    top_bar_shortcuts_container.appendChild(top_bar_undo_button);
    top_bar_shortcuts_container.appendChild(top_bar_redo_button);
    top_bar_shortcuts_container.appendChild(top_bar_invert_button);
    top_bar_shortcuts_container.appendChild(top_bar_clear_button);
    top_bar_shortcuts_container.appendChild(top_bar_save_button);
    top_bar_shortcuts_container.appendChild(top_bar_cancel_button);

    top_bar.appendChild(top_bar_title_container);
    top_bar.appendChild(top_bar_shortcuts_container);

    return top_bar;
  }

  toolElements: HTMLElement[] = [];
  toolSettings: Record<Tools, ToolInternalSettings> = {
    [Tools.Pan]: {
      container: document.createElement('div'),
      cursor: 'grab',
    },
    [Tools.MaskPen]: {
      container: document.createElement('div'),
      newActiveLayerOnSet: 'mask',
    },
    [Tools.Eraser]: {
      container: document.createElement('div'),
    },
    [Tools.PaintPen]: {
      container: document.createElement('div'),
      newActiveLayerOnSet: 'rgb',
    },
    [Tools.MaskBucket]: {
      container: document.createElement('div'),
      cursor: "url('/cursor/paintBucket.png') 30 25, auto",
      newActiveLayerOnSet: 'mask',
    },
    [Tools.MaskColorFill]: {
      container: document.createElement('div'),
      cursor: "url('/cursor/colorSelect.png') 15 25, auto",
      newActiveLayerOnSet: 'mask',
    },
    [Tools.Crop]: {
      container: document.createElement('div'),
      cursor: 'crosshair',
    },
    [Tools.Flip]: {
      container: document.createElement('div'),
      cursor: 'default',
    },
  };

  setToolTo(tool: Tools) {
    this.messageBroker.publish('setTool', tool);
    for (const toolElement of this.toolElements) {
      if (toolElement != this.toolSettings[tool].container) {
        toolElement.classList.remove('maskEditor_toolPanelContainerSelected');
      } else {
        toolElement.classList.add('maskEditor_toolPanelContainerSelected');
      }
    }

    // Hide all settings panels
    this.brushSettingsHTML.style.display = 'none';
    this.colorSelectSettingsHTML.style.display = 'none';
    this.paintBucketSettingsHTML.style.display = 'none';
    this.cropSettingsHTML.style.display = 'none';
    this.flipSettingsHTML.style.display = 'none';

    // Show the appropriate settings panel
    if (tool === Tools.MaskColorFill) {
      this.colorSelectSettingsHTML.style.display = 'flex';
    } else if (tool === Tools.MaskBucket) {
      this.paintBucketSettingsHTML.style.display = 'flex';
    } else if (tool === Tools.Crop) {
      this.cropSettingsHTML.style.display = 'flex';
      this.messageBroker.publish('activateCropTool', true);
    } else if (tool === Tools.Flip) {
      this.flipSettingsHTML.style.display = 'flex';
    } else {
      this.brushSettingsHTML.style.display = 'flex';
    }

    // Deactivate crop tool if switching away from it
    if (tool !== Tools.Crop) {
      this.messageBroker.publish('activateCropTool', false);
    }

    this.messageBroker.publish('setTool', tool);
    this.onToolChange();
    const newActiveLayer = this.toolSettings[tool]?.newActiveLayerOnSet;
    if (newActiveLayer) {
      this.setActiveLayer(newActiveLayer);
    }
    const cursor = this.toolSettings[tool].cursor;
    this.pointerZone.style.cursor = cursor ?? 'none';
    if (cursor) {
      this.brush.style.opacity = '0';
    }
  }

  private createToolPanel() {
    const tool_panel = document.createElement('div');
    tool_panel.id = 'maskEditor_toolPanel';
    this.toolPanel = tool_panel;
    const toolPanelHoverAccent = this.darkMode
      ? 'maskEditor_toolPanelContainerDark'
      : 'maskEditor_toolPanelContainerLight';

    this.toolElements = [];
    // mask pen tool
    const setupToolContainer = (tool: Tools) => {
      this.toolSettings[tool].container = document.createElement('div');
      this.toolSettings[tool].container.classList.add('maskEditor_toolPanelContainer');
      if (tool == Tools.MaskPen)
        this.toolSettings[tool].container.classList.add('maskEditor_toolPanelContainerSelected');
      this.toolSettings[tool].container.classList.add(toolPanelHoverAccent);
      this.toolSettings[tool].container.innerHTML = iconsHtml[tool];
      this.toolElements.push(this.toolSettings[tool].container);
      this.toolSettings[tool].container.addEventListener('click', () => {
        this.setToolTo(tool);
      });
      const activeIndicator = document.createElement('div');
      activeIndicator.classList.add('maskEditor_toolPanelIndicator');
      this.toolSettings[tool].container.appendChild(activeIndicator);
      tool_panel.appendChild(this.toolSettings[tool].container);
    };
    allTools.forEach(setupToolContainer);

    const setupZoomIndicatorContainer = () => {
      const toolPanel_zoomIndicator = document.createElement('div');
      toolPanel_zoomIndicator.classList.add('maskEditor_toolPanelZoomIndicator');
      toolPanel_zoomIndicator.classList.add(toolPanelHoverAccent);

      const toolPanel_zoomText = document.createElement('span');
      toolPanel_zoomText.id = 'maskEditor_toolPanelZoomText';
      toolPanel_zoomText.innerText = '100%';
      this.zoomTextHTML = toolPanel_zoomText;

      const toolPanel_DimensionsText = document.createElement('span');
      toolPanel_DimensionsText.id = 'maskEditor_toolPanelDimensionsText';
      toolPanel_DimensionsText.innerText = ' ';
      this.dimensionsTextHTML = toolPanel_DimensionsText;

      toolPanel_zoomIndicator.appendChild(toolPanel_zoomText);
      toolPanel_zoomIndicator.appendChild(toolPanel_DimensionsText);

      toolPanel_zoomIndicator.addEventListener('click', () => {
        this.messageBroker.publish('resetZoom');
      });
      tool_panel.appendChild(toolPanel_zoomIndicator);
    };
    setupZoomIndicatorContainer();

    return tool_panel;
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
    const offsetY = clientPoint.y - canvasRect.top; // 44 is the height of the top menu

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

    const brush_preview_gradient = document.createElement('div');
    brush_preview_gradient.id = 'maskEditor_brushPreviewGradient';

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

    // Store original imageUrl for sidebar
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

    this.dimensionsTextHTML.innerText = `${this.image.width}x${this.image.height}`;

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

    maskCtx.globalCompositeOperation = 'source-over';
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

  private loadImage(imagePath: URL): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image() as HTMLImageElement;
      image.crossOrigin = 'anonymous';
      image.onload = function () {
        resolve(image);
      };
      image.onerror = function (error) {
        reject(error);
      };
      image.src = imagePath.href;
    });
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

    // Now that brush size is constant, preview is simple
    const brushRadius = brushSettings.size * zoom_ratio;
    const previewSize = brushRadius * 2;

    if (this.brushSizeSlider) {
      this.brushSizeSlider.value = String(brushSettings.size);
    }
    if (this.brushHardnessSlider) {
      this.brushHardnessSlider.value = String(hardness);
    }

    brush.style.width = previewSize + 'px';
    brush.style.height = previewSize + 'px';
    brush.style.left = centerX - brushRadius + 'px';
    brush.style.top = centerY - brushRadius + 'px';

    if (hardness === 1) {
      this.brushPreviewGradient.style.background = 'rgba(255, 0, 0, 0.5)';
      return;
    }

    // Simplified gradient - hardness controls where the fade starts
    const midStop = hardness * 100;
    const outerStop = 100;

    this.brushPreviewGradient.style.background = `
      radial-gradient(
        circle,
        rgba(255, 0, 0, 0.5) 0%,
        rgba(255, 0, 0, 0.25) ${midStop}%,
        rgba(255, 0, 0, 0) ${outerStop}%
      )
    `;
  }

  getMaskBlendMode() {
    return this.maskBlendMode;
  }

  setSidebarImage() {
    this.sidebarImage.src = this.imageURL.href;
  }

  async getMaskColor() {
    if (this.maskBlendMode === MaskBlendMode.Black) {
      return { r: 0, g: 0, b: 0 };
    }
    if (this.maskBlendMode === MaskBlendMode.White) {
      return { r: 255, g: 255, b: 255 };
    }
    if (this.maskBlendMode === MaskBlendMode.Negative) {
      // negative effect only works with white color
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
      if (this.maskBlendMode === MaskBlendMode.White) {
        this.canvasBackground.style.background = 'black';
      } else {
        this.canvasBackground.style.background = 'white';
      }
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

  setBrushOpacity(opacity: number) {
    this.brush.style.opacity = String(opacity);
  }

  setSaveButtonEnabled(enabled: boolean) {
    this.saveButton.disabled = !enabled;
  }

  setSaveButtonText(text: string) {
    this.saveButton.innerText = text;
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

  handleSavingStateChange(isSaving: boolean) {
    if (isSaving) {
      // 禁用并更新保存按钮
      this.saveButton.disabled = true;
      this.saveButton.innerText = this.translations.saving + '...';
      this.saveButton.style.opacity = '0.6';
      this.saveButton.style.cursor = 'not-allowed';

      // 禁用其他操作按钮
      this.undoButton.style.pointerEvents = 'none';
      this.undoButton.style.opacity = '0.4';
      this.redoButton.style.pointerEvents = 'none';
      this.redoButton.style.opacity = '0.4';
      this.invertButton.disabled = true;
      this.invertButton.style.opacity = '0.4';
      this.clearButton.disabled = true;
      this.clearButton.style.opacity = '0.4';
      this.cancelButton.disabled = true;
      this.cancelButton.style.opacity = '0.4';

      // 禁用工具面板
      this.toolPanel.style.pointerEvents = 'none';
      this.toolPanel.style.opacity = '0.5';
    } else {
      // 恢复保存按钮
      this.saveButton.disabled = false;
      this.saveButton.innerText = this.translations.save;
      this.saveButton.style.opacity = '';
      this.saveButton.style.cursor = '';

      // 恢复其他操作按钮
      this.undoButton.style.pointerEvents = '';
      this.undoButton.style.opacity = '';
      this.redoButton.style.pointerEvents = '';
      this.redoButton.style.opacity = '';
      this.invertButton.disabled = false;
      this.invertButton.style.opacity = '';
      this.clearButton.disabled = false;
      this.clearButton.style.opacity = '';
      this.cancelButton.disabled = false;
      this.cancelButton.style.opacity = '';

      // 恢复工具面板
      this.toolPanel.style.pointerEvents = '';
      this.toolPanel.style.opacity = '';
    }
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
    }

    this.updateBrushPreview();
    this.setBrushPreviewGradientVisibility(false);
  }

  setZoomText(zoomText: string) {
    this.zoomTextHTML.innerText = zoomText;
  }

  setDimensionsText(dimensionsText: string) {
    this.dimensionsTextHTML.innerText = dimensionsText;
  }
}
