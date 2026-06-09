export enum BrushShape {
  Arc = 'arc',
  Rect = 'rect',
}

export enum Tools {
  Pan = 'pan',
  MaskPen = 'pen',
  PaintPen = 'rgbPaint',
  Eraser = 'eraser',
  MaskBucket = 'paintBucket',
  MaskColorFill = 'colorSelect',
  Crop = 'crop',
  Flip = 'flip',
}

export const allTools = [
  Tools.Pan,
  Tools.MaskPen,
  Tools.PaintPen,
  Tools.Eraser,
  Tools.MaskBucket,
  Tools.MaskColorFill,
  Tools.Crop,
  Tools.Flip,
];

export const allImageLayers = ['mask', 'rgb'] as const;
export type ImageLayer = (typeof allImageLayers)[number];

export interface ToolInternalSettings {
  container: HTMLElement;
  cursor?: string;
  newActiveLayerOnSet?: ImageLayer;
}

export enum CompositionOperation {
  SourceOver = 'source-over',
  DestinationOut = 'destination-out',
}

export enum MaskBlendMode {
  Black = 'black',
  White = 'white',
  Negative = 'negative',
}

export enum ColorComparisonMethod {
  Simple = 'simple',
  HSL = 'hsl',
  LAB = 'lab',
}

export interface Point {
  x: number;
  y: number;
}

export interface Offset {
  x: number;
  y: number;
}

export interface Brush {
  type: BrushShape;
  size: number;
  opacity: number;
  hardness: number;
  smoothingPrecision: number;
}

export type Callback = (data?: any) => void;

export type Ref = { filename: string; subfolder?: string; type?: string };

// Forward declaration for MaskEditorDialog
export interface MaskEditorDialog {
  getMessageBroker(): any; // Will be MessageBroker, but avoiding circular dependency
  save(): void;
  destroy(): void;
}

// Crop tool types
export enum CropMode {
  FreeRect = 'freeRect',
  FixedRatio = 'fixedRatio',
}

export interface CropRatio {
  label: string;
  width: number;
  height: number;
}

export interface CropSelection {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropSettings {
  mode: CropMode;
  ratio: CropRatio | null;
  selection: CropSelection | null;
}

// Flip tool types
export enum FlipDirection {
  Horizontal = 'horizontal',
  Vertical = 'vertical',
}

export interface HistoryItem {
  mask: ImageData;
  rgb: ImageData;
  img: ImageData;
  width: number;
  height: number;
}

// 可序列化的历史状态（用于编辑器间传递）
export interface SerializableHistoryState {
  maskDataUrl: string;
  rgbDataUrl: string;
  imgDataUrl: string;
  width: number;
  height: number;
}

// 编辑器状态导出数据
export interface EditorState {
  historyStates: SerializableHistoryState[];
  currentStateIndex: number;
  currentTool: Tools;
  brushSize: number;
  paintColor: string;
}
