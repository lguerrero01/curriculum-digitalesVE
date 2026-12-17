import { Component, computed, ElementRef, inject, input, OnInit, output, signal, viewChild } from '@angular/core';
import { AtsPromptService } from '../../core/services/ats-prompt.service';
import { CvFile, CvFiles, fileTitle } from '../../core/services/cv-files.service';
import { CvLibrary } from '../../core/services/cv-library.service';
import { openPdf, pdfText, renderPdfPage } from '../../core/utils/pdf';
import { copyField, searchable } from '../../core/utils/text';

/** Cuántos PDFs se suben a la vez: rápido sin saturar conexiones móviles. */
const parallelUploads = 3;

interface UploadRun {
  total: number;
  done: number;
  skipped: number;
  failed: string[];
}

/** Pestaña "PDFs" de Mis CVs: archivo de CVs en PDF, con subida masiva y conversión a editable. */
@Component({
  selector: 'app-pdf-library',
  styleUrls: ['./library.scss', './pdf-library.scss'],
  host: { '(dragover)': 'dragOver($event)', '(dragleave)': 'dragging.set(false)', '(drop)': 'drop($event)', '[class.dragging]': 'dragging()' },
  template: `
    <input #picker hidden type="file" accept="application/pdf,.pdf" multiple (change)="uploadFiles(picker.files); picker.value = ''">

    @if (run(); as r) {
      <div class="upload-panel" role="status">
        <div class="upload-row">
          <strong>{{ r.done < r.total ? 'Subiendo PDFs…' : 'Subida terminada' }}</strong>
          <span>{{ r.done }} de {{ r.total }}{{ r.skipped ? ' · ' + r.skipped + ' ya estaban' : '' }}{{ r.failed.length ? ' · ' + r.failed.length + ' con error' : '' }}</span>
          @if (r.done === r.total) { <button type="button" class="icon" aria-label="Cerrar aviso" (click)="run.set(null)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button> }
        </div>
        <progress [max]="r.total" [value]="r.done"></progress>
        @if (r.failed.length && r.done === r.total) {
          <details><summary>Ver los que fallaron</summary><ul>@for (name of r.failed; track $index) { <li>{{ name }}</li> }</ul></details>
        }
      </div>
    }

    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    @if (loading()) {
      <ul class="grid" aria-hidden="true">
        @for (n of [1, 2, 3, 4]; track n) { <li class="card skeleton"><div class="thumb"></div><div class="info"><span></span><span></span></div></li> }
      </ul>
    } @else if (!items().length) {
      @if (!error()) {
        <div class="empty drop">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5M12 11v6m-3-3 3-3 3 3"/></svg>
          <h2>Sube tus CVs en PDF</h2>
          <p>Arrastra aquí los PDFs (puedes soltar cientos a la vez) o elígelos desde tu equipo.</p>
          <button type="button" class="solid" (click)="pick()">Subir PDFs</button>
        </div>
      }
    } @else if (!filtered().length) {
      <p class="empty-search" role="status">Ningún PDF coincide con «{{ query() }}».</p>
    } @else {
      <ul class="grid">
        @for (item of filtered(); track item.id) {
          <li class="card">
            <button type="button" class="thumb" aria-haspopup="dialog" [attr.aria-label]="'Ver el PDF de ' + item.name" (click)="preview(item)">
              @if (item.thumb) { <img [src]="item.thumb" alt="" loading="lazy" decoding="async"> }
              <span class="open-hint" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/></svg>
                Ver
              </span>
              <span class="badge pdf">PDF{{ item.pages > 1 ? ' · ' + item.pages + ' pág.' : '' }}</span>
            </button>
            <div class="info">
              <div class="text">
                <strong [title]="item.name">{{ item.name }}</strong>
                @if (item.document_id) { <span class="converted">✓ Ya es editable</span> } @else { <span>Sin convertir</span> }
              </div>
              <button type="button" class="icon delete" title="Eliminar" [attr.aria-label]="'Eliminar el PDF de ' + item.name" (click)="remove(item)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>
              </button>
            </div>
          </li>
        }
      </ul>
    }

    <!-- Vista previa del PDF: todas las páginas, al ancho disponible. -->
    <dialog #viewer class="preview-dialog" aria-labelledby="pdf-title" (close)="closeViewer()" (click)="$event.target === viewer && viewer.close()">
      @if (open(); as item) {
        <div class="dialog-heading preview-head">
          <div class="text">
            <h2 id="pdf-title">{{ item.name }}</h2>
            <span>PDF · {{ item.pages }} {{ item.pages === 1 ? 'página' : 'páginas' }}</span>
          </div>
          @if (item.document_id) {
            <button type="button" class="solid" (click)="openEditable(item)">Abrir editable</button>
          } @else {
            <button type="button" class="solid" (click)="startConvert(item)">Convertir a editable</button>
          }
          <button type="button" class="icon" title="Descargar" aria-label="Descargar PDF" (click)="download(item)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/></svg>
          </button>
          <button type="button" class="icon" aria-label="Cerrar vista previa" (click)="viewer.close()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="sheet pdf-pages" #pages>
          @if (rendering()) { <p class="rendering" role="status">Cargando PDF…</p> }
        </div>
      }
    </dialog>

    <!-- Conversión: prompt con el texto del PDF → respuesta de la IA → CV editable. -->
    <dialog #converter class="convert-dialog" aria-labelledby="convert-title">
      @if (converting(); as item) {
        <div class="dialog-heading">
          <h2 id="convert-title">Convertir a editable</h2>
          <button type="button" class="icon" aria-label="Cerrar" (click)="converter.close()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="stack">
          <ol class="steps">
            <li>Copia el prompt (ya trae el texto del CV de <strong>{{ item.name }}</strong>) y pégalo en tu IA.</li>
            @if (scanned()) {
              <li class="warn">Este PDF es una imagen escaneada y no tiene texto: <strong>adjunta también el PDF</strong> en tu IA.</li>
            }
            <li>Pega aquí la respuesta y toca <strong>Crear CV editable</strong>. Se abrirá en el editor para revisarlo.</li>
          </ol>
          <label>Prompt<textarea #promptBox rows="4" readonly [value]="prompt()"></textarea></label>
          <div class="actions">
            <button type="button" class="primary" [disabled]="!prompt()" (click)="copy(promptBox)">Copiar prompt</button>
            <span role="status">{{ status() }}</span>
          </div>
          <label>Respuesta de la IA<textarea #reply rows="6" placeholder="Pega aquí el JSON"></textarea></label>
          @if (convertError()) { <p class="error" role="alert">{{ convertError() }}</p> }
          <button type="button" class="solid" [disabled]="busy()" (click)="createEditable(item, reply.value)">{{ busy() ? 'Creando…' : 'Crear CV editable' }}</button>
        </div>
      }
    </dialog>
  `,
})
export class PdfLibrary implements OnInit {
  private readonly files = inject(CvFiles);
  private readonly library = inject(CvLibrary);
  private readonly prompts = inject(AtsPromptService);
  readonly query = input('');
  /** Al abrir un CV editable, la app vuelve al editor. */
  readonly opened = output<void>();
  protected readonly items = signal<CvFile[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly run = signal<UploadRun | null>(null);
  protected readonly dragging = signal(false);
  protected readonly open = signal<CvFile | null>(null);
  protected readonly rendering = signal(false);
  protected readonly converting = signal<CvFile | null>(null);
  protected readonly prompt = signal('');
  protected readonly scanned = signal(false);
  protected readonly status = signal('');
  protected readonly convertError = signal('');
  protected readonly busy = signal(false);
  readonly count = computed(() => this.items().length);
  readonly uploading = computed(() => {
    const run = this.run();
    return !!run && run.done < run.total;
  });
  protected readonly filtered = computed(() => {
    const q = searchable(this.query().trim());
    return q ? this.items().filter(item => searchable(item.name).includes(q)) : this.items();
  });
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');
  private readonly viewer = viewChild.required<ElementRef<HTMLDialogElement>>('viewer');
  private readonly converter = viewChild.required<ElementRef<HTMLDialogElement>>('converter');
  private readonly pages = viewChild<ElementRef<HTMLElement>>('pages');
  /** Vista previa en curso: si se cierra o se abre otra, deja de dibujar. */
  private viewToken = 0;
  /** Último PDF descargado: la conversión que sigue a la vista previa no lo baja de nuevo. */
  private lastPdf: { id: string; bytes: ArrayBuffer } | null = null;

  ngOnInit(): void {
    this.reload();
  }

  pick(): void {
    this.picker().nativeElement.click();
  }

  protected dragOver(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragging.set(true);
  }

  protected drop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.uploadFiles(event.dataTransfer?.files ?? null);
  }

