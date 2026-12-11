import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

@Injectable({ providedIn: 'root' })
export class InstallService {
  private readonly standaloneMode = window.matchMedia?.('(display-mode: standalone)');
  private readonly navigator = window.navigator as Navigator & { standalone?: boolean };
  private readonly standalone = signal(this.standaloneMode?.matches || this.navigator.standalone === true);
  private readonly installationConfirmed = signal(false);
  private readonly pendingPrompt = signal<InstallPromptEvent | null>(null);
  private readonly iosSafari =
    (/iPad|iPhone|iPod/.test(this.navigator.userAgent) ||
      (/Macintosh/.test(this.navigator.userAgent) && this.navigator.maxTouchPoints > 1)) &&
    /Version\/.*Safari\//.test(this.navigator.userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS/.test(this.navigator.userAgent);

  readonly installed = computed(() => this.installationConfirmed() || this.standalone());
  readonly showIosInstructions = computed(() => this.iosSafari && !this.pendingPrompt() && !this.installed());
  readonly canInstall = computed(() => !this.installed() && (this.pendingPrompt() !== null || this.showIosInstructions()));

  constructor() {
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      this.pendingPrompt.set(event as InstallPromptEvent);
    }, options);
    window.addEventListener('appinstalled', () => {
      this.installationConfirmed.set(true);
      this.pendingPrompt.set(null);
    }, options);
    this.standaloneMode?.addEventListener('change', event => {
      this.standalone.set(event.matches || this.navigator.standalone === true);
    }, options);
    inject(DestroyRef).onDestroy(() => listeners.abort());
  }

  async install(): Promise<void> {
    const prompt = this.pendingPrompt();
    if (!prompt || this.installed()) return;
    this.pendingPrompt.set(null);
    const result = await prompt.prompt();
    if (result.outcome === 'accepted') this.installationConfirmed.set(true);
  }
}
