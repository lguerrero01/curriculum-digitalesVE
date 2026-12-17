import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, ElementRef, inject, OnInit, output, signal, viewChild } from '@angular/core';
import { CvLibrary, CvSummary } from '../../core/services/cv-library.service';
import { letterWidthPx } from '../../core/utils/page-size';
import { searchable } from '../../core/utils/text';
import { TemplateSwitcher } from '../templates/template-switcher';

/** "Mis CVs": cuadrícula con la miniatura de cada CV guardado, para buscarlo, abrirlo o eliminarlo. */
@Component({
  selector: 'app-library',
  imports: [DatePipe, TemplateSwitcher],
  template: `
    <div class="heading">
      <div>
        <h1>Mis CVs</h1>
        <p>{{ summary() }}</p>
      </div>
      <div class="tools">
        <label class="search">
          <span class="cdk-visually-hidden">Buscar CV</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>
          <input type="search" placeholder="Buscar por nombre o cargo" [value]="query()" (input)="query.set($any($event.target).value)">
        </label>
        <button type="button" class="solid" (click)="startNew()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          Nuevo CV
        </button>
      </div>
    </div>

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
            <button type="button" class="thumb" (click)="openCv(item)" [attr.aria-label]="'Abrir el CV de ' + nameOf(item)">
              @defer (on viewport) {
                <div class="page-scale" inert [style.scale]="thumbScale()">
                  <app-template-switcher [cv]="item.cv" [guides]="false" />
                </div>
              } @placeholder {
                <div class="page-placeholder"></div>
              }
              <span class="open-hint" aria-hidden="true">Abrir</span>
              @if (item.id === library.currentId()) { <span class="badge">Abierto en el editor</span> }
            </button>
            <div class="info">
              <div class="text">
                <strong>{{ item.client_name || 'Sin nombre' }}</strong>
                <span>{{ item.client_role || 'Sin cargo' }}</span>
                <small [title]="'Editado ' + (item.updated_at | date: 'd/M/yy, h:mm a')">Editado {{ item.updated_at | date: 'd/M/yy' }}</small>
              </div>
              <button type="button" class="delete" [attr.aria-label]="'Eliminar el CV de ' + nameOf(item)" (click)="remove(item)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>
              </button>
            </div>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: block; }
    .heading { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: var(--space-md); margin-bottom: var(--space-lg); }
    h1 { margin: 0; font: 700 clamp(1.5rem, 3vw, 2.25rem)/1.2 Poppins, sans-serif; }
    .heading p { margin: 4px 0 0; color: var(--color-muted); }
    .tools { display: flex; align-items: center; gap: var(--space-sm); flex: 1 1 340px; justify-content: flex-end; }
    .tools > button { white-space: nowrap; }
    .search { position: relative; display: block; flex: 1 1 auto; min-width: 0; max-width: 360px; }
    @media (max-width: 640px) { .search { max-width: none; } }
    .search svg { position: absolute; left: 12px; inset-block: 0; margin-block: auto; color: var(--color-muted); }
    .search input { padding-left: 40px; border-radius: 10px; }

    .grid { list-style: none; margin: 0; padding: 0; display: grid; gap: clamp(14px, 2vw, 24px); grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); }
    @media (max-width: 480px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .card { position: relative; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--color-border); border-radius: 14px; overflow: hidden; transition: box-shadow .2s, translate .2s, border-color .2s; }
    @media (hover: hover) { .card:hover { box-shadow: 0 12px 28px #0f172a1f; translate: 0 -2px; } }
    .card.current { border-color: var(--color-primary); box-shadow: 0 0 0 2px var(--color-primary); }

    /* Hoja carta a escala: el ancho real (816px) se reduce al ancho de la tarjeta. */
    .thumb { position: relative; display: block; width: 100%; aspect-ratio: 8.5 / 11; min-height: 0; padding: 0; border: 0; border-bottom: 1px solid var(--color-border); border-radius: 0; background: #dfe6ed; overflow: hidden; }
    .thumb:hover { background: #dfe6ed; }
    .thumb:focus-visible { outline-offset: -3px; }
    .page-scale { position: absolute; top: 0; left: 0; width: 816px; transform-origin: top left; pointer-events: none; background: white; }
    .page-placeholder { position: absolute; inset: 0; background: white; }
    .open-hint { position: absolute; inset: auto 12px 12px auto; padding: 6px 14px; border-radius: 999px; background: var(--color-primary); color: white; font-weight: 700; font-size: .85rem; opacity: 0; translate: 0 6px; transition: opacity .2s, translate .2s; }
    .thumb:focus-visible .open-hint, .card:hover .open-hint { opacity: 1; translate: 0 0; }

    .info { display: flex; align-items: start; gap: 8px; padding: 12px 12px 14px; }
    .text { display: grid; gap: 2px; min-width: 0; flex: 1; }
    .text strong { font-family: Poppins, sans-serif; font-weight: 600; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .text span { color: var(--color-muted); font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .text small { color: var(--color-muted); font-size: .78rem; margin-top: 4px; }
    .delete { width: 40px; min-height: 40px; padding: 0; border-color: transparent; color: var(--color-muted); background: transparent; }
    .delete:hover { color: var(--color-error); background: #fdecec; }
    .badge { position: absolute; bottom: 12px; left: 12px; padding: 3px 10px; border-radius: 999px; background: var(--color-primary); color: white; font-size: .75rem; font-weight: 700; }

    .skeleton .thumb, .skeleton .info span { background: linear-gradient(90deg, #e6ebf0 25%, #f3f6f9 50%, #e6ebf0 75%) 0 0 / 200% 100%; animation: shimmer 1.2s infinite linear; }
    .skeleton .info { flex-direction: column; }
    .skeleton .info span { display: block; height: 12px; width: 70%; border-radius: 6px; }
    .skeleton .info span + span { width: 45%; }
    @keyframes shimmer { to { background-position: -200% 0; } }

    .empty { display: grid; justify-items: center; gap: 8px; padding: clamp(32px, 8vw, 72px) 16px; text-align: center; background: var(--surface); border: 1px dashed var(--color-border); border-radius: 16px; }
    .empty svg { width: 48px; height: 48px; color: var(--color-primary); stroke-width: 1.4; }
    .empty h2 { margin: 8px 0 0; font: 600 1.2rem/1.3 Poppins, sans-serif; }
    .empty p { margin: 0 0 8px; color: var(--color-muted); max-width: 40ch; }
    .empty-search { color: var(--color-muted); }
    @media (prefers-reduced-motion: reduce) { .card, .open-hint, .skeleton * { transition: none; animation: none; } }
  `,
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
  protected readonly summary = computed(() => {
    const total = this.items().length;
    return this.loading() ? 'Cargando…' : total === 1 ? '1 CV guardado' : `${total} CVs guardados`;
  });
  protected readonly filtered = computed(() => {
    const q = searchable(this.query().trim());
    return q ? this.items().filter(i => searchable(`${i.client_name} ${i.client_role}`).includes(q)) : this.items();
  });
  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');

  constructor() {
    // Todas las tarjetas miden lo mismo: basta medir la primera para escalar las hojas.
    const observer = new ResizeObserver(([entry]) => this.thumbScale.set(entry.contentRect.width / letterWidthPx));
    effect(() => {
      observer.disconnect();
      const thumb = this.grid()?.nativeElement.querySelector('.thumb');
      if (thumb) observer.observe(thumb);
    });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  ngOnInit(): void {
    this.run(async () => this.items.set(await this.library.list())).finally(() => this.loading.set(false));
  }

  protected nameOf(item: CvSummary): string {
    return item.client_name || 'cliente sin nombre';
  }

  protected openCv(item: CvSummary): void {
    if (!this.confirmDiscard()) return;
    this.library.open(item);
    this.opened.emit();
  }

  protected startNew(): void {
    if (!this.confirmDiscard()) return;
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
