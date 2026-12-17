import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, OnInit, output, signal, viewChild } from '@angular/core';
import { CvLibrary, CvSummary } from '../../core/services/cv-library.service';
import { trackPageScale } from '../../core/utils/page-size';
import { searchable } from '../../core/utils/text';
import { TemplateSwitcher } from '../templates/template-switcher';
import { PdfLibrary } from './pdf-library';

/** "Mis CVs": cuadrícula con la miniatura de cada CV guardado, para buscarlo, abrirlo o eliminarlo. */
@Component({
  selector: 'app-library',
  imports: [DatePipe, TemplateSwitcher, PdfLibrary],
  template: `
    <div class="heading">
      <div>
        <h1>Mis CVs</h1>
        <p>{{ tab() === 'pdfs' ? pdfSummary() : summary() }}</p>
      </div>
      <div class="tools">
        <label class="search">
          <span class="cdk-visually-hidden">Buscar CV</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>
          <input type="search" [placeholder]="tab() === 'pdfs' ? 'Buscar por nombre' : 'Buscar por nombre o cargo'" [value]="query()" (input)="query.set($any($event.target).value)">
        </label>
        @if (tab() === 'pdfs') {
          <button type="button" class="solid" [disabled]="pdfs.uploading()" (click)="pdfs.pick()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M5 14v6h14v-6"/></svg>
            Subir PDFs
          </button>
        } @else {
          <button type="button" class="solid" (click)="startNew()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            Nuevo CV
          </button>
        }
      </div>
    </div>

    <div class="kinds" role="tablist" aria-label="Tipo de CV">
      <button type="button" role="tab" id="tab-editables" aria-controls="panel-editables" [attr.aria-selected]="tab() === 'editables'" (click)="tab.set('editables')">
        Editables <span class="count">{{ items().length }}</span>
      </button>
      <button type="button" role="tab" id="tab-pdfs" aria-controls="panel-pdfs" [attr.aria-selected]="tab() === 'pdfs'" (click)="tab.set('pdfs')">
        PDFs <span class="count">{{ pdfs.count() }}</span>
      </button>
    </div>

    <app-pdf-library #pdfs id="panel-pdfs" role="tabpanel" aria-labelledby="tab-pdfs" [hidden]="tab() !== 'pdfs'" [query]="query()" (opened)="opened.emit()" />

    <div id="panel-editables" role="tabpanel" aria-labelledby="tab-editables" [hidden]="tab() !== 'editables'">

    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    @if (loading()) {
      <ul class="grid" aria-hidden="true">
        @for (n of [1, 2, 3, 4]; track n) { <li class="card skeleton"><div class="thumb"></div><div class="info"><span></span><span></span></div></li> }
      </ul>
    } @else if (!items().length) {
      <!-- Si falló la carga, solo se ve el error. -->
      @if (!error()) {
      <div class="empty">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4"/></svg>
        <h2>Todavía no hay CVs guardados</h2>
        <p>Crea uno nuevo, completa los datos y toca <strong>Guardar</strong>: aparecerá aquí.</p>
        <button type="button" class="solid" (click)="startNew()">Crear el primero</button>
      </div>
      }
    } @else if (!filtered().length) {
      <p class="empty-search" role="status">Ningún CV coincide con «{{ query() }}».</p>
    } @else {
      <ul class="grid" #grid>
        @for (item of filtered(); track item.id) {
          <li class="card" [class.current]="item.id === library.currentId()">
            <button type="button" class="thumb" (click)="preview(item)" aria-haspopup="dialog" [attr.aria-label]="'Ver el CV de ' + nameOf(item)">
              @defer (on viewport) {
                <div class="page-scale" inert [style.scale]="thumbScale()">
                  <app-template-switcher [cv]="item.cv" [guides]="false" />
                </div>
              } @placeholder {
                <div class="page-placeholder"></div>
              }
              <span class="open-hint" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/></svg>
                Ver
              </span>
              @if (item.id === library.currentId()) { <span class="badge">Abierto en el editor</span> }
            </button>
            <div class="info">
              <div class="text">
                <strong>{{ item.client_name || 'Sin nombre' }}</strong>
                <span>{{ item.client_role || 'Sin cargo' }}</span>
                <small [title]="'Editado ' + (item.updated_at | date: 'd/M/yy, h:mm a')">Editado {{ item.updated_at | date: 'd/M/yy' }}</small>
              </div>
              <button type="button" class="icon" [attr.aria-label]="'Editar el CV de ' + nameOf(item)" [title]="'Editar'" (click)="openCv(item)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>
              </button>
              <button type="button" class="icon delete" [title]="'Eliminar'" [attr.aria-label]="'Eliminar el CV de ' + nameOf(item)" (click)="remove(item)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>
              </button>
            </div>
          </li>
        }
      </ul>
    }

    </div>

    <!-- Vista previa para leer el CV completo sin abrirlo en el editor. -->
    <dialog #dialog class="preview-dialog" aria-labelledby="preview-title" (close)="previewing.set(null)" (click)="$event.target === dialog && dialog.close()">
      @if (previewing(); as item) {
        <div class="dialog-heading preview-head">
          <div class="text">
            <h2 id="preview-title">{{ item.client_name || 'Sin nombre' }}</h2>
            <span>{{ item.client_role || 'Sin cargo' }}</span>
          </div>
          <button type="button" class="solid" (click)="dialog.close(); openCv(item)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>
            Editar
          </button>
          <button type="button" class="icon" aria-label="Cerrar vista previa" (click)="dialog.close()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="sheet" #sheet>
          <div class="sheet-page" [style.zoom]="previewScale()">
            <app-template-switcher [cv]="item.cv" [guides]="false" />
          </div>
        </div>
      }
    </dialog>
  `,
  styleUrl: './library.scss',
})
export class Library implements OnInit {
  protected readonly library = inject(CvLibrary);
  /** Al abrir o crear un CV, la app vuelve al editor. */
  readonly opened = output<void>();
  protected readonly items = signal<CvSummary[]>([]);
  protected readonly query = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly thumbScale = signal(0.25);
  protected readonly tab = signal<'editables' | 'pdfs'>('editables');
  private readonly pdfLibrary = viewChild.required(PdfLibrary);
  protected readonly pdfSummary = computed(() => {
    const total = this.pdfLibrary().count();
    return total === 1 ? '1 PDF guardado' : `${total} PDFs guardados`;
  });
  protected readonly summary = computed(() => {
    const total = this.items().length;
    return this.loading() ? 'Cargando…' : total === 1 ? '1 CV guardado' : `${total} CVs guardados`;
  });
  protected readonly filtered = computed(() => {
    const q = searchable(this.query().trim());
    return q ? this.items().filter(i => searchable(`${i.client_name} ${i.client_role}`).includes(q)) : this.items();
  });
  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly sheet = viewChild<ElementRef<HTMLElement>>('sheet');
  protected readonly previewing = signal<CvSummary | null>(null);
  protected readonly previewScale = signal(1);

