import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService, ChatService, NotificationService } from '../../core/services';

@Component({
  selector: 'app-account-layout',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './account-layout.html',
  styleUrl: './account-layout.scss',
})
export class AccountLayout {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private chatService = inject(ChatService);

  userAvatar = computed(
    () => this.authService.currentUserProfile()?.avatarUrl || '/images/profile.png'
  );
  unreadNotifications = this.notificationService.unreadCount;
  unreadMessages = this.chatService.unreadConversationsCount;
}