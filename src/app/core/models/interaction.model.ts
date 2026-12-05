import { Timestamp } from 'firebase/firestore';
import { ListingStatus } from './listing.model';

export interface WishlistItem {
  id?: string;                  // Format: `${userId}_${listingId}`
  userId: string;
  listingId: string;
  savedAt: Timestamp | Date;
}

export interface Conversation {
  id?: string;                  // Format: `${buyerId}_${sellerId}_${listingId}`
  listingId: string;
  listingTitle: string;
  listingPhoto: string;
  listingPrice: number;
  listingStatus: ListingStatus;
  buyerId: string;
  buyerName: string;
  buyerAvatar: string;
  sellerId: string;
  sellerName: string;
  sellerAvatar: string;
  lastMessage: string;
  lastMessageAt: Timestamp | Date;
  unreadBy: string | null;      // UID of user with unread message, or null
}

export interface ChatMessage {
  id?: string;
  senderId: string;
  text: string;
  isRead: boolean;
  createdAt: Timestamp | Date;
}

export interface Review {
  id?: string;
  purchaseId: string;
  listingId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerAvatar: string;
  targetUserId: string;         // Seller receiving the rating
  rating: number;               // 1 to 5
  comment: string;
  createdAt: Timestamp | Date;
}

export type NotificationType =
  | 'NEW_MESSAGE'
  | 'BUY_REQUEST'
  | 'PRICE_DROP'
  | 'ITEM_SOLD';

export interface AppNotification {
  id?: string;
  userId: string;               // Recipient user ID
  type: NotificationType;
  title: string;
  body: string;
  referenceId: string;          // Listing ID, Conversation ID, or Purchase ID
  purchaseId?: string;          // Used by Accept / Reject buttons on Buy requests
  actionHandled?: boolean;      // True once seller clicks Accept or Reject
  isRead: boolean;
  createdAt: Timestamp | Date;
}