  /** Sube en paralelo de a pocos; omite los que ya están (mismo nombre y tamaño) para poder reintentar. */
  protected async uploadFiles(list: FileList | null): Promise<void> {
    const pdfs = [...list ?? []].filter(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
    if (!pdfs.length || this.uploading()) return;
    const known = new Set(this.items().map(item => `${searchable(item.name)}|${item.size}`));
    const queue = pdfs.filter(file => !known.has(`${searchable(fileTitle(file.name))}|${file.size}`));
    this.run.set({ total: pdfs.length, done: pdfs.length - queue.length, skipped: pdfs.length - queue.length, failed: [] });
    const worker = async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        const current = file;
        let failed = false;
        try {
          await this.files.upload(current);
        } catch {
          failed = true;
        }
        this.run.update(r => r && { ...r, done: r.done + 1, failed: failed ? [...r.failed, current.name] : r.failed });
      }
    };
    await Promise.all(Array.from({ length: parallelUploads }, worker));
    await this.reload();
  }

  protected async preview(item: CvFile): Promise<void> {
    const token = ++this.viewToken;
    this.open.set(item);
    this.rendering.set(true);
    this.viewer().nativeElement.showModal();
    try {
      const pdf = await openPdf(await this.pdfBytes(item.id));
      try {
        for (let number = 1; number <= pdf.numPages && token === this.viewToken; number++) {
          const container = this.pages()?.nativeElement;
          if (!container) break;
          const width = Math.min(816, container.clientWidth - 2 * parseFloat(getComputedStyle(container).paddingLeft));
          const canvas = await renderPdfPage(pdf, number, width);
          canvas.style.width = `${width}px`;
          if (token === this.viewToken) container.append(canvas);
        }
      } finally {
        await pdf.destroy();
      }
    } catch {
      if (token === this.viewToken) this.error.set('No se pudo abrir el PDF. Revisa tu conexión e intenta de nuevo.');
    } finally {
      if (token === this.viewToken) this.rendering.set(false);
    }
  }

  protected closeViewer(): void {
    this.viewToken++;
    this.open.set(null);
  }

  protected async download(item: CvFile): Promise<void> {
    try {
      location.assign(await this.files.downloadUrl(item));
    } catch {
      this.error.set('No se pudo descargar el PDF.');
    }
  }

  protected async startConvert(item: CvFile): Promise<void> {
    this.viewer().nativeElement.close();
    this.converting.set(item);
    this.prompt.set('');
    this.status.set('Leyendo el PDF…');
    this.convertError.set('');
    this.converter().nativeElement.showModal();
    try {
      const pdf = await openPdf(await this.pdfBytes(item.id));
      const text = await pdfText(pdf).finally(() => pdf.destroy());
      this.scanned.set(text.length < 40);
      this.prompt.set(this.prompts.buildExtractionPrompt(text));
      this.status.set('');
    } catch {
      this.status.set('');
      this.convertError.set('No se pudo leer el PDF. Revisa tu conexión e intenta de nuevo.');
    }
  }

  protected async copy(box: HTMLTextAreaElement): Promise<void> {
    this.status.set(await copyField(box));
  }

  protected async createEditable(item: CvFile, reply: string): Promise<void> {
    this.convertError.set('');
    let cv;
    try {
      cv = this.prompts.parseExtraction(reply);
    } catch (error) {
      this.convertError.set(error instanceof Error ? error.message : 'La respuesta no es un JSON válido.');
      return;
    }
    if (!this.library.confirmDiscard()) return;
    this.busy.set(true);
    try {
      const documentId = await this.library.create(cv);
      await this.files.linkDocument(item.id, documentId);
      this.converter().nativeElement.close();
      this.opened.emit();
    } catch {
      this.convertError.set('No se pudo guardar el CV. Revisa tu conexión e intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async openEditable(item: CvFile): Promise<void> {
    if (!item.document_id || !this.library.confirmDiscard()) return;
    try {
      await this.library.openById(item.document_id);
      this.viewer().nativeElement.close();
      this.opened.emit();
    } catch {
      this.error.set('No se encontró el CV editable. Puede que lo hayan eliminado.');
    }
  }

  protected async remove(item: CvFile): Promise<void> {
    if (!confirm(`¿Eliminar el PDF de ${item.name}? No se puede deshacer.`)) return;
    try {
      await this.files.remove(item.id);
      this.items.update(list => list.filter(i => i.id !== item.id));
    } catch {
      this.error.set('No se pudo eliminar. Revisa tu conexión e intenta de nuevo.');
    }
  }


  /** Copia de los bytes: pdf.js se queda con el buffer que recibe. */
  private async pdfBytes(id: string): Promise<ArrayBuffer> {
    if (this.lastPdf?.id !== id) this.lastPdf = { id, bytes: await this.files.pdf(id) };
    return this.lastPdf.bytes.slice(0);
  }

  private async reload(): Promise<void> {
    this.error.set('');
    try {
      this.items.set(await this.files.list());
    } catch {
      this.error.set('No se pudieron cargar los PDFs. Revisa tu conexión e intenta de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
