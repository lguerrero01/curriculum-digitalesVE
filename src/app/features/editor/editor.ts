import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { CdkDrag } from '@angular/cdk/drag-drop';
import { FieldTree, form, FormField, FormValueControl, transformedValue } from '@angular/forms/signals';
import { cursoVacio, CvModel, experienciaVacia, formacionVacia, imageDataUrl, referenciaVacia, seccionLabels, SKILL_TARGET } from '../../core/models/cv.model';
import { CvStore } from '../../core/services/cv-store.service';
import { richEntries } from '../../core/utils/rich-text';
import { lines } from '../../core/utils/text';
import { RichText } from '../../shared/rich-text/rich-text';
import { ReorderControls, ReorderList, reorderedItems } from '../../shared/reorder/reorder';
import { WordCounter } from '../../shared/word-counter/word-counter';

@Component({
  selector: 'app-language-lines',
  template: '<textarea #input rows="3" [value]="text()" (input)="text.set(input.value)"></textarea>',
  styles: ':host { display: contents; }',
})
class LanguageLines implements FormValueControl<string[]> {
  readonly value = model.required<string[]>();
  protected readonly text = transformedValue<string[], string>(this.value, {
    parse: text => ({ value: lines(text) }),
    format: value => value.join('\n'),
  });
}

const rowSections = [
  {
    key: 'experiencias', title: 'Experiencia laboral', legend: 'Experiencia', empty: experienciaVacia,
    fields: [{ name: 'empresa', label: 'Empresa' }, { name: 'cargo', label: 'Cargo' },
      { name: 'fechas', label: 'Fechas' }, { name: 'ubicacion', label: 'Ubicación' }],
  },
  {
    key: 'formacion', title: 'Formación académica', legend: 'Formación', empty: formacionVacia,
    fields: [{ name: 'institucion', label: 'Institución' }, { name: 'titulo', label: 'Título' },
      { name: 'fechas', label: 'Fechas' }],
  },
  {
    key: 'cursos', title: 'Cursos y certificaciones', legend: 'Curso', empty: cursoVacio,
    fields: [{ name: 'nombre', label: 'Nombre' }, { name: 'entidad', label: 'Entidad' },
      { name: 'fecha', label: 'Fecha' }],
  },
  {
    key: 'referencias', title: 'Referencias personales', legend: 'Referencia', empty: referenciaVacia,
    fields: [{ name: 'nombre', label: 'Nombre' }, { name: 'relacion', label: 'Cargo o relación' },
      { name: 'empresa', label: 'Empresa' }, { name: 'telefono', label: 'Teléfono', type: 'tel' },
      { name: 'email', label: 'Correo', type: 'email' }],
  },
] as const;

type RowSection = typeof rowSections[number];
type RowKey = RowSection['key'];
type RowField = RowSection['fields'][number]['name'] | 'resumen';
type EditorSection = Omit<RowSection, 'fields'> & {
  fields: readonly { name: RowField; label: string; type?: 'tel' | 'email' }[];
};

@Component({
  selector: 'app-editor',
  imports: [CdkDrag, FormField, LanguageLines, ReorderControls, ReorderList, RichText, WordCounter],
  templateUrl: './editor.html',
})
export class Editor {
  private readonly store = inject(CvStore);
  protected readonly form = form(this.store.draft);
  protected readonly seccionLabels = seccionLabels;
  protected readonly skillTarget = SKILL_TARGET;
  protected readonly skillSections = [
    { field: this.form.habilidadesTecnicas, title: 'Habilidades técnicas', placeholder: 'Escribe una habilidad por viñeta' },
    { field: this.form.aptitudes, title: 'Aptitudes profesionales', placeholder: 'Escribe una aptitud por viñeta' },
  ].map(section => ({ ...section, count: computed(() => richEntries(section.field().value()).length) }));
  protected readonly rowSections: readonly EditorSection[] = rowSections;
  protected readonly photoError = linkedSignal(() => {
    this.store.replacementRevision();
    return '';
  });
  private photoRequest = 0;

  protected rowFields(row: FieldTree<CvModel[RowKey][number], number>): Partial<Record<RowField, FieldTree<string>>> {
    return row;
  }

  protected add(key: RowKey): void {
    const section = this.rowSections.find(section => section.key === key)!;
    this.store.draft.update(cv => ({ ...cv, [key]: [...cv[key], { ...section.empty }] }));
  }

  protected remove(key: RowKey, index: number): void {
    this.store.draft.update(cv => ({ ...cv, [key]: cv[key].filter((_, i) => i !== index) }));
  }

  protected reorder(key: RowKey | 'ordenSecciones', { from, to }: { from: number; to: number }): void {
    this.store.draft.update(cv => ({ ...cv, [key]: reorderedItems<CvModel[typeof key][number]>(cv[key], from, to) }));
  }

  protected removePhoto(): void {
    this.photoRequest++;
    this.photoError.set('');
    this.form.personal.foto().value.set('');
  }

  protected loadPhoto(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const request = ++this.photoRequest;
    const revision = this.store.replacementRevision();
    const isCurrent = () => request === this.photoRequest && revision === this.store.replacementRevision();
    this.photoError.set('');
    if (file.size > 2 * 1024 * 1024) {
      this.photoError.set('Selecciona una fotografía de hasta 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (!isCurrent()) return;
      const url = String(reader.result);
      if (imageDataUrl.test(url)) this.form.personal.foto().value.set(url);
      else this.photoError.set('Selecciona una imagen JPG, PNG o WebP.');
    };
    reader.onerror = () => {
      if (isCurrent()) this.photoError.set('No se pudo leer la fotografía.');
    };
    reader.readAsDataURL(file);
  }
}
