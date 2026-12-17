import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { CvLibrary, CvSummary } from '../../core/services/cv-library.service';
import { searchable } from '../../core/utils/text';

/** "Mis CVs": registro de los CVs guardados, para buscarlos, abrirlos y editarlos. */
@Component({
  selector: 'app-library',
  imports: [DatePipe],
  template: `
    <dialog #dialog class="library" aria-labelledby="library-title">
      <div class="dialog-heading">
        <h2 id="library-title">Mis CVs</h2>
        <button type="button" aria-label="Cerrar" (click)="dialog.close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <div class="stack">
        <div class="actions">
          <input type="search" placeholder="Buscar por nombre o cargo" aria-label="Buscar CV" [value]="query()" (input)="query.set($any($event.target).value)">
          <button type="button" class="solid" (click)="startNew()">Nuevo CV</button>
        </div>
        @if (loading()) {
          <p role="status">Cargando…</p>
        } @else if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        } @else if (!filtered().length) {
          <p>{{ items().length ? 'Ningún CV coincide con la búsqueda.' : 'Todavía no hay CVs guardados.' }}</p>
        } @else {
          <p class="count">{{ filtered().length }} de {{ items().length }} CVs</p>
          <ul>
            @for (item of filtered(); track item.id) {
              <li [class.current]="item.id === library.currentId()">
                <div>
                  <strong>{{ item.client_name || 'Sin nombre' }}</strong>
                  @if (item.client_role) { <span> · {{ item.client_role }}</span> }
                  <small>Creado {{ item.created_at | date: 'd/M/yy' }} · Editado {{ item.updated_at | date: 'd/M/yy, h:mm a' }}</small>
                </div>
                <div class="actions">
                  <button type="button" (click)="openCv(item)">{{ item.id === library.currentId() ? 'Abierto' : 'Abrir' }}</button>
                  <button type="button" class="danger" [attr.aria-label]="'Eliminar ' + (item.client_name || 'CV sin nombre')" (click)="remove(item)">Eliminar</button>
                </div>
              </li>
            }
          </ul>
        }
      </div>
    </dialog>
  `,
  styles: `
    .library { width: min(760px, calc(100% - 32px)); }
    .actions input { flex: 1 1 220px; }
    .count { color: var(--color-muted); font-size: .9rem; }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px; border: 1px solid var(--color-border); border-radius: 10px; }
    li.current { border-color: var(--color-primary); background: #f0f6fb; }
    small { display: block; color: var(--color-muted); }
    .danger { color: var(--color-error); border-color: var(--color-error); }
  `,
})
export class Library {
  protected readonly library = inject(CvLibrary);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly items = signal<CvSummary[]>([]);
  protected readonly query = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly filtered = computed(() => {
    const q = searchable(this.query().trim());
    return q ? this.items().filter(i => searchable(`${i.client_name} ${i.client_role}`).includes(q)) : this.items();
  });

  show(): Promise<void> {
    this.dialog().nativeElement.showModal();
    return this.load();
  }

  protected async openCv(item: CvSummary): Promise<void> {
    if (!this.confirmDiscard()) return;
    await this.run(async () => {
      await this.library.open(item.id);
      this.dialog().nativeElement.close();
    });
  }

  protected startNew(): void {
    if (!this.confirmDiscard()) return;
    this.library.startNew();
    this.dialog().nativeElement.close();
  }

  protected async remove(item: CvSummary): Promise<void> {
    if (!confirm(`¿Eliminar el CV de ${item.client_name || 'este cliente'}? No se puede deshacer.`)) return;
    await this.run(async () => {
      await this.library.remove(item.id);
      this.items.update(list => list.filter(i => i.id !== item.id));
    });
  }

  private load(): Promise<void> {
    this.loading.set(true);
    return this.run(async () => this.items.set(await this.library.list())).finally(() => this.loading.set(false));
  }

  private confirmDiscard(): boolean {
    return !this.library.dirty() || confirm('El CV abierto tiene cambios sin guardar. ¿Continuar y perderlos?');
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
