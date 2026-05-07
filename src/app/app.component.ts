import { Component, OnDestroy } from '@angular/core';
import { BuildOrderComponent } from './build-order/build-order.component';
import { BuildRow, CropRect, GenerationMode, MosaicCell, PieceCount, ShoppingRow, ShoppingSummary } from './app.models';
import { PieceSummaryComponent } from './piece-summary/piece-summary.component';
import { findClosestLegoColor, LEGO_COLOR_PALETTE } from './preview/preview.data';
import { PreviewComponent } from './preview/preview.component';

@Component({
  selector: 'app-root',
  imports: [PreviewComponent, PieceSummaryComponent, BuildOrderComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnDestroy {
  protected readonly title = 'Album Brick Studio';
  protected readonly generationModes: Array<{ value: GenerationMode; label: string }> = [
    { value: 'pixel', label: 'Original pixel match' },
    { value: 'edge', label: 'Edge-preserved' }
  ];
  protected studsWide = 40;
  protected studsTall = 40;
  protected sourceImageUrl = '';
  protected albumLabel = 'No image loaded';
  protected isProcessing = false;
  protected errorMessage = '';
  protected mosaicCells: MosaicCell[] = [];
  protected buildRows: BuildRow[] = [];
  protected pieceCounts: PieceCount[] = [];
  protected totalPieces = 0;
  protected shoppingRows: ShoppingRow[] = [];
  protected bricklinkGrandTotal = 0;
  protected pricingMessage = 'Upload an image to generate BrickLink shopping data.';
  protected sourceAspectRatio = 1;
  protected generationMode: GenerationMode = 'pixel';
  protected cropRect: CropRect = {
    x: 0.1,
    y: 0.1,
    width: 0.8,
    height: 0.8
  };

  private loadedImage: HTMLImageElement | null = null;
  private previewObjectUrl = '';

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.errorMessage = '';
    this.albumLabel = file.name;
    this.releasePreviewUrl();
    this.previewObjectUrl = URL.createObjectURL(file);
    this.sourceImageUrl = this.previewObjectUrl;
    this.isProcessing = true;

    try {
      this.loadedImage = await this.loadImage(file);
      this.sourceAspectRatio = this.loadedImage.width / this.loadedImage.height;
      this.cropRect = {
        x: 0.1,
        y: 0.1,
        width: 0.8,
        height: 0.8
      };
      this.rebuildMosaic();
    } catch {
      this.errorMessage = 'The image could not be read. Try a JPG or PNG album cover.';
      this.resetMosaic();
    } finally {
      this.isProcessing = false;
    }
  }

  protected onStudWidthChange(event: Event): void {
    const nextWidth = Number((event.target as HTMLInputElement).value);
    this.studsWide = nextWidth;

    if (this.loadedImage) {
      this.rebuildMosaic();
    }
  }

  protected onGenerationModeChange(mode: GenerationMode): void {
    this.generationMode = mode;

    if (this.loadedImage) {
      this.rebuildMosaic();
    }
  }

  protected onShoppingSummaryChange(summary: ShoppingSummary): void {
    this.shoppingRows = summary.shoppingRows;
    this.bricklinkGrandTotal = summary.bricklinkGrandTotal;
    this.pricingMessage = summary.pricingMessage;
  }

  protected onCropRectChange(cropRect: CropRect): void {
    this.cropRect = cropRect;

    if (this.loadedImage) {
      this.rebuildMosaic();
    }
  }

  ngOnDestroy(): void {
    this.releasePreviewUrl();
  }

  private async loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const objectUrl = URL.createObjectURL(file);

      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };

      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not load image'));
      };

      image.src = objectUrl;
    });
  }

  private rebuildMosaic(): void {
    if (!this.loadedImage) {
      return;
    }

    const aspectRatio = this.loadedImage.height / this.loadedImage.width;
    this.studsTall = Math.max(24, Math.round(this.studsWide * aspectRatio));

    const canvas = document.createElement('canvas');
    canvas.width = this.studsWide;
    canvas.height = this.studsTall;

    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      this.errorMessage = 'Canvas rendering is unavailable in this browser.';
      return;
    }

    context.imageSmoothingEnabled = true;

    const { width, height } = this.loadedImage;
    const sourceX = width * this.cropRect.x;
    const sourceY = height * this.cropRect.y;
    const cropWidth = width * this.cropRect.width;
    const cropHeight = height * this.cropRect.height;
    this.studsTall = Math.max(24, Math.round(this.studsWide * (cropHeight / cropWidth)));

    context.drawImage(
      this.loadedImage,
      sourceX,
      sourceY,
      cropWidth,
      cropHeight,
      0,
      0,
      this.studsWide,
      this.studsTall
    );

    const imageData = context.getImageData(0, 0, this.studsWide, this.studsTall);
    const data =
      this.generationMode === 'edge'
        ? this.createEdgePreservedData(imageData.data, this.studsWide, this.studsTall)
        : imageData.data;
    const cells: MosaicCell[] = [];
    const counts = new Map<string, PieceCount>();
    const rows: BuildRow[] = [];

    for (let y = 0; y < this.studsTall; y += 1) {
      const rowCells: MosaicCell[] = [];

      for (let x = 0; x < this.studsWide; x += 1) {
        const offset = (y * this.studsWide + x) * 4;
        const matchedColor = findClosestLegoColor(
          LEGO_COLOR_PALETTE,
          data[offset],
          data[offset + 1],
          data[offset + 2]
        );
        const cell: MosaicCell = { x, y, color: matchedColor };

        rowCells.push(cell);
        cells.push(cell);

        const existing = counts.get(matchedColor.name);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(matchedColor.name, { color: matchedColor, count: 1 });
        }
      }

      rows.push({
        rowNumber: y + 1,
        segments: this.createSegments(rowCells)
      });
    }

    this.mosaicCells = cells;
    this.buildRows = rows;
    this.pieceCounts = [...counts.values()].sort((left, right) => right.count - left.count);
    this.totalPieces = cells.length;
  }

  private createSegments(rowCells: MosaicCell[]) {
    return rowCells.reduce<BuildRow['segments']>((segments, cell) => {
      const previous = segments[segments.length - 1];
      if (previous && previous.color.name === cell.color.name) {
        previous.endColumn = cell.x + 1;
        previous.length += 1;
        return segments;
      }

      segments.push({
        color: cell.color,
        startColumn: cell.x + 1,
        endColumn: cell.x + 1,
        length: 1
      });

      return segments;
    }, []);
  }

  private createEdgePreservedData(
    source: Uint8ClampedArray,
    width: number,
    height: number
  ): Uint8ClampedArray {
    const output = new Uint8ClampedArray(source);
    const radius = 1;
    const threshold = 42;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const centerOffset = (y * width + x) * 4;
        const centerRed = source[centerOffset];
        const centerGreen = source[centerOffset + 1];
        const centerBlue = source[centerOffset + 2];

        let redTotal = 0;
        let greenTotal = 0;
        let blueTotal = 0;
        let samples = 0;

        for (let sampleY = Math.max(0, y - radius); sampleY <= Math.min(height - 1, y + radius); sampleY += 1) {
          for (let sampleX = Math.max(0, x - radius); sampleX <= Math.min(width - 1, x + radius); sampleX += 1) {
            const sampleOffset = (sampleY * width + sampleX) * 4;
            const sampleRed = source[sampleOffset];
            const sampleGreen = source[sampleOffset + 1];
            const sampleBlue = source[sampleOffset + 2];
            const colorDistance = Math.sqrt(
              (centerRed - sampleRed) ** 2 +
              (centerGreen - sampleGreen) ** 2 +
              (centerBlue - sampleBlue) ** 2
            );

            if (colorDistance <= threshold) {
              redTotal += sampleRed;
              greenTotal += sampleGreen;
              blueTotal += sampleBlue;
              samples += 1;
            }
          }
        }

        if (samples > 0) {
          output[centerOffset] = Math.round(redTotal / samples);
          output[centerOffset + 1] = Math.round(greenTotal / samples);
          output[centerOffset + 2] = Math.round(blueTotal / samples);
        }
      }
    }

    return output;
  }

  private resetMosaic(): void {
    this.loadedImage = null;
    this.mosaicCells = [];
    this.buildRows = [];
    this.pieceCounts = [];
    this.totalPieces = 0;
    this.shoppingRows = [];
    this.bricklinkGrandTotal = 0;
    this.pricingMessage = 'Upload an image to generate BrickLink shopping data.';
    this.sourceAspectRatio = 1;
    this.cropRect = {
      x: 0.1,
      y: 0.1,
      width: 0.8,
      height: 0.8
    };
    this.studsTall = this.studsWide;
  }

  private releasePreviewUrl(): void {
    if (!this.previewObjectUrl) {
      return;
    }

    URL.revokeObjectURL(this.previewObjectUrl);
    this.previewObjectUrl = '';
  }
}
