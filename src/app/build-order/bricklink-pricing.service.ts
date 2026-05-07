import { Injectable } from '@angular/core';
import { PieceCount, ShoppingRow, ShoppingSummary } from '../app.models';

@Injectable({ providedIn: 'root' })
export class BricklinkPricingService {
  private readonly bricklinkPartUrl = 'https://www.bricklink.com/v2/catalog/catalogitem.page?P=4073#T=C';
  private readonly proxyUrls = [
    'https://api.allorigins.win/raw?url=',
    'https://corsproxy.io/?'
  ];

  async getShoppingSummary(pieceCounts: PieceCount[]): Promise<ShoppingSummary> {
    const fallbackRows = this.buildFallbackRows(pieceCounts);
    const fallbackSummary = this.buildSummary(
      fallbackRows,
      'Showing fallback BrickLink estimates. Live BrickLink scraping is often blocked in the browser by cross-origin protections.'
    );

    if (!pieceCounts.length) {
      return this.buildSummary([], 'Upload an image to generate BrickLink shopping data.');
    }

    try {
      const html = await this.fetchBricklinkHtml();
      const scrapedLots = this.parseLotsForSale(html);
      const rows = this.buildRowsWithLots(pieceCounts, scrapedLots);

      return this.buildSummary(
        rows,
        'BrickLink availability was refreshed from the 4073 part page for the colors used in this build.'
      );
    } catch {
      return fallbackSummary;
    }
  }

  private async fetchBricklinkHtml(): Promise<string> {
    let lastError: unknown;

    for (const proxyUrl of this.proxyUrls) {
      try {
        const response = await fetch(`${proxyUrl}${encodeURIComponent(this.bricklinkPartUrl)}`);
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }

        return await response.text();
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error ? lastError : new Error('BrickLink fetch failed');
  }

  private parseLotsForSale(html: string): Map<string, number> {
    const result = new Map<string, number>();
    const normalizedHtml = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const pattern = /([A-Za-z][A-Za-z\s-]+?)\s*\(([\d,]+)\)/g;

    let match = pattern.exec(normalizedHtml);
    while (match) {
      const colorName = match[1].trim();
      const lotsForSale = Number(match[2].replace(/,/g, ''));

      if (!Number.isNaN(lotsForSale)) {
        result.set(colorName, lotsForSale);
      }

      match = pattern.exec(normalizedHtml);
    }

    return result;
  }

  private buildRowsWithLots(pieceCounts: PieceCount[], scrapedLots: Map<string, number>): ShoppingRow[] {
    return pieceCounts.map((piece) => {
      const lotsForSale = scrapedLots.get(piece.color.name) ?? piece.color.lotsForSale;

      return {
        color: {
          ...piece.color,
          lotsForSale
        },
        count: piece.count,
        bricklinkUrl: `https://www.bricklink.com/v2/catalog/catalogitem.page?P=4073#T=C&C=${piece.color.bricklinkColorId}`,
        bricklinkTotal: piece.count * piece.color.bricklinkUnitPrice
      };
    });
  }

  private buildFallbackRows(pieceCounts: PieceCount[]): ShoppingRow[] {
    return pieceCounts.map((piece) => ({
      color: piece.color,
      count: piece.count,
      bricklinkUrl: `https://www.bricklink.com/v2/catalog/catalogitem.page?P=4073#T=C&C=${piece.color.bricklinkColorId}`,
      bricklinkTotal: piece.count * piece.color.bricklinkUnitPrice
    }));
  }

  private buildSummary(shoppingRows: ShoppingRow[], pricingMessage: string): ShoppingSummary {
    return {
      shoppingRows,
      bricklinkGrandTotal: shoppingRows.reduce((total, row) => total + row.bricklinkTotal, 0),
      pricingMessage
    };
  }
}
