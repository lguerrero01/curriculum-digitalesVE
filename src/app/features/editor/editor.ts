import { Component, computed, inject, linkedSignal, model, signal } from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { CdkDrag, CdkDragPlaceholder, CdkDragPreview } from '@angular/cdk/drag-drop';
import { FieldTree, form, FormField, FormValueControl, transformedValue } from '@angular/forms/signals';
import { alineaciones, cursoVacio, CvModel, experienciaVacia, formacionVacia, FotoForma, referenciaVacia, seccionLabels, SKILL_TARGET } from '../../core/models/cv.model';
import { CvStore } from '../../core/services/cv-store.service';
import { richEntries } from '../../core/utils/rich-text';
import { lines } from '../../core/utils/text';
import { RichText } from '../../shared/rich-text/rich-text';
import { ReorderControls, ReorderList, reorderedItems } from '../../shared/reorder/reorder';
import { WordCounter } from '../../shared/word-counter/word-counter';
import { PhotoCropper } from '../../shared/photo-cropper/photo-cropper';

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
    key: 'experiencias', title: seccionLabels.experiencia, legend: 'Experiencia', empty: experienciaVacia,
    fields: [{ name: 'empresa', label: 'Empresa' }, { name: 'cargo', label: 'Cargo' },
      { name: 'fechas', label: 'Fechas' }, { name: 'ubicacion', label: 'Ubicación' }],
  },
  {
    key: 'formacion', title: seccionLabels.formacion, legend: 'Formación', empty: formacionVacia,
    fields: [{ name: 'institucion', label: 'Institución' }, { name: 'titulo', label: 'Título' },
      { name: 'fechas', label: 'Fechas' }],
  },
  {
    key: 'cursos', title: seccionLabels.cursos, legend: 'Curso', empty: cursoVacio,
    fields: [{ name: 'nombre', label: 'Nombre' }, { name: 'entidad', label: 'Entidad' },
      { name: 'fecha', label: 'Fecha' }],
  },
  {
    key: 'referencias', title: seccionLabels.referencias + ' personales', legend: 'Referencia', empty: referenciaVacia,
    fields: [{ name: 'nombre', label: 'Nombre' }, { name: 'relacion', label: 'Cargo o relación' },
      { name: 'empresa', label: 'Empresa' }, { name: 'telefono', label: 'Teléfono', type: 'tel' },
      { name: 'email', label: 'Correo', type: 'email' }],
  },
] as const;

type RowSection = typeof rowSections[number];
type RowKey = RowSection['key'];
type RowField = RowSection['fields'][number]['name'] | 'resumen';
/** Texto en minúsculas y sin acentos, para buscar "gestion" y encontrar "Gestión". */
const searchable = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

type EditorSection = Omit<RowSection, 'fields'> & {
  fields: readonly { name: RowField; label: string; type?: 'tel' | 'email' }[];
};

@Component({
  selector: 'app-editor',
  imports: [KeyValuePipe, CdkDrag, CdkDragPlaceholder, CdkDragPreview, FormField, LanguageLines, PhotoCropper, ReorderControls, ReorderList, RichText, WordCounter],
  templateUrl: './editor.html',
  styleUrl: './editor.scss',
})
export class Editor {
  protected readonly keepOrder = () => 0;
  private readonly store = inject(CvStore);
  protected readonly form = form(this.store.draft);
  protected readonly seccionLabels = seccionLabels;
  protected readonly skillTarget = SKILL_TARGET;
  protected readonly alineaciones = alineaciones;
  protected readonly skillSections = [
    { field: this.form.habilidadesTecnicas, align: this.form.alineacionSecciones.habilidades, title: seccionLabels.habilidades, placeholder: 'Escribe una habilidad por viñeta' },
    { field: this.form.aptitudes, align: this.form.alineacionSecciones.aptitudes, title: seccionLabels.aptitudes, placeholder: 'Escribe una aptitud por viñeta' },
  ].map(section => ({ ...section, count: computed(() => richEntries(section.field().value()).length) }));
  protected readonly rowSections: readonly EditorSection[] = rowSections;
  protected readonly query = signal('');
  private readonly normalizedQuery = computed(() => searchable(this.query().trim()));

  private readonly sectionTitles = [
    'Orden de secciones', 'Datos personales', 'Perfil y objetivo',
    ...this.skillSections.map(section => section.title), ...rowSections.map(section => section.title),
    'Idiomas e información adicional',
  ];
  protected readonly anyShown = computed(() => this.sectionTitles.some(title => this.shows(title)));

  /** Si la sección se muestra con la búsqueda actual (todas si está vacía). */
  protected shows(title: string): boolean {
    return searchable(title).includes(this.normalizedQuery());
  }
  protected readonly photoError = linkedSignal(() => {
    this.store.replacementRevision();
    return '';
  });
  protected readonly photoSource = linkedSignal<File | string | null>(() => {
    this.store.replacementRevision();
    return null;
  });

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
    this.photoSource.set(null);
    this.photoError.set('');
    this.form.personal.foto().value.set('');
  }

  protected loadPhoto(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.photoError.set('');
    if (file.size > 20 * 1024 * 1024) {
      this.photoError.set('Selecciona una fotografía de hasta 20 MB.');
      return;
    }
    this.photoSource.set(file);
  }

  protected recropPhoto(): void {
    this.photoError.set('');
    this.photoSource.set(this.form.personal.foto().value());
  }

  protected applyPhoto({ foto, fotoForma }: { foto: string; fotoForma: FotoForma }): void {
    this.store.draft.update(cv => ({ ...cv, personal: { ...cv.personal, foto, fotoForma } }));
    this.photoSource.set(null);
  }

  protected cropFailed(message: string): void {
    this.photoError.set(message);
    this.photoSource.set(null);
  }
}
