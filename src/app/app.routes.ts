import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Register } from './register/register';
import { EditProfile } from './edit-profile/edit-profile';
import { RateFeedback } from './rate-feedback/rate-feedback';
import { CreateListing } from './create-listing/create-listing';
import { EditListing } from './edit-listing/edit-listing';
import { Dashboard } from './dashboard/dashboard';
import { MyListings } from './my-listings/my-listings';
import { MyPurchases } from './my-purchases/my-purchases';
import { Wishlist } from './wishlist/wishlist';
import { Notifications } from './notifications/notifications';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'edit-profile', component: EditProfile },
  { path: 'rate-feedback', component: RateFeedback },
  { path: 'create-listing', component: CreateListing },
  { path: 'edit-listing', component: EditListing },
  { path: 'dashboard', component: Dashboard },
  { path: 'my-listings', component: MyListings },
  { path: 'my-purchases', component: MyPurchases },
  { path: 'wishlist', component: Wishlist },
  { path: 'notifications', component: Notifications },
];