  constructor() {
    // Todas las tarjetas miden lo mismo: basta medir la primera para escalar las miniaturas.
    trackPageScale(() => this.grid()?.nativeElement.querySelector('.thumb'), this.thumbScale);
    // La hoja de la vista previa se achica para entrar en pantallas angostas.
    trackPageScale(() => this.sheet()?.nativeElement, this.previewScale);
  }

  ngOnInit(): void {
    this.run(async () => this.items.set(await this.library.list())).finally(() => this.loading.set(false));
  }

  protected preview(item: CvSummary): void {
    this.previewing.set(item);
    this.dialog().nativeElement.showModal();
  }

  protected nameOf(item: CvSummary): string {
    return item.client_name || 'cliente sin nombre';
  }

  protected openCv(item: CvSummary): void {
    if (!this.library.confirmDiscard()) return;
    this.library.open(item);
    this.opened.emit();
  }

  protected startNew(): void {
    if (!this.library.confirmDiscard()) return;
    this.library.startNew();
    this.opened.emit();
  }

  protected async remove(item: CvSummary): Promise<void> {
    if (!confirm(`¿Eliminar el CV de ${this.nameOf(item)}? No se puede deshacer.`)) return;
    await this.run(async () => {
      await this.library.remove(item.id);
      this.items.update(list => list.filter(i => i.id !== item.id));
    });
  }


  private async run(task: () => Promise<void>): Promise<void> {
    this.error.set('');
    try {
      await task();
    } catch {
      this.error.set('No se pudo completar. Revisa tu conexión e intenta de nuevo.');
    }
  }
}
