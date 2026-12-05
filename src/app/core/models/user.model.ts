import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;                  // Firebase Auth user ID
  name: string;
  email: string;
  avatarUrl: string;
  aboutMe: string;
  contactInfo?: string;         // Optional phone/email for seller
  joinedAt: Timestamp | Date;
  ratingAvg: number;            
  reviewsCount: number;         // Total reviews received
  itemsSoldCount: number;       // Total completed sales
  listingsCount: number;        // Total items listed
}