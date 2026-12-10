import { Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { AccountLayout } from '../shared/account-layout/account-layout';
import { AuthService, PurchaseService } from '../core/services';
import { Purchase, PurchaseStatus } from '../core/models';

export type PurchaseFilterTab = 'All' | PurchaseStatus;

@Component({
  selector: 'app-my-purchases',
  imports: [AccountLayout, DatePipe, DecimalPipe],
  templateUrl: './my-purchases.html',
  styleUrl: './my-purchases.scss',
})
export class MyPurchases {
  private authService = inject(AuthService);
  private purchaseService = inject(PurchaseService);
  private router = inject(Router);

  activeTab = signal<PurchaseFilterTab>('All');
  purchases = signal<Purchase[]>([]);
  loading = signal<boolean>(true);

  filteredPurchases = computed(() => {
    const tab = this.activeTab();
    const all = this.purchases();
    if (tab === 'All') return all;
    return all.filter((item) => item.status === tab);
  });

  constructor() {
    effect(() => {
      const user = this.authService.currentFirebaseUser();
      this.loadPurchases(Boolean(user));
    });
  }

  setTab(tab: PurchaseFilterTab): void {
    this.activeTab.set(tab);
  }

  private async loadPurchases(isAuthenticated: boolean): Promise<void> {
    this.loading.set(true);

    if (!isAuthenticated) {
      this.purchases.set(this.getPreviewPurchases());
      this.loading.set(false);
      return;
    }

    try {
      const items = await this.purchaseService.getMyPurchases();
      this.purchases.set(items);
    } catch {
      this.purchases.set(this.getPreviewPurchases());
    } finally {
      this.loading.set(false);
    }
  }

  onLeaveReview(purchase: Purchase): void {
    this.router.navigate(['/rate-feedback'], {
      queryParams: {
        purchaseId: purchase.id,
        sellerName: purchase.sellerName,
        sellerId: purchase.sellerId,
        listingTitle: purchase.listingTitle,
      },
    });
  }

  toDate(value: any): Date | null {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    return new Date(value);
  }

  private getPreviewPurchases(): Purchase[] {
    return [
      {
        id: 'purchase-1',
        listingId: 'listing-1',
        listingTitle: 'Fujifilm X-T30 II',
        listingPhoto: '/images/chair.png',
        price: 650,
        buyerId: 'preview-buyer',
        buyerName: 'You',
        sellerId: 'seller-1',
        sellerName: 'Daniel Foster',
        status: 'Complete',
        hasReviewed: false,
        createdAt: new Date('2026-11-12'),
        completedAt: new Date('2026-11-12'),
      },
      {
        id: 'purchase-2',
        listingId: 'listing-2',
        listingTitle: 'Mid-century lounge chair',
        listingPhoto: '/images/chair.png',
        price: 180,
        buyerId: 'preview-buyer',
        buyerName: 'You',
        sellerId: 'seller-1',
        sellerName: 'Daniel Foster',
        status: 'Pending',
        hasReviewed: false,
        createdAt: new Date('2026-11-14'),
        completedAt: null,
      },
      {
        id: 'purchase-3',
        listingId: 'listing-3',
        listingTitle: 'Mushroom table lamp',
        listingPhoto: '/images/chair.png',
        price: 45,
        buyerId: 'preview-buyer',
        buyerName: 'You',
        sellerId: 'seller-1',
        sellerName: 'Daniel Foster',
        status: 'Rejected',
        hasReviewed: false,
        createdAt: new Date('2026-11-12'),
        completedAt: null,
      },
      {
        id: 'purchase-4',
        listingId: 'listing-4',
        listingTitle: 'Fujifilm X-T30 II',
        listingPhoto: '/images/chair.png',
        price: 650,
        buyerId: 'preview-buyer',
        buyerName: 'You',
        sellerId: 'seller-1',
        sellerName: 'Daniel Foster',
        status: 'Complete',
        hasReviewed: true,
        createdAt: new Date('2026-11-12'),
        completedAt: new Date('2026-11-12'),
      },
    ];
  }
}