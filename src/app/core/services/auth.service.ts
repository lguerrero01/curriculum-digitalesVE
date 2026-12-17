import { Injectable, signal } from '@angular/core';
import { createClient, Session } from '@supabase/supabase-js';

// Proyecto Supabase de Talento Local (talento-local/src/app/core/supabase.json): ahí vive el admin
// y la tabla cv_documents. La clave publicable es pública: la seguridad la dan las políticas RLS.
const supabaseUrl = 'https://heydzivcdjxxtpuavbzw.supabase.co';
const supabaseKey = 'sb_publishable_OvDJ1AvV-rc6PRjH6ZybzQ_VL7ff3iD';
/** Último usuario confirmado como admin: permite abrir el editor sin conexión. */
const adminKey = 'curriculum-digitales-ve:admin';
/** "Recordar esta sesión": si está apagado, la sesión vive solo mientras la pestaña esté abierta. */
const rememberKey = 'curriculum-digitales-ve:remember';

/** Guarda la sesión de Supabase en localStorage (recordada) o en sessionStorage (solo esta pestaña). */
const sessionStorageAdapter = {
  getItem: (key: string) => localStorage.getItem(key) ?? sessionStorage.getItem(key),
  setItem: (key: string, value: string) => {
    const remember = localStorage.getItem(rememberKey) !== 'no';
    (remember ? localStorage : sessionStorage).setItem(key, value);
    (remember ? sessionStorage : localStorage).removeItem(key);
  },
  removeItem: (key: string) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  },
};

export type AuthStatus = 'loading' | 'out' | 'admin' | 'not-admin';

/** El editor es solo para el equipo: entra quien tenga rol admin en Supabase. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly sb = createClient(supabaseUrl, supabaseKey, { auth: { storage: sessionStorageAdapter } });
  readonly status = signal<AuthStatus>('loading');
  readonly email = signal('');
  /** Usuario ya verificado en esta pestaña: renovar el token no repite la consulta. */
  private checkedId = '';

  constructor() {
    // Supabase pide no llamar a su API dentro de este callback: se difiere un tick.
    this.sb.auth.onAuthStateChange((_event, session) => setTimeout(() => this.check(session)));
  }

  async login(email: string, password: string, remember = true): Promise<string> {
    localStorage.setItem(rememberKey, remember ? 'yes' : 'no');
    const { error } = await this.sb.auth.signInWithPassword({ email: email.trim(), password });
    if (!error) return '';
    return error.message.includes('Invalid login') ? 'Correo o contraseña incorrectos.' : 'No se pudo entrar. Revisa tu conexión.';
  }

  logout(): Promise<unknown> {
    localStorage.removeItem(adminKey);
    return this.sb.auth.signOut();
  }

  private async check(session: Session | null): Promise<void> {
    if (!session) {
      this.checkedId = '';
      this.email.set('');
      this.status.set('out');
      return;
    }
    const id = session.user.id;
    if (id === this.checkedId) return;
    this.email.set(session.user.email ?? '');
    // Admin ya confirmado en este equipo: el editor abre al instante y se verifica por detrás.
    if (localStorage.getItem(adminKey) === id) this.status.set('admin');
    const { data, error } = await this.sb.rpc('is_admin');
    if (error) {
      if (this.status() !== 'admin') this.status.set('out');
      return;
    }
    this.checkedId = id;
    if (data) localStorage.setItem(adminKey, id);
    else localStorage.removeItem(adminKey);
    this.status.set(data ? 'admin' : 'not-admin');
  }
}
