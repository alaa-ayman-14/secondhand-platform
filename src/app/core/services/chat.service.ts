import { Injectable, inject, signal, computed, effect } from '@angular/core';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  or,
  onSnapshot,
  serverTimestamp,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../config/firebase.config';
import { ChatMessage, Conversation, Listing } from '../models';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  private readonly conversationsCollection = collection(db, 'conversations');
  private unsubscribeInbox: Unsubscribe | null = null;

  // Live inbox threads for the current user (as buyer or seller)
  conversations = signal<Conversation[]>([]);

  // Powers the "Messages 2" sidebar badge and "2 unread" inbox pill
  unreadConversationsCount = computed(() => {
    const uid = this.authService.getCurrentUserId();
    if (!uid) return 0;
    return this.conversations().filter((c) => c.unreadBy === uid).length;
  });

  constructor() {
    effect(() => {
      const user = this.authService.currentFirebaseUser();
      if (user) {
        this.listenToInbox(user.uid);
      } else {
        this.stopInboxListener();
        this.conversations.set([]);
      }
    });
  }

  /**
   * Real-time listener for all conversations where the user is either buyer or seller.
   */
  private listenToInbox(uid: string): void {
    this.stopInboxListener();

    const q = query(
      this.conversationsCollection,
      or(where('buyerId', '==', uid), where('sellerId', '==', uid))
    );

    this.unsubscribeInbox = onSnapshot(q, (snapshot) => {
      const threads: Conversation[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<Conversation, 'id'>)
      }));

      // Sort most recently active chat first
      threads.sort((a, b) => {
        const timeA = (a.lastMessageAt as any)?.toMillis?.() ?? 0;
        const timeB = (b.lastMessageAt as any)?.toMillis?.() ?? 0;
        return timeB - timeA;
      });

      this.conversations.set(threads);
    });
  }

  private stopInboxListener(): void {
    if (this.unsubscribeInbox) {
      this.unsubscribeInbox();
      this.unsubscribeInbox = null;
    }
  }

  /**
   * Called when buyer clicks "Contact seller" on Item Details.
   * Reuses existing thread for the same buyer + seller + item, or creates a new one.
   */
  async startOrGetConversation(listing: Listing): Promise<string> {
    const buyer = this.authService.currentUserProfile();
    if (!buyer) {
      throw new Error('You must be logged in to message a seller.');
    }
    if (!listing.id) {
      throw new Error('Invalid listing ID.');
    }
    if (buyer.uid === listing.sellerId) {
      throw new Error('You cannot start a conversation with yourself.');
    }

    // Deterministic ID prevents duplicate chat threads for the same item
    const conversationId = `${buyer.uid}_${listing.sellerId}_${listing.id}`;
    const convRef = doc(db, 'conversations', conversationId);
    const existing = await getDoc(convRef);

    if (!existing.exists()) {
      const newConversation: Omit<Conversation, 'id'> = {
        listingId: listing.id,
        listingTitle: listing.title,
        listingPhoto: listing.photoUrl,
        listingPrice: listing.price,
        listingStatus: listing.status,
        buyerId: buyer.uid,
        buyerName: buyer.name,
        buyerAvatar: buyer.avatarUrl,
        sellerId: listing.sellerId,
        sellerName: listing.sellerName,
        sellerAvatar: listing.sellerAvatar,
        lastMessage: '',
        lastMessageAt: serverTimestamp() as any,
        unreadBy: null
      };

      await setDoc(convRef, newConversation);
    }

    return conversationId;
  }

  /**
   * Subscribes to real-time messages inside a specific conversation.
   * Returns an Unsubscribe function for the component to call when closed.
   */
  listenToMessages(
    conversationId: string,
    onMessagesUpdate: (messages: ChatMessage[]) => void
  ): Unsubscribe {
    const messagesRef = collection(db, 'conversations', conversationId, 'messages');

    return onSnapshot(messagesRef, (snapshot) => {
      const msgs: ChatMessage[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<ChatMessage, 'id'>)
      }));

      // Sort oldest first so chat messages read naturally top-to-bottom
      msgs.sort((a, b) => {
        const timeA = (a.createdAt as any)?.toMillis?.() ?? 0;
        const timeB = (b.createdAt as any)?.toMillis?.() ?? 0;
        return timeA - timeB;
      });

      onMessagesUpdate(msgs);
    });
  }

  /**
   * Sends a text message, updates the inbox preview, and notifies the recipient.
   */
  async sendMessage(conversationId: string, text: string): Promise<void> {
    const sender = this.authService.currentUserProfile();
    const trimmed = text.trim();

    if (!sender) {
      throw new Error('You must be logged in to send messages.');
    }
    if (!trimmed) {
      return;
    }

    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);

    if (!convSnap.exists()) {
      throw new Error('Conversation not found.');
    }

    const conv = convSnap.data() as Conversation;
    const recipientId = sender.uid === conv.buyerId ? conv.sellerId : conv.buyerId;

    // 1. Add message to the conversation's subcollection
    const messagesRef = collection(db, 'conversations', conversationId, 'messages');
    const newMessage: Omit<ChatMessage, 'id'> = {
      senderId: sender.uid,
      text: trimmed,
      isRead: false,
      createdAt: serverTimestamp() as any
    };
    await addDoc(messagesRef, newMessage);

    // 2. Update parent conversation summary for Inbox preview
    await updateDoc(convRef, {
      lastMessage: trimmed,
      lastMessageAt: serverTimestamp(),
      unreadBy: recipientId
    });

    // 3. Trigger a NEW_MESSAGE notification for the other user
    await this.notificationService.createNotification({
      userId: recipientId,
      type: 'NEW_MESSAGE',
      title: `New message from ${sender.name}`,
      body: `"${trimmed}"`,
      referenceId: conversationId
    });
  }

  /**
   * Marks a thread and its incoming messages as read when opened.
   */
  async markConversationAsRead(conversationId: string): Promise<void> {
    const currentUid = this.authService.getCurrentUserId();
    if (!currentUid) return;

    const convRef = doc(db, 'conversations', conversationId);
    const convSnap = await getDoc(convRef);

    if (convSnap.exists() && (convSnap.data() as Conversation).unreadBy === currentUid) {
      await updateDoc(convRef, { unreadBy: null });
    }

    // Mark individual unread messages from the other participant as read ("Read" indicator)
    const messagesRef = collection(db, 'conversations', conversationId, 'messages');
    const unreadQuery = query(messagesRef, where('isRead', '==', false));
    const unreadSnap = await getDocs(unreadQuery);

    for (const msgDoc of unreadSnap.docs) {
      const msg = msgDoc.data() as ChatMessage;
      if (msg.senderId !== currentUid) {
        await updateDoc(msgDoc.ref, { isRead: true });
      }
    }
  }
}