import { Timestamp } from 'firebase/firestore';

export type PurchaseStatus = 'Pending' | 'Complete' | 'Rejected';

export interface Purchase {
  id?: string;
  listingId: string;
  listingTitle: string;
  listingPhoto: string;
  price: number;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  status: PurchaseStatus;
  hasReviewed: boolean;         // Controls if "Leave a review" button shows
  createdAt: Timestamp | Date;
  completedAt?: Timestamp | Date | null;
}