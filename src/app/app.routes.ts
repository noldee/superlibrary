import { Routes } from '@angular/router';
import { guard } from './api';
export const routes: Routes = [
  ...['login', 'register', 'resend-verification', 'verify-email', 'forgot-password', 'reset-password'].map((path) => ({
    path,
    loadComponent: () =>
      import('./shared/blocks/login-02/login-02.component').then((m) => m.Login02Component),
  })),
  {
    path: 'user',
    canActivate: [guard],
    data: { role: 'READER' },
    loadComponent: () => import('./reader').then((m) => m.Reader),
  },
  {
    path: 'admin/dashboard',
    canActivate: [guard],
    data: { role: 'ADMIN' },
    loadComponent: () =>
      import('./shared/blocks/sidebar-07/sidebar-07.component').then((m) => m.Sidebar07Component),
  },
  { path: 'loans/:id/renew', redirectTo: 'user?tab=loans' },
  { path: 'loans/:id', redirectTo: 'user?tab=loans' },
  { path: 'conversations/:id', redirectTo: 'user?tab=inbox' },
  { path: 'dashboard', redirectTo: 'admin/dashboard' },
  { path: '**', redirectTo: 'login' },
];
