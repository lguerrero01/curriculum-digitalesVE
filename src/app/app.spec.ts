import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';
import { AuthService, AuthStatus } from './core/services/auth.service';

describe('App', () => {
  const status = signal<AuthStatus>('admin');

  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
    status.set('admin');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{ provide: AuthService, useValue: { status, email: signal('admin@test'), sb: {}, logout: () => {} } }],
    })
      .compileComponents();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('muestra el editor al admin', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Editor de currículum');
  });

  it('sin sesión muestra el login y no el editor', async () => {
    status.set('out');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Entrar al editor');
    expect(compiled.querySelector('app-editor')).toBeNull();
  });
});
