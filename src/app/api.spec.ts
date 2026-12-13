import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, expect, it, vi } from 'vitest';
import { Api, deadline } from './api';

afterEach(() => vi.unstubAllGlobals());
it('uses the end of the selected local day', () => {
  const d = new Date(deadline('2030-01-01'));
  expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([1, 23, 59]);
});
it('loads the role from the protected profile and keeps the token off the login request', async () => {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const api = TestBed.inject(Api);
  const http = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ accessToken: 'sample' }))
    .mockResolvedValueOnce(Response.json({ role: 'ADMIN', verified: true }));
  vi.stubGlobal('fetch', http);
  await api.login('test@example.org', 'sample-password');
  expect(http.mock.calls[0][1].headers.Authorization).toBeUndefined();
  expect(http.mock.calls[1][1].headers.Authorization).toBe('Bearer sample');
  expect(api.home).toBe('/admin/dashboard');
});

it('allows verification requests before login', async () => {
  TestBed.configureTestingModule({providers:[provideRouter([])]});
  const api = TestBed.inject(Api);
  const http = vi.fn().mockResolvedValue(new Response(null, {status:202}));
  vi.stubGlobal('fetch', http);
  const email = 'example@gmail.com';
  await api.request('/auth/resend-verification', {email});
  expect(http).toHaveBeenCalledWith('/api/v1/auth/resend-verification', expect.objectContaining({
    method: 'POST', body: JSON.stringify({email}),
  }));
});

it('distinguishes a missing API from incorrect credentials', async () => {
  TestBed.configureTestingModule({providers:[provideRouter([])]});
  const api = TestBed.inject(Api);
  const http = vi.fn()
    .mockResolvedValueOnce(new Response('<html>',{headers:{'Content-Type':'text/html'}}))
    .mockResolvedValueOnce(new Response(null,{status:401}));
  vi.stubGlobal('fetch',http);
  await expect(api.login('example@gmail.com','sample')).rejects.toThrow('API no responde');
  await expect(api.login('example@gmail.com','sample')).rejects.toThrow('SuperLibrary');
});
