import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';

import { Router } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBadgeCheck,
  lucideBell,
  lucideChevronsUpDown,
  lucideCreditCard,
  lucideLogOut,
  lucideSparkles,
} from '@ng-icons/lucide';

import { ZardAvatarComponent } from '@/shared/components/avatar/avatar.component';
import type { ZardDropdownSide } from '@/shared/components/dropdown/dropdown-positions';
import { ZardDropdownImports } from '@/shared/components/dropdown/dropdown.imports';
import { ZardSidebarImports } from '@/shared/components/sidebar/sidebar.imports';
import { ZardSidebarService } from '@/shared/components/sidebar/sidebar.service';

export interface Sidebar07User {
  readonly name: string;
  readonly email: string;
  readonly avatar: string;
}

@Component({
  selector: 'lib-sidebar-07-nav-user',
  standalone: true,
  imports: [
    ...ZardSidebarImports,
    ...ZardDropdownImports,
    ZardAvatarComponent,
    NgIcon,
  ],
  viewProviders: [
    provideIcons({
      lucideBadgeCheck,
      lucideBell,
      lucideChevronsUpDown,
      lucideCreditCard,
      lucideLogOut,
      lucideSparkles,
    }),
  ],
  templateUrl: './sidebar-07-nav-user.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar07NavUserComponent {
  private readonly sidebar = inject(ZardSidebarService);
  private readonly router = inject(Router);

  protected readonly menuSide = computed<ZardDropdownSide>(
    () => (this.sidebar.isMobile() ? 'bottom' : 'right')
  );

  readonly user = input.required<Sidebar07User>();

  protected logout(): void {
    this.router.navigate(['/login']);
  }
}