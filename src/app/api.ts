import { apiOrigin } from '../environments/environment';
import { Injectable, inject, signal, ChangeDetectorRef } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

export interface Account {
  id: number;
  name: string;
  email: string;
  role: string;
  verified: boolean;
}
export interface Page<T> {
  items: T[];
  hasNext: boolean;
}
export interface Book {
  provider: string;
  externalId: string;
  title: string;
  author: string;
  coverUrl: string;
  fullTextAvailable: boolean;
}
export interface Loan extends Book {
  id: number;
  userId: number;
  status: string;
  startDate: string;
  dueDate: string;
}
export function dateInput(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function deadline(day: string) {
  return new Date(day + 'T23:59:59').toISOString();
}
export const states: Record<string, string> = {
  ACTIVE: 'En lectura',
  OVERDUE: 'Vencido · bloqueado',
  CANCELLED: 'Bloqueado',
  RETURNED: 'Devuelto',
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
};

export class CatalogUnavailable extends Error {}

@Injectable({ providedIn: 'root' })
export class Api {
  private router = inject(Router);
  private jwt = '';
  private refreshing?: Promise<void>;
  me = signal<Account | null>(null);
  get home() {
    return this.me()?.role === 'ADMIN' ? '/admin/dashboard' : '/user';
  }
  async request<T = unknown>(
    path: string,
    body?: unknown,
    method = body === undefined ? 'GET' : 'POST',
    retry = true,
    signal?: AbortSignal,
  ): Promise<T> {
    const auth = path.startsWith('/auth/');
    const headers: Record<string, string> = {};
    if (!auth && this.jwt) headers['Authorization'] = 'Bearer ' + this.jwt;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (['/auth/refresh', '/auth/logout'].includes(path)) {
      const csrf = await this.request<{ token: string }>('/auth/csrf');
      headers['X-XSRF-TOKEN'] = csrf.token;
    }
    const r = await fetch(apiOrigin + '/api/v1' + path, {
      method,
      headers,
      body: JSON.stringify(body),
      credentials: 'include',
      signal,
    });
    const html = r.headers.get('content-type')?.includes('text/html');
    if (path.startsWith('/catalog/search?') && (r.status >= 500 || (r.ok && html))) {
      throw new CatalogUnavailable();
    }
    if ((html && r.ok) || r.status === 502 || (r.status === 504 && auth)) {
      throw Error('La API no responde. Comprueba que Spring Boot esté activo y revisa la URL del servidor.');
    }
    if (!r.ok) {
      if (path === '/auth/login' && r.status === 401) {
        throw Error('Revisa tu correo y tu contraseña de SuperLibrary. Si ya te registraste, puedes restablecerla.');
      }
      if (r.status === 429) throw Error('Demasiados intentos. Espera unos minutos antes de volver a intentar.');
      if (!auth && r.status === 401 && retry) {
        try {
          await this.restore();
        } catch {
          this.clear();
          throw Error('Vuelve a iniciar sesión.');
        }
        return this.request<T>(path, body, method, false, signal);
      }
      const failure = await r.json().catch(() => null);
      throw Error(
        failure?.detail ||
          (r.status === 403
            ? 'No tienes acceso a esta acción.'
            : 'No se pudo completar la solicitud (' + r.status + ').'),
      );
    }
    if (r.status === 204) return undefined as T;
    const text = await r.text();
    return (text && r.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text) as T;
  }
  async login(email: string, password: string) {
    this.jwt = (
      await this.request<{ accessToken: string }>('/auth/login', { email, password })
    ).accessToken;
    await this.profile();
  }
  private async profile() {
    this.me.set(await this.request<Account>('/me', undefined, 'GET', false));
  }
  restore() {
    return (this.refreshing ??= this.request<{ accessToken: string }>('/auth/refresh', {})
      .then(async (r) => {
        this.jwt = r.accessToken;
        await this.profile();
      })
      .finally(() => (this.refreshing = undefined)));
  }
  private clear() {
    this.jwt = '';
    this.me.set(null);
    void this.router.navigateByUrl('/login');
  }
  async logout() {
    await this.request('/auth/logout', {});
    this.clear();
  }
}
export const guard: CanActivateFn = async (route) => {
  const api = inject(Api),
    router = inject(Router);
  if (!api.me())
    try {
      await api.restore();
    } catch {
      return router.parseUrl('/login');
    }
  if (!api.me()?.verified) return router.parseUrl('/login');
  return api.me()?.role === route.data['role'] || router.parseUrl(api.home);
};
export abstract class Screen {
  api = inject(Api);
  router = inject(Router);
  private cd = inject(ChangeDetectorRef);
  busy = signal(false);
  error = '';
  notice = '';
  async run(task: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error = this.notice = '';
    try {
      await task();
    } catch (e) {
      this.error =
        e instanceof TypeError ? 'No hay conexión con la biblioteca.' : (e as Error).message;
    } finally {
      this.busy.set(false);
      this.cd.markForCheck();
    }
  }
  logout() {
    this.run(() => this.api.logout());
  }
}
