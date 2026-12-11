import { computed, Injectable, signal } from '@angular/core';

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
  readonly canInstall = computed(() => this.showIosInstructions() || (this.pendingPrompt() !== null && !this.installed()));

  constructor() {
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      this.pendingPrompt.set(event as InstallPromptEvent);
    });
    window.addEventListener('appinstalled', () => {
      this.installationConfirmed.set(true);
      this.pendingPrompt.set(null);
    });
    this.standaloneMode?.addEventListener('change', event => {
      this.standalone.set(event.matches || this.navigator.standalone === true);
    });
  }

  async install(): Promise<void> {
    const prompt = this.pendingPrompt();
    if (!prompt || this.installed()) return;
    this.pendingPrompt.set(null);
    const result = await prompt.prompt();
    if (result.outcome === 'accepted') this.installationConfirmed.set(true);
  }
}
