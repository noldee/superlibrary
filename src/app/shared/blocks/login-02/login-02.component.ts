import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { Router } from '@angular/router';

import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGalleryVerticalEnd } from '@ng-icons/lucide';

import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardFieldImports } from '@/shared/components/field/field.imports';
import { ZardInputComponent } from '@/shared/components/input/input.component';

@Component({
  selector: 'lib-login-02',
  imports: [
    ReactiveFormsModule,
    ZardButtonComponent,
    ZardInputComponent,
    ...ZardFieldImports,
  ],
  templateUrl: './login-02.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [provideIcons({ lucideGalleryVerticalEnd })],
})
export class Login02Component {
  private readonly router = inject(Router);

  protected readonly isLoading = signal(false);

 protected readonly loginForm = new FormGroup({
  email: new FormControl('admin@gmail.com', [
    Validators.required,
    Validators.email,
  ]),
  password: new FormControl('admin123', [
    Validators.required,
    Validators.minLength(8),
  ]),
});
  protected async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);

    try {
      await this.router.navigate(['/dashboard']);
    } finally {
      this.isLoading.set(false);
    }
  }
}