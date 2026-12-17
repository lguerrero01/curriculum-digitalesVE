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
        <form class="stack" (submit)="submit($event, email.value, password.value)">
          <label>Correo<input #email type="email" autocomplete="username" required></label>
          <label>Contraseña<input #password type="password" autocomplete="current-password" required></label>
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
    .stack > button { justify-self: stretch; }
  `,
})
export class Login {
  protected readonly auth = inject(AuthService);
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected async submit(event: Event, email: string, password: string): Promise<void> {
    event.preventDefault();
    this.busy.set(true);
    this.error.set(await this.auth.login(email, password));
    this.busy.set(false);
  }
}
