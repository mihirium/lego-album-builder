import { Component, Input } from '@angular/core';
import { ShoppingRow } from '../app.models';

@Component({
  selector: 'app-piece-summary',
  imports: [],
  templateUrl: './piece-summary.component.html',
  styleUrl: './piece-summary.component.css'
})
export class PieceSummaryComponent {
  @Input({ required: true }) totalPieces = 0;
  @Input({ required: true }) shoppingRows: ShoppingRow[] = [];
  @Input({ required: true }) bricklinkGrandTotal = 0;
  @Input() pricingMessage = '';

  private readonly currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  });

  protected shoppingTrackBy(index: number, row: ShoppingRow): string {
    return `${index}-${row.color.name}-${row.count}`;
  }

  protected formatCurrency(value: number): string {
    return this.currencyFormatter.format(value);
  }

  protected formatCount(value: number): string {
    return value.toLocaleString('en-US');
  }
}
