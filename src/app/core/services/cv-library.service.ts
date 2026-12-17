import { computed, inject, Injectable, signal } from '@angular/core';
import { CvModel, parseCv } from '../models/cv.model';
import { AuthService } from './auth.service';
import { CvStore } from './cv-store.service';

/** CV abierto: sobrevive a recargar la página para que "Guardar" no cree un duplicado. */
const docKey = 'curriculum-digitales-ve:doc';

export interface CvSummary {
  id: string;
  client_name: string;
  client_role: string;
  created_at: string;
  updated_at: string;
  /** Contenido completo, para dibujar la miniatura. */
  cv: CvModel;
}

/** CVs guardados en Supabase (tabla cv_documents, solo admin). El borrador local sigue en CvStore. */
@Injectable({ providedIn: 'root' })
export class CvLibrary {
  private readonly sb = inject(AuthService).sb;
  private readonly store = inject(CvStore);
  readonly currentId = signal(localStorage.getItem(docKey));
  /** Versión del borrador que coincide con la guardada; null si no se sabe (p. ej. tras recargar). */
  private readonly saved = signal<CvModel | null>(null);
  readonly dirty = computed(() => this.store.cv() !== this.saved());
  readonly saving = signal(false);

  async list(): Promise<CvSummary[]> {
    const { data, error } = await this.sb
      .from('cv_documents')
      .select('id, client_name, client_role, created_at, updated_at, data')
      .order('updated_at', { ascending: false });
    if (error) throw error;
    // parseCv también migra CVs guardados con un formato anterior.
    return data.map(({ data: cv, ...row }) => ({ ...row, cv: parseCv(cv) }));
  }

  /** Abre en el editor un CV de la lista (ya trae el contenido). */
  open(item: CvSummary): void {
    this.load(item.id, item.cv);
  }

  /** Actualiza el CV abierto o, si no hay (o lo borraron), crea uno nuevo. */
  async save(): Promise<void> {
    const cv = this.store.cv();
    if (!this.dirty()) return;
    this.saving.set(true);
    try {
      const id = this.currentId();
      if (id) {
        const { data, error } = await this.sb.from('cv_documents').update({ data: cv }).eq('id', id).select('id');
        if (error) throw error;
        if (data.length) return this.markSaved(id, cv);
      }
      const { data, error } = await this.sb.from('cv_documents').insert({ data: cv }).select('id').single();
      if (error) throw error;
      this.markSaved(data.id, cv);
    } finally {
      this.saving.set(false);
    }
  }

  /** Abre en el editor un CV que no está en la lista cargada (p. ej. el editable de un PDF). */
  async openById(id: string): Promise<void> {
    const { data, error } = await this.sb.from('cv_documents').select('data').eq('id', id).single();
    if (error) throw error;
    this.load(id, parseCv(data.data));
  }

  /** Guarda un CV nuevo (p. ej. convertido desde un PDF) y lo abre en el editor. */
  async create(cv: CvModel): Promise<string> {
    this.store.replace(cv);
    this.forget();
    await this.save();
    return this.currentId()!;
  }

  /** Si el CV abierto tiene cambios sin guardar, pide confirmar antes de reemplazarlo. */
  confirmDiscard(): boolean {
    return !this.dirty() || confirm('El CV abierto tiene cambios sin guardar. ¿Continuar y perderlos?');
  }

  /** Empieza un CV en blanco que todavía no está guardado. */
  startNew(): void {
    this.store.clear();
    this.forget();
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.sb.from('cv_documents').delete().eq('id', id);
    if (error) throw error;
    if (id === this.currentId()) this.forget();
  }

  private load(id: string, cv: CvModel): void {
    this.store.replace(cv);
    this.markSaved(id, cv);
  }

  private markSaved(id: string, cv = this.store.cv()): void {
    this.currentId.set(id);
    this.saved.set(cv);
    localStorage.setItem(docKey, id);
  }

  private forget(): void {
    this.currentId.set(null);
    this.saved.set(null);
    localStorage.removeItem(docKey);
  }
}
