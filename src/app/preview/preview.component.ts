import { Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { CropRect, GenerationMode, MosaicCell } from '../app.models';
import { LEGO_COLOR_PALETTE } from './preview.data';

type ResizeHandle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

@Component({
  selector: 'app-preview',
  imports: [],
  templateUrl: './preview.component.html',
  styleUrl: './preview.component.css'
})
export class PreviewComponent implements OnDestroy {
  @ViewChild('cropStage') private cropStageRef?: ElementRef<HTMLDivElement>;

  protected readonly palette = LEGO_COLOR_PALETTE;
  protected readonly resizeHandles: ResizeHandle[] = [
    'n',
    'ne',
    'e',
    'se',
    's',
    'sw',
    'w',
    'nw'
  ] as const;

  @Input({ required: true }) sourceImageUrl = '';
  @Input({ required: true }) albumLabel = '';
  @Input({ required: true }) sourceAspectRatio = 1;
  @Input({ required: true }) studsWide = 0;
  @Input({ required: true }) studsTall = 0;
  @Input({ required: true }) mosaicCells: MosaicCell[] = [];
  @Input({ required: true }) generationMode: GenerationMode = 'pixel';
  @Input({ required: true }) generationModes: Array<{ value: GenerationMode; label: string }> = [];
  @Input({ required: true }) cropRect: CropRect = {
    x: 0.1,
    y: 0.1,
    width: 0.8,
    height: 0.8
  };
  @Output() cropRectChange = new EventEmitter<CropRect>();
  @Output() generationModeChange = new EventEmitter<GenerationMode>();

  private activeDrag:
    | {
        mode: 'move' | 'resize';
        handle?: ResizeHandle;
        startRect: CropRect;
        pointerX: number;
        pointerY: number;
      }
    | undefined;

  private readonly handlePointerMove = (event: PointerEvent) => this.onPointerMove(event);
  private readonly handlePointerUp = () => this.stopDragging();

  protected cellTrackBy(index: number, cell: MosaicCell): string {
    return `${index}-${cell.x}-${cell.y}-${cell.color.hex}`;
  }

  protected colorTrackBy(index: number): number {
    return index;
  }

  protected handleTrackBy(index: number): number {
    return index;
  }

  protected modeTrackBy(index: number, mode: { value: GenerationMode }): string {
    return `${index}-${mode.value}`;
  }

  protected selectGenerationMode(mode: GenerationMode): void {
    this.generationModeChange.emit(mode);
  }

  protected startMove(event: PointerEvent): void {
    if (!this.sourceImageUrl) {
      return;
    }

    event.preventDefault();
    this.beginDrag('move', event, this.cropRect);
  }

  protected startResize(handle: ResizeHandle, event: PointerEvent): void {
    if (!this.sourceImageUrl) {
      return;
    }

    event.stopPropagation();
    event.preventDefault();
    this.beginDrag('resize', event, this.cropRect, handle);
  }

  protected get cropRectStyle(): { left: string; top: string; width: string; height: string } {
    return {
      left: `${this.cropRect.x * 100}%`,
      top: `${this.cropRect.y * 100}%`,
      width: `${this.cropRect.width * 100}%`,
      height: `${this.cropRect.height * 100}%`
    };
  }

  ngOnDestroy(): void {
    this.stopDragging();
  }

  private beginDrag(
    mode: 'move' | 'resize',
    event: PointerEvent,
    startRect: CropRect,
    handle?: ResizeHandle
  ): void {
    this.activeDrag = {
      mode,
      handle,
      startRect: { ...startRect },
      pointerX: event.clientX,
      pointerY: event.clientY
    };

    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.activeDrag || !this.cropStageRef) {
      return;
    }

    const bounds = this.cropStageRef.nativeElement.getBoundingClientRect();
    const deltaX = (event.clientX - this.activeDrag.pointerX) / bounds.width;
    const deltaY = (event.clientY - this.activeDrag.pointerY) / bounds.height;

    const nextRect =
      this.activeDrag.mode === 'move'
        ? this.moveRect(this.activeDrag.startRect, deltaX, deltaY)
        : this.resizeRect(this.activeDrag.startRect, this.activeDrag.handle!, deltaX, deltaY);

    this.cropRectChange.emit(nextRect);
  }

  private moveRect(startRect: CropRect, deltaX: number, deltaY: number): CropRect {
    return {
      ...startRect,
      x: this.clamp(startRect.x + deltaX, 0, 1 - startRect.width),
      y: this.clamp(startRect.y + deltaY, 0, 1 - startRect.height)
    };
  }

  private resizeRect(
    startRect: CropRect,
    handle: ResizeHandle,
    deltaX: number,
    deltaY: number
  ): CropRect {
    const minSize = 0.12;
    let { x, y, width, height } = startRect;

    if (handle.includes('e')) {
      width = this.clamp(startRect.width + deltaX, minSize, 1 - startRect.x);
    }

    if (handle.includes('s')) {
      height = this.clamp(startRect.height + deltaY, minSize, 1 - startRect.y);
    }

    if (handle.includes('w')) {
      x = this.clamp(startRect.x + deltaX, 0, startRect.x + startRect.width - minSize);
      width = startRect.width + (startRect.x - x);
    }

    if (handle.includes('n')) {
      y = this.clamp(startRect.y + deltaY, 0, startRect.y + startRect.height - minSize);
      height = startRect.height + (startRect.y - y);
    }

    width = Math.min(width, 1 - x);
    height = Math.min(height, 1 - y);

    return { x, y, width, height };
  }

  private stopDragging(): void {
    this.activeDrag = undefined;
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }
}
