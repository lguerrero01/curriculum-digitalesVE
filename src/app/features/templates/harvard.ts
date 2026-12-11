import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { layoutSections } from './layout-sections';
import type { TemplateSpec } from './template-registry';

@Component({
  selector: 'app-harvard-layout',
  imports: [CvSection, ContactList],
  templateUrl: './harvard.html',
  styleUrl: './harvard.scss',
})
export class HarvardLayout {
  readonly content = input.required<CvContent>();
  readonly spec = input.required<TemplateSpec>();
  protected readonly sections = computed(() => layoutSections(this.content(), this.spec()));
  protected readonly withPhoto = computed(() => this.spec().photoSlot === 'header');
  /** La firma con el nombre solo se muestra si el contenido pasa a una segunda hoja. */
  protected readonly multiPage = signal(false);
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly flow = viewChild.required<ElementRef<HTMLElement>>('flow');

  constructor() {
    // Alto útil de una hoja (11in - 2 × 0.5in) en proporción al ancho carta (8.5in): no depende del zoom de la vista previa.
    const maxRatio = 10 / 8.5;
    const observer = new ResizeObserver(() => {
      const flow = this.flow().nativeElement;
      const page = this.page().nativeElement;
      this.multiPage.set(flow.offsetHeight / page.offsetWidth > maxRatio);
    });
    afterNextRender(() => observer.observe(this.flow().nativeElement));
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }
}
