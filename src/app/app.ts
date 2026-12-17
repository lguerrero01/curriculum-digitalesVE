import { KeyValuePipe } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { EMPTY, filter, map } from 'rxjs';
import { alineaciones } from './core/models/cv.model';
import { contrastWithWhite } from './core/utils/color';
import { CvStore } from './core/services/cv-store.service';
import { cvFileName, ExportService } from './core/services/export.service';
import { InstallService } from './core/services/install.service';
import { AuthService } from './core/services/auth.service';
import { CvLibrary } from './core/services/cv-library.service';
import { Library } from './features/library/library';
import { Login } from './features/login/login';
import { AiModal } from './features/ai-modal/ai-modal';
import { Editor } from './features/editor/editor';
import { TemplateSwitcher } from './features/templates/template-switcher';
import { accentFor, templateRegistry } from './features/templates/template-registry';
import { letterWidthPx } from './core/utils/page-size';

@Component({
  selector: 'app-root',
  imports: [KeyValuePipe, Editor, TemplateSwitcher, AiModal, Library, Login],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(CvStore);
  private readonly exporter = inject(ExportService);
  protected readonly installer = inject(InstallService);
  protected readonly auth = inject(AuthService);
  protected readonly library = inject(CvLibrary);
  private readonly updates = inject(SwUpdate, { optional: true });
  protected readonly updateReady = toSignal(
    (this.updates?.versionUpdates ?? EMPTY).pipe(filter(event => event.type === 'VERSION_READY'), map(() => true)),
    { initialValue: false },
  );
  protected readonly templateGroups = [
    { label: 'Clásicas', templates: Object.values(templateRegistry).filter(item => item.grupo === 'clasicas') },
    { label: 'Modernas', templates: Object.values(templateRegistry).filter(item => item.grupo === 'modernas') },
  ];
  protected readonly alineaciones = alineaciones;
  protected readonly keepOrder = () => 0;
  protected readonly accentSamples = [
    { label: 'Azul', hex: '#2563EB' },
    { label: 'Verde azulado', hex: '#0F766E' },
    { label: 'Verde', hex: '#15803D' },
    { label: 'Morado', hex: '#7C3AED' },
    { label: 'Vino', hex: '#881337' },
    { label: 'Naranja oscuro', hex: '#C2410C' },
    { label: 'Gris grafito', hex: '#374151' },
    { label: 'Negro', hex: '#000000' },
  ];
  protected readonly spec = computed(() => templateRegistry[this.store.plantilla()]);
  protected readonly accent = computed(() => accentFor(this.store.cv()));
  protected readonly lowContrast = computed(() => contrastWithWhite(this.accent()) < 4.5);
  protected readonly tab = signal<'editor' | 'preview'>('editor');
  /** Sección visible: el editor o "Mis CVs". */
  protected readonly view = signal<'editor' | 'library'>('editor');
  /** El menú "Más" se abrió con teclado: el foco entra al primer ítem. */
  protected enterMenu = false;
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly menuTrigger = viewChild<ElementRef<HTMLButtonElement>>('menuTrigger');
  protected readonly scale = signal(1);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly exporting = signal(false);
  // El editor solo existe con sesión de admin: el marco aparece después del login.
  private readonly frame = viewChild<ElementRef<HTMLElement>>('frame');

  constructor() {
    effect(cleanup => {
      const frame = this.frame()?.nativeElement;
      if (!frame) return;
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

  protected menuTriggerKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') this.enterMenu = true;
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (this.menu()?.nativeElement.matches(':popover-open')) this.menuItems()[0]?.focus();
    else {
      this.enterMenu = true;
      (event.currentTarget as HTMLButtonElement).click();
    }
  }

  protected menuToggled(event: ToggleEvent): void {
    const open = event.newState === 'open';
    this.menuTrigger()?.nativeElement.setAttribute('aria-expanded', String(open));
    if (open && this.enterMenu) this.menuItems()[0]?.focus();
    this.enterMenu = false;
  }

  /** Flechas, Inicio y Fin entre los ítems del menú. */
  protected menuKey(event: KeyboardEvent): void {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = this.menuItems();
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : (current + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
    items[next].focus();
  }

  /** Elegir una acción cierra el menú y devuelve el foco al botón "Más". */
  protected menuPicked(event: MouseEvent): void {
    if (!(event.target as HTMLElement).closest('button')) return;
    this.menuTrigger()?.nativeElement.focus({ focusVisible: event.detail === 0 } as FocusOptions);
    this.menu()?.nativeElement.hidePopover();
  }

  private menuItems(): HTMLButtonElement[] {
    return [...this.menu()?.nativeElement.querySelectorAll<HTMLButtonElement>('button') ?? []];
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
      this.view.set('editor');
      this.notice.set('Borrador importado.');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'El archivo no contiene un JSON válido.');
    }
  }

  protected clearForm(): void {
    if (!confirm('¿Borrar todos los datos del formulario? Descarga el JSON antes si quieres conservarlos.')) return;
    this.store.clear();
    this.view.set('editor');
    this.error.set('');
    this.notice.set('Formulario limpio.');
  }

  protected async save(): Promise<void> {
    this.notice.set('');
    this.error.set('');
    try {
      await this.library.save();
      this.notice.set(`CV de ${this.store.cv().personal.nombre || 'cliente sin nombre'} guardado.`);
    } catch {
      this.error.set('No se pudo guardar el CV. Revisa tu conexión e intenta de nuevo.');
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

  protected async print(): Promise<void> {
    if (document.readyState !== 'complete') {
      await new Promise<void>(resolve => window.addEventListener('load', () => resolve(), { once: true }));
    }
    await document.fonts.ready;
    // El navegador usa el título de la página como nombre del PDF.
    const title = document.title;
    document.title = cvFileName(this.store.cv().personal.nombre);
    window.addEventListener('afterprint', () => document.title = title, { once: true });
    window.print();
  }

  protected async downloadWord(): Promise<void> {
    this.error.set('');
    this.exporting.set(true);
    try {
      await this.exporter.word(this.store.cv(), this.accent());
    } catch {
      this.error.set('No se pudo descargar el documento Word.');
    } finally {
      this.exporting.set(false);
    }
  }
}
