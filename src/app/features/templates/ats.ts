import { Component, computed, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { layoutSections } from './layout-sections';
import type { TemplateSpec } from './template-registry';

@Component({
  selector: 'app-ats',
  imports: [CvSection, ContactList],
  template: `
    @let cv = content();
    <article class="cv page">
      @if (cv.nombre) { <h1>{{ cv.nombre }}</h1> }
      @if (cv.cargo) { <p><strong>{{ cv.cargo }}</strong></p> }
      @if (cv.contacto.length) {
        <app-contact-list class="contact" [items]="cv.contacto" [showIcons]="false" separator=" | " />
      }
      @for (section of sections(); track section.id) {
        <app-cv-section [section]="section" [skills]="section.skills" />
      }
    </article>
  `,
  styleUrl: './ats.scss',
})
export class Ats {
  readonly content = input.required<CvContent>();
  readonly spec = input.required<TemplateSpec>();
  protected readonly sections = computed(() => layoutSections(this.content(), this.spec()).main);
}
