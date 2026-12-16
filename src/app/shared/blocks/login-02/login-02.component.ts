import { ZardFieldGroupComponent } from '@/shared/components/field';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookOpen, lucideArrowRight, lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { ZardInputComponent } from '@/shared/components/input/input.component';
import { Screen } from '@/api';
@Component({
  imports: [
    ZardFieldGroupComponent,
    RouterLink,
    FormsModule,
    NgIcon,
    ZardButtonComponent,
    ZardInputComponent,
  ],
  providers: [provideIcons({ lucideBookOpen, lucideArrowRight, lucideEye, lucideEyeOff })],
  templateUrl: './login-02.component.html',
})
export class Login02Component extends Screen {
  route = inject(ActivatedRoute).snapshot;
  mode = this.route.url[0].path;
  token = new URLSearchParams(this.route.fragment || '').get('token');
  email = '';
  password = '';
  name = '';
  show = false;
  titles: Record<string, string> = {
    login: 'Inicia sesión',
    register: 'Crea tu cuenta',
    'verify-email': 'Confirma tu correo',
    'forgot-password': 'Recupera tu cuenta',
    'reset-password': 'Nueva contraseña',
    'resend-verification': 'Revisa tu Gmail',
  };
  submit(form: HTMLFormElement) {
    this.run(async () => {
      // Use the actual submitted values, including browser autofill.
      const fields = new FormData(form);
      const email = String(fields.get('email') ?? '')
        .trim()
        .toLowerCase();
      const password = String(fields.get('password') ?? '');
      this.email = email;
      if (this.mode === 'register' && password !== fields.get('confirmation')) {
        throw Error('Las contraseñas no coinciden.');
      }
      if (this.mode === 'login') {
        await this.api.login(email, password);
        if (!this.api.me()?.verified) {
          this.password = '';
          this.mode = 'resend-verification';
          return;
        }
        await this.router.navigateByUrl(this.api.home);
        return;
      }
      const reset = this.mode === 'reset-password',
        verify = this.mode === 'verify-email';
      if ((verify || reset) && !this.token) throw Error('Abre el enlace completo desde tu correo.');
      await this.api.request(
        '/auth/' + this.mode,
        verify
          ? { token: this.token }
          : reset
            ? { token: this.token, password }
            : this.mode === 'register'
              ? { name: this.name, email, password }
              : { email },
      );
      if (verify || reset) {
        history.replaceState(null, '', '/login');
        this.notice = verify
          ? 'Correo verificado. Inicia sesión para entrar al catálogo.'
          : 'Contraseña actualizada. Si falta verificar tu correo, solicita un enlace.';
        this.mode = 'login';
      } else {
        if (this.mode !== 'forgot-password') this.mode = 'resend-verification';
        this.notice =
          this.mode === 'forgot-password'
            ? 'Si existe una cuenta habilitada, recibirás un enlace de recuperación. Revisa también el spam.'
            : 'Si tu cuenta está pendiente, revisa tu correo y el spam. Espera un minuto antes de reenviar.';
      }
      this.password = '';
    });
  }
}
