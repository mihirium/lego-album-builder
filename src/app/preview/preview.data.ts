import { LegoColor } from '../app.models';

export const LEGO_COLOR_PALETTE: LegoColor[] = [
  { name: 'White', hex: '#ffffff', rgb: [255, 255, 255], bricklinkColorId: 1, lotsForSale: 9687, bricklinkUnitPrice: 0.02 },
  { name: 'Light Bluish Gray', hex: '#a0a5a9', rgb: [160, 165, 169], bricklinkColorId: 86, lotsForSale: 8619, bricklinkUnitPrice: 0.02 },
  { name: 'Dark Bluish Gray', hex: '#6c6e68', rgb: [108, 110, 104], bricklinkColorId: 85, lotsForSale: 7950, bricklinkUnitPrice: 0.03 },
  { name: 'Black', hex: '#05131d', rgb: [5, 19, 29], bricklinkColorId: 11, lotsForSale: 9051, bricklinkUnitPrice: 0.02 },
  { name: 'Dark Red', hex: '#720e0f', rgb: [114, 14, 15], bricklinkColorId: 59, lotsForSale: 2584, bricklinkUnitPrice: 0.04 },
  { name: 'Red', hex: '#c91a09', rgb: [201, 26, 9], bricklinkColorId: 5, lotsForSale: 10361, bricklinkUnitPrice: 0.02 },
  { name: 'Reddish Brown', hex: '#582a12', rgb: [88, 42, 18], bricklinkColorId: 88, lotsForSale: 8036, bricklinkUnitPrice: 0.03 },
  { name: 'Dark Tan', hex: '#958a73', rgb: [149, 138, 115], bricklinkColorId: 69, lotsForSale: 2090, bricklinkUnitPrice: 0.04 },
  { name: 'Tan', hex: '#e4cd9e', rgb: [228, 205, 158], bricklinkColorId: 2, lotsForSale: 7873, bricklinkUnitPrice: 0.03 },
  { name: 'Dark Orange', hex: '#a95500', rgb: [169, 85, 0], bricklinkColorId: 68, lotsForSale: 3449, bricklinkUnitPrice: 0.04 },
  { name: 'Orange', hex: '#fe8a18', rgb: [254, 138, 24], bricklinkColorId: 4, lotsForSale: 7857, bricklinkUnitPrice: 0.03 },
  { name: 'Yellow', hex: '#f2cd37', rgb: [242, 205, 55], bricklinkColorId: 3, lotsForSale: 8811, bricklinkUnitPrice: 0.02 },
  { name: 'Bright Light Yellow', hex: '#fff03a', rgb: [255, 240, 58], bricklinkColorId: 103, lotsForSale: 2542, bricklinkUnitPrice: 0.04 },
  { name: 'Lime', hex: '#bbe90b', rgb: [187, 233, 11], bricklinkColorId: 34, lotsForSale: 8576, bricklinkUnitPrice: 0.03 },
  { name: 'Green', hex: '#237841', rgb: [35, 120, 65], bricklinkColorId: 6, lotsForSale: 6417, bricklinkUnitPrice: 0.03 },
  { name: 'Dark Green', hex: '#184632', rgb: [24, 70, 50], bricklinkColorId: 80, lotsForSale: 3, bricklinkUnitPrice: 0.05 },
  { name: 'Blue', hex: '#0055bf', rgb: [0, 85, 191], bricklinkColorId: 7, lotsForSale: 8110, bricklinkUnitPrice: 0.03 },
  { name: 'Medium Azure', hex: '#36aebf', rgb: [54, 174, 191], bricklinkColorId: 156, lotsForSale: 5904, bricklinkUnitPrice: 0.05 },
  { name: 'Lavender', hex: '#e1d5ed', rgb: [225, 213, 237], bricklinkColorId: 154, lotsForSale: 67, bricklinkUnitPrice: 0.05 }
];

export function findClosestLegoColor(
  palette: LegoColor[],
  red: number,
  green: number,
  blue: number
): LegoColor {
  let bestColor = palette[0];
  let smallestDistance = Number.POSITIVE_INFINITY;

  for (const color of palette) {
    const [paletteRed, paletteGreen, paletteBlue] = color.rgb;
    const distance =
      (red - paletteRed) ** 2 +
      (green - paletteGreen) ** 2 +
      (blue - paletteBlue) ** 2;

    if (distance < smallestDistance) {
      smallestDistance = distance;
      bestColor = color;
    }
  }

  return bestColor;
}
