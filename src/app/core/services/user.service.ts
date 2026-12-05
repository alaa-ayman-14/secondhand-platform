import { Injectable } from '@angular/core';
import {
  doc,
  getDoc,
  updateDoc,
  increment
} from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { auth, db } from '../config/firebase.config';
import { UserProfile } from '../models';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  /**
   * Fetch any user's public profile by their UID (used for My Profile & Seller Profile).
   */
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    const userRef = doc(db, 'users', uid);
    const snapshot = await getDoc(userRef);

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data() as UserProfile;
  }

  /**
   * Update profile fields from the Edit Profile screen.
   */
  async updateUserProfile(
    uid: string,
    updates: Partial<Pick<UserProfile, 'name' | 'aboutMe' | 'avatarUrl' | 'contactInfo'>>
  ): Promise<void> {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, updates);

    // Keep Firebase Auth display name & avatar in sync if the user is logged in
    if (auth.currentUser && auth.currentUser.uid === uid) {
      await updateProfile(auth.currentUser, {
        displayName: updates.name ?? auth.currentUser.displayName,
        photoURL: updates.avatarUrl ?? auth.currentUser.photoURL
      });
    }
  }

  /**
   * Safely add or subtract from a user's listingsCount or itemsSoldCount.
   */
  async adjustUserCount(
    uid: string,
    field: 'listingsCount' | 'itemsSoldCount',
    delta: number
  ): Promise<void> {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      [field]: increment(delta)
    });
  }
}