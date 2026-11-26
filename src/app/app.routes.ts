import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./shared/blocks/login-02/login-02.component')
        .then(m => m.Login02Component),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./shared/blocks/sidebar-07/sidebar-07.component')
        .then(m => m.Sidebar07Component),
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];