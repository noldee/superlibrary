import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ZardSidebarImports } from '@/shared/components/sidebar/sidebar.imports';

import { Sidebar07NavMainComponent, type Sidebar07NavItem } from './sidebar-07-nav-main.component';
import { Sidebar07NavProjectsComponent, type Sidebar07Project } from './sidebar-07-nav-projects.component';
import { Sidebar07NavUserComponent, type Sidebar07User } from './sidebar-07-nav-user.component';
import { Sidebar07TeamSwitcherComponent, type Sidebar07Team } from './sidebar-07-team-switcher.component';

@Component({
  selector: 'lib-sidebar-07-app-sidebar',
  standalone: true,
  imports: [
    ...ZardSidebarImports,
    Sidebar07TeamSwitcherComponent,
    Sidebar07NavMainComponent,
    Sidebar07NavProjectsComponent,
    Sidebar07NavUserComponent,
  ],
  templateUrl: './sidebar-07-app-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
})
export class Sidebar07AppSidebarComponent {
  protected readonly user: Sidebar07User = {
    name: 'Administrator',
    email: 'admin@gmail.com',
    avatar: 'https://github.com/noldee.png',
  };

  protected readonly teams: readonly Sidebar07Team[] = [
    {
      name: 'BooksNu',
      logo: 'lucideGalleryVerticalEnd',
      plan: 'Administration',
    },
  ];

  protected readonly navMain: readonly Sidebar07NavItem[] = [
    {
      title: 'Dashboard',
      url: '#',
      icon: 'lucideSquareTerminal',
      isActive: true,
      items: [
        { title: 'Overview', url: '#' },
        { title: 'Statistics', url: '#' },
        { title: 'Recent Activity', url: '#' },
      ],
    },
    {
      title: 'Books',
      url: '#',
      icon: 'lucideBookOpen',
      items: [
        { title: 'All Books', url: '#' },
        { title: 'Add Book', url: '#' },
        { title: 'Categories', url: '#' },
        { title: 'Authors', url: '#' },
      ],
    },
    {
      title: 'Circulation',
      url: '#',
      icon: 'lucideBot',
      items: [
        { title: 'Loans', url: '#' },
        { title: 'Returns', url: '#' },
        { title: 'Reservations', url: '#' },
        { title: 'Overdue Books', url: '#' },
      ],
    },
    {
      title: 'Settings',
      url: '#',
      icon: 'lucideSettings2',
      items: [
        { title: 'General', url: '#' },
        { title: 'Readers', url: '#' },
        { title: 'Roles & Permissions', url: '#' },
        { title: 'Notifications', url: '#' },
      ],
    },
  ];

  protected readonly projects: readonly Sidebar07Project[] = [
    { name: 'Book Inventory', url: '#', icon: 'lucideFrame' },
    { name: 'Reports', url: '#', icon: 'lucidePieChart' },
    { name: 'Library Catalog', url: '#', icon: 'lucideMap' },
  ];
}