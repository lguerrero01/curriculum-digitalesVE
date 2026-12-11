import { Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { plantillaLabels, plantillas } from './core/models/cv.model';
import { CvStore } from './core/services/cv-store.service';
import { ExportService } from './core/services/export.service';
import { InstallService } from './core/services/install.service';
import { AiModal } from './features/ai-modal/ai-modal';
import { Editor } from './features/editor/editor';
import { TemplateSwitcher } from './features/templates/template-switcher';

const letterWidthPx = 816;

@Component({
  selector: 'app-root',
  imports: [Editor, TemplateSwitcher, AiModal],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(CvStore);
  private readonly exporter = inject(ExportService);
  protected readonly installer = inject(InstallService);
  private readonly updates = inject(SwUpdate, { optional: true });
  protected readonly updateReady = signal(false);
  protected readonly plantillas = plantillas;
  protected readonly plantillaLabels = plantillaLabels;
  protected readonly tab = signal<'editor' | 'preview'>('editor');
  protected readonly scale = signal(1);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly exporting = signal(false);
  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');

  constructor() {
    if (this.updates?.isEnabled) {
      this.updates.versionUpdates.pipe(takeUntilDestroyed()).subscribe(event => {
        if (event.type === 'VERSION_READY') this.updateReady.set(true);
      });
    }
    effect(cleanup => {
      const frame = this.frame().nativeElement;
      const observer = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width) this.scale.set(Math.min(1, entry.contentRect.width / letterWidthPx));
      });
      observer.observe(frame);
      cleanup(() => observer.disconnect());
    });
  }

  protected async installApp(dialog: HTMLDialogElement): Promise<void> {
    if (this.installer.showIosInstructions()) {
      dialog.showModal();
      return;
    }
    try {
      await this.installer.install();
    } catch {
      this.error.set('No se pudo abrir la instalación de la app.');
    }
  }

  protected reloadApp(): void {
    window.location.reload();
  }

  protected changeTab(event: KeyboardEvent, editor: HTMLButtonElement, preview: HTMLButtonElement): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const target = event.key === 'Home' ? 'editor' : event.key === 'End' ? 'preview' : this.tab() === 'editor' ? 'preview' : 'editor';
    this.tab.set(target);
    (target === 'editor' ? editor : preview).focus();
  }

  protected async importDraft(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.notice.set('');
    this.error.set('');
    try {
      this.store.importJson(await file.text());
      this.notice.set('Borrador importado.');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'El archivo no contiene un JSON válido.');
    }
  }

  protected async downloadDraft(): Promise<void> {
    this.error.set('');
    try {
      const cv = this.store.cv();
      const blob = new Blob([JSON.stringify(cv, null, 2)], { type: 'application/json' });
      await this.exporter.downloadJson(blob, cv.personal.nombre);
    } catch {
      this.error.set('No se pudo descargar el borrador.');
    }
  }

  protected print(): void {
    window.print();
  }

  protected async downloadWord(): Promise<void> {
    this.error.set('');
    this.exporting.set(true);
    try {
      await this.exporter.word(this.store.cv());
    } catch {
      this.error.set('No se pudo descargar el documento Word.');
    } finally {
      this.exporting.set(false);
    }
  }
}
