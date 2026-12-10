import { Component, effect, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { AccountLayout } from '../shared/account-layout/account-layout';
import { AuthService, WishlistService } from '../core/services';
import { Listing } from '../core/models';

@Component({
  selector: 'app-wishlist',
  imports: [AccountLayout, DecimalPipe],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.scss',
})
export class Wishlist {
  private authService = inject(AuthService);
  private wishlistService = inject(WishlistService);
  private router = inject(Router);

  items = signal<Listing[]>([]);
  loading = signal<boolean>(true);
  removingId = signal<string | null>(null);
  private isLiveSession = false;

  constructor() {
    effect(() => {
      const user = this.authService.currentFirebaseUser();
      this.loadWishlist(Boolean(user));
    });
  }

  private async loadWishlist(isAuthenticated: boolean): Promise<void> {
    this.loading.set(true);

    if (!isAuthenticated) {
      this.isLiveSession = false;
      this.items.set(this.getPreviewWishlist());
      this.loading.set(false);
      return;
    }

    try {
      this.isLiveSession = true;
      const savedListings = await this.wishlistService.getUserWishlist();
      this.items.set(savedListings);
    } catch {
      this.isLiveSession = false;
      this.items.set(this.getPreviewWishlist());
    } finally {
      this.loading.set(false);
    }
  }

  async onRemoveFromWishlist(event: Event, item: Listing): Promise<void> {
    event.stopPropagation();
    if (!item.id || this.removingId() === item.id) return;

    this.removingId.set(item.id);
    try {
      if (this.isLiveSession) {
        await this.wishlistService.toggleWishlist(item.id);
      }
      this.items.update((current) => current.filter((entry) => entry.id !== item.id));
    } finally {
      this.removingId.set(null);
    }
  }

  onOpenItem(item: Listing): void {
    if (!item.id) return;
    this.router.navigate(['/item-details', item.id]);
  }

  private getPreviewWishlist(): Listing[] {
    return [
      {
        id: 'wish-1',
        sellerId: 'seller-1',
        sellerName: 'Daniel Foster',
        sellerAvatar: '/images/profile.png',
        title: 'Mid-century lounge chair',
        description: 'Solid walnut frame lounge chair.',
        price: 180,
        category: 'Furniture',
        condition: 'Like new',
        location: 'Mission District · 1.2 mi',
        photoUrl: '/images/chair.png',
        status: 'Sold',
        views: 124,
        saves: 12,
        createdAt: new Date(),
      },
      {
        id: 'wish-2',
        sellerId: 'seller-2',
        sellerName: 'Jordan',
        sellerAvatar: '/images/profile.png',
        title: 'Fujifilm X-T30 II',
        description: 'Mirrorless camera body in silver.',
        price: 650,
        category: 'Electronics',
        condition: 'Like new',
        location: 'Hayes Valley · 2.4 mi',
        photoUrl: '/images/chair.png',
        status: 'Available',
        views: 310,
        saves: 24,
        createdAt: new Date(),
      },
      {
        id: 'wish-3',
        sellerId: 'seller-3',
        sellerName: 'Maya',
        sellerAvatar: '/images/profile.png',
        title: 'Mushroom table lamp',
        description: 'Warm glass bedside lamp.',
        price: 45,
        category: 'Furniture',
        condition: 'Like new',
        location: 'Sunset District · 3.1 mi',
        photoUrl: '/images/chair.png',
        status: 'Available',
        views: 86,
        saves: 8,
        createdAt: new Date(),
      },
      {
        id: 'wish-4',
        sellerId: 'seller-4',
        sellerName: 'Alex',
        sellerAvatar: '/images/profile.png',
        title: 'Sony WH-1000XM5',
        description: 'Wireless noise-cancelling headphones.',
        price: 190,
        category: 'Electronics',
        condition: 'Like new',
        location: 'North Beach · 1.8 mi',
        photoUrl: '/images/chair.png',
        status: 'Sold',
        views: 208,
        saves: 19,
        createdAt: new Date(),
      },
    ];
  }
}