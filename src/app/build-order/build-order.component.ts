import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { BricklinkPricingService } from './bricklink-pricing.service';
import { BuildRow, BuildSegment, PieceCount, ShoppingSummary } from '../app.models';

@Component({
  selector: 'app-build-order',
  imports: [],
  templateUrl: './build-order.component.html',
  styleUrl: './build-order.component.css'
})
export class BuildOrderComponent implements OnChanges {
  private readonly bricklinkPricingService = inject(BricklinkPricingService);

  @Input({ required: true }) buildRows: BuildRow[] = [];
  @Input({ required: true }) pieceCounts: PieceCount[] = [];
  @Output() shoppingSummaryChange = new EventEmitter<ShoppingSummary>();

  protected isRefreshingPricing = false;

  protected rowTrackBy(index: number, row: BuildRow): number {
    return row.rowNumber + index;
  }

  protected segmentTrackBy(index: number, segment: BuildSegment): string {
    return `${index}-${segment.color.name}-${segment.startColumn}-${segment.endColumn}`;
  }

  async ngOnChanges(changes: SimpleChanges): Promise<void> {
    if (!changes['pieceCounts']) {
      return;
    }

    this.isRefreshingPricing = true;

    try {
      const summary = await this.bricklinkPricingService.getShoppingSummary(this.pieceCounts);
      this.shoppingSummaryChange.emit(summary);
    } finally {
      this.isRefreshingPricing = false;
    }
  }
}
