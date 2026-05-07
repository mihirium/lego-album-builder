export type LegoColor = {
  name: string;
  hex: string;
  rgb: [number, number, number];
  bricklinkColorId: number;
  lotsForSale: number;
  bricklinkUnitPrice: number;
};

export type MosaicCell = {
  x: number;
  y: number;
  color: LegoColor;
};

export type BuildSegment = {
  color: LegoColor;
  startColumn: number;
  endColumn: number;
  length: number;
};

export type BuildRow = {
  rowNumber: number;
  segments: BuildSegment[];
};

export type PieceCount = {
  color: LegoColor;
  count: number;
};

export type ShoppingRow = {
  color: LegoColor;
  count: number;
  bricklinkUrl: string;
  bricklinkTotal: number;
};

export type ShoppingSummary = {
  shoppingRows: ShoppingRow[];
  bricklinkGrandTotal: number;
  pricingMessage: string;
};

export type CropRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type GenerationMode = 'pixel' | 'edge';
