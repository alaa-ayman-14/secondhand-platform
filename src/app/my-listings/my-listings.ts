import { Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { AccountLayout } from '../shared/account-layout/account-layout';
import { AuthService, ListingService } from '../core/services';
import { Listing } from '../core/models';

export type ListingFilterTab = 'All' | 'Available' | 'Sold';

@Component({
  selector: 'app-my-listings',
  imports: [AccountLayout, DatePipe, DecimalPipe],
  templateUrl: './my-listings.html',
  styleUrl: './my-listings.scss',
})
export class MyListings {
  private authService = inject(AuthService);
  private listingService = inject(ListingService);
  private router = inject(Router);

  activeTab = signal<ListingFilterTab>('All');
  listings = signal<Listing[]>([]);
  loading = signal<boolean>(true);
  deletingId = signal<string | null>(null);
  private isLiveSession = false;

  filteredListings = computed(() => {
    const tab = this.activeTab();
    const all = this.listings();
    if (tab === 'All') return all;
    return all.filter((item) => item.status === tab);
  });

  constructor() {
    effect(() => {
      const user = this.authService.currentFirebaseUser();
      this.loadListings(user?.uid ?? null);
    });
  }

  setTab(tab: ListingFilterTab): void {
    this.activeTab.set(tab);
  }

  private async loadListings(sellerId: string | null): Promise<void> {
    this.loading.set(true);

    if (!sellerId) {
      this.isLiveSession = false;
      this.listings.set(this.getPreviewListings());
      this.loading.set(false);
      return;
    }

    try {
      this.isLiveSession = true;
      const items = await this.listingService.getListingsBySeller(sellerId);
      this.listings.set(items);
    } catch {
      this.isLiveSession = false;
      this.listings.set(this.getPreviewListings());
    } finally {
      this.loading.set(false);
    }
  }

  onEdit(item: Listing): void {
    this.router.navigate(['/edit-listing'], {
      queryParams: item.id ? { id: item.id } : undefined,
    });
  }

  onView(item: Listing): void {
    if (!item.id) return;
    this.router.navigate(['/item-details', item.id]);
  }

  async onDelete(item: Listing): Promise<void> {
    if (!item.id) return;
    const confirmed = window.confirm(`Delete "${item.title}"? This cannot be undone.`);
    if (!confirmed) return;

    this.deletingId.set(item.id);
    try {
      if (this.isLiveSession) {
        await this.listingService.deleteListing(item.id);
      }
      this.listings.update((current) => current.filter((l) => l.id !== item.id));
    } finally {
      this.deletingId.set(null);
    }
  }

  toDate(value: any): Date | null {
    if (!value) return null;
    if (typeof value.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    return new Date(value);
  }

  private getPreviewListings(): Listing[] {
    return [
      {
        id: 'preview-1',
        sellerId: 'preview',
        sellerName: 'You',
        sellerAvatar: '/images/profile.png',
        title: 'Mid-century lounge chair',
        description: 'Solid walnut arms and olive upholstery.',
        price: 180,
        category: 'Furniture',
        condition: 'Like new',
        location: 'Mission District',
        photoUrl: '/images/chair.png',
        status: 'Available',
        views: 124,
        saves: 12,
        createdAt: new Date('2026-11-10'),
      },
      {
        id: 'preview-2',
        sellerId: 'preview',
        sellerName: 'You',
        sellerAvatar: '/images/profile.png',
        title: 'Mushroom table lamp',
        description: 'Warm ribbed glass ambient lamp.',
        price: 45,
        category: 'Furniture',
        condition: 'Like new',
        location: 'Sunset District',
        photoUrl: '/images/chair.png',
        status: 'Available',
        views: 86,
        saves: 8,
        createdAt: new Date('2026-11-12'),
      },
      {
        id: 'preview-3',
        sellerId: 'preview',
        sellerName: 'You',
        sellerAvatar: '/images/profile.png',
        title: 'Sony WH-1000XM5',
        description: 'Silver wireless noise-cancelling headphones.',
        price: 190,
        category: 'Electronics',
        condition: 'Like new',
        location: 'North Beach',
        photoUrl: '/images/chair.png',
        status: 'Sold',
        views: 208,
        saves: 19,
        createdAt: new Date('2026-11-01'),
        soldAt: new Date('2026-11-15'),
      },
    ];
  }
}