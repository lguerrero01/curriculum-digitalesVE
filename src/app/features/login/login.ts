import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  template: `
    <main class="login">
      <img src="icons/logo.png" width="173" height="48" alt="Curriculum Digitales VE — Profesionales en movimiento">
      @if (auth.status() === 'not-admin') {
        <h1>Sin acceso</h1>
        <p>La cuenta {{ auth.email() }} no es administradora. El editor es solo para el equipo de Curriculum Digitales.</p>
        <button type="button" (click)="auth.logout()">Entrar con otra cuenta</button>
      } @else {
        <h1>Entrar al editor</h1>
        <form class="stack" (submit)="submit($event, email.value, password.value, remember.checked)">
          <label for="email">Correo</label>
          <input #email id="email" name="email" type="email" autocomplete="username" spellcheck="false" enterkeyhint="next" required>
          <label for="current-password">Contraseña</label>
          <div class="password">
            <input #password id="current-password" name="password" [type]="showPassword() ? 'text' : 'password'" autocomplete="current-password" enterkeyhint="go" required>
            <button type="button" class="eye" [attr.aria-pressed]="showPassword()" aria-label="Mostrar contraseña" (click)="showPassword.update(shown => !shown)">
              @if (showPassword()) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-3 3.8M6.5 6.6C3.9 8.3 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>
              } @else {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/></svg>
              }
            </button>
          </div>
          <label class="remember"><input #remember type="checkbox" name="remember" checked> Recordar esta sesión</label>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button type="submit" class="solid" [disabled]="busy()">{{ busy() ? 'Entrando…' : 'Entrar' }}</button>
        </form>
      }
    </main>
  `,
  styles: `
    .login { width: min(400px, calc(100% - 32px)); margin: 12vh auto; padding: 32px; display: grid; gap: 16px;
      background: var(--surface); border: 1px solid var(--color-border); border-radius: 16px; }
    h1 { margin: 0; font: 600 1.5rem/1.3 Poppins, sans-serif; }
    p { margin: 0; }
    .stack { gap: 8px; }
    .stack > button { justify-self: stretch; margin-top: 8px; }
    input[type='email'] { margin-bottom: 8px; }
    .password { position: relative; }
    .password input { padding-right: 52px; }
    .eye { position: absolute; inset: 2px 2px 2px auto; width: 44px; min-height: 0; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--color-muted); }
    .eye:hover, .eye[aria-pressed='true'] { color: var(--color-primary); }
    .remember { display: flex; align-items: center; gap: 10px; font-weight: 400; cursor: pointer; }
    .remember input { width: 20px; min-height: 20px; height: 20px; margin: 0; accent-color: var(--color-primary); cursor: pointer; }
  `,
})
export class Login {
  protected readonly auth = inject(AuthService);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly showPassword = signal(false);

  protected async submit(event: Event, email: string, password: string, remember: boolean): Promise<void> {
    event.preventDefault();
    this.busy.set(true);
    this.error.set(await this.auth.login(email, password, remember));
    this.busy.set(false);
  }
}
