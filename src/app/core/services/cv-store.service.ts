import { computed, effect, Injectable, signal } from '@angular/core';
import { createEmptyCv, CvModel, imageDataUrl, parseCvJson, Plantilla, Alineacion, IdiomaPlantilla } from '../models/cv.model';
import { normalizeAccent } from '../utils/color';

const draftKey = 'curriculum-digitales-ve:draft';
const photoKey = 'curriculum-digitales-ve:photo';

@Injectable({ providedIn: 'root' })
export class CvStore {
  readonly storageError = signal('');
  private savedPhoto = '';
  readonly draft = signal(this.restore());
  readonly cv = this.draft.asReadonly();
  readonly plantilla = computed(() => this.cv().plantilla);
  private readonly revision = signal(0);
  readonly replacementRevision = this.revision.asReadonly();
  private savedDraft = this.cv();
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(cleanup => {
      const cv = this.cv();
      if (cv === this.savedDraft) return;
      this.timer = setTimeout(() => this.flush(), 350);
      cleanup(() => clearTimeout(this.timer));
    });
    window.addEventListener('pagehide', () => this.flush());
  }

  select(plantilla: Plantilla): void {
    this.draft.update(cv => cv.plantilla === plantilla ? cv : { ...cv, plantilla });
  }

  selectLanguage(idiomaPlantilla: IdiomaPlantilla): void {
    this.draft.update(cv => cv.idiomaPlantilla === idiomaPlantilla ? cv : { ...cv, idiomaPlantilla });
  }

  selectAccent(value: string): void {
    const colorPrincipal = normalizeAccent(value);
    this.draft.update(cv => cv.colorPrincipal === colorPrincipal ? cv : { ...cv, colorPrincipal });
  }

  selectAlignment(alineacion: Alineacion): void {
    this.draft.update(cv => cv.alineacion === alineacion ? cv : { ...cv, alineacion });
  }

  replace(cv: CvModel): void {
    this.draft.set(cv);
    this.revision.update(value => value + 1);
  }

  /** Vacía el contenido y conserva plantilla, color y alineación. */
  clear(): void {
    const { plantilla, colorPrincipal, alineacion } = this.cv();
    this.replace({ ...createEmptyCv(), plantilla, colorPrincipal, alineacion });
  }

  importJson(text: string): void {
    this.replace(parseCvJson(text));
  }

  private restore(): CvModel {
    try {
      const draft = localStorage.getItem(draftKey);
      const storedPhoto = localStorage.getItem(photoKey);
      this.savedPhoto = storedPhoto ?? '';
      const cv = draft ? parseCvJson(draft) : createEmptyCv();
      if (storedPhoto !== null) {
        cv.personal.foto = imageDataUrl.test(storedPhoto) ? storedPhoto : '';
      }
      return cv;
    } catch {
      this.storageError.set('No se pudo recuperar el borrador local.');
      return createEmptyCv();
    }
  }

  private flush(): void {
    clearTimeout(this.timer);
    const cv = this.cv();
    if (cv === this.savedDraft) return;
    try {
      const { foto, ...personal } = cv.personal;
      const json = JSON.stringify({ ...cv, personal });
      const legacyDraft = this.savedDraft.personal.foto && !this.savedPhoto ? localStorage.getItem(draftKey) : null;
      // Free the space occupied by an embedded photo before migrating it.
      if (legacyDraft) localStorage.setItem(draftKey, json);
      try {
        if (foto !== this.savedPhoto) {
          if (foto) localStorage.setItem(photoKey, foto);
          else localStorage.removeItem(photoKey);
          this.savedPhoto = foto;
        }
      } catch (error) {
        if (legacyDraft) localStorage.setItem(draftKey, legacyDraft);
        throw error;
      }
      if (!legacyDraft) localStorage.setItem(draftKey, json);
      this.savedDraft = cv;
    } catch {
      this.storageError.set('No se pudo guardar el borrador. Descarga una copia JSON para conservar tus cambios.');
    }
  }
}
