import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccountLayout } from '../shared/account-layout/account-layout';
import {
  AuthService,
  NotificationService,
  PurchaseService,
} from '../core/services';
import { AppNotification } from '../core/models';

@Component({
  selector: 'app-notifications',
  imports: [AccountLayout],
  templateUrl: './notifications.html',
  styleUrl: './notifications.scss',
})
export class Notifications {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private purchaseService = inject(PurchaseService);
  private router = inject(Router);

  processingId = signal<string | null>(null);
  private previewNotifications = signal<AppNotification[]>(this.getPreviewNotifications());

  items = computed(() => {
    const isAuthenticated = Boolean(this.authService.currentFirebaseUser());
    return isAuthenticated
      ? this.notificationService.notifications()
      : this.previewNotifications();
  });

  async onNotificationClick(notif: AppNotification): Promise<void> {
    if (!notif.id) return;

    if (!notif.isRead) {
      if (this.authService.currentFirebaseUser()) {
        await this.notificationService.markAsRead(notif.id);
      } else {
        this.previewNotifications.update((list) =>
          list.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
      }
    }

    if (notif.type === 'NEW_MESSAGE') {
      this.router.navigate(['/messages']);
    } else if (
      (notif.type === 'PRICE_DROP' || notif.type === 'ITEM_SOLD') &&
      notif.referenceId
    ) {
      this.router.navigate(['/item-details', notif.referenceId]);
    }
  }

  async onRespondToBuyRequest(
    event: Event,
    notif: AppNotification,
    decision: 'Complete' | 'Rejected'
  ): Promise<void> {
    event.stopPropagation();
    if (!notif.id || !notif.purchaseId || this.processingId() === notif.id) return;

    this.processingId.set(notif.id);
    try {
      if (this.authService.currentFirebaseUser()) {
        await this.purchaseService.respondToBuyRequest(
          notif.purchaseId,
          decision,
          notif.id
        );
      } else {
        this.previewNotifications.update((list) =>
          list.map((n) =>
            n.id === notif.id ? { ...n, actionHandled: true, isRead: true } : n
          )
        );
      }
    } finally {
      this.processingId.set(null);
    }
  }

  formatRelativeTime(value: any): string {
    if (!value) return 'Just now';
    const millis =
      typeof value.toMillis === 'function'
        ? value.toMillis()
        : value instanceof Date
          ? value.getTime()
          : new Date(value).getTime();

    const diffMinutes = Math.max(1, Math.floor((Date.now() - millis) / 60000));
    if (diffMinutes < 60) return `${diffMinutes} min ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  }

  private getPreviewNotifications(): AppNotification[] {
    const now = Date.now();
    return [
      {
        id: 'notif-1',
        userId: 'preview',
        type: 'NEW_MESSAGE',
        title: 'New message from Daniel',
        body: '"Perfect, Saturday works for me."',
        referenceId: 'conv-1',
        isRead: false,
        createdAt: new Date(now - 2 * 60 * 1000),
      },
      {
        id: 'notif-2',
        userId: 'preview',
        type: 'PRICE_DROP',
        title: 'A good find you saved just got better',
        body: 'Mid-century lounge chair dropped from $700 to $650.',
        referenceId: 'listing-1',
        isRead: true,
        createdAt: new Date(now - 26 * 60 * 1000),
      },
      {
        id: 'notif-3',
        userId: 'preview',
        type: 'NEW_MESSAGE',
        title: 'New message from Jordan',
        body: '"Is this still available?"',
        referenceId: 'conv-2',
        isRead: true,
        createdAt: new Date(now - 3 * 60 * 60 * 1000),
      },
      {
        id: 'notif-4',
        userId: 'preview',
        type: 'ITEM_SOLD',
        title: 'A good find you saved has sold',
        body: 'The Fujifilm X-T30 II has sold',
        referenceId: 'listing-2',
        isRead: true,
        createdAt: new Date(now - 26 * 60 * 1000),
      },
      {
        id: 'notif-5',
        userId: 'preview',
        type: 'BUY_REQUEST',
        title: 'Buy request from Jordan',
        body: 'Jordan requested to buy the Fujifilm X-T30 II',
        referenceId: 'listing-2',
        purchaseId: 'purchase-99',
        actionHandled: false,
        isRead: false,
        createdAt: new Date(now - 2 * 60 * 1000),
      },
    ];
  }
}