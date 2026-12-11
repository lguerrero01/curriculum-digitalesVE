import { Component, computed, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { layoutSections } from './layout-sections';
import type { TemplateSpec } from './template-registry';

@Component({
  selector: 'app-ejecutiva',
  imports: [CvSection, ContactList],
  template: `
    @let cv = content();
    <article class="cv page">
      <aside>
        @if (spec().photoSlot === 'sidebar' && cv.foto) { <div class="photo-wrap"><img class="photo" [src]="cv.foto" alt="Fotografía profesional"></div> }
        @if (cv.contacto.length) {
          <app-contact-list class="contact" [items]="cv.contacto" [showIcons]="cv.mostrarIconos" layout="column" />
        }
        @for (section of sections().sidebar; track section.id) {
          <app-cv-section [section]="section" [skills]="section.skills" />
        }
      </aside>
      <div class="main">
        @if (cv.nombre) { <h1>{{ cv.nombre }}</h1> }
        @if (cv.cargo) { <p class="headline">{{ cv.cargo }}</p> }
        @for (section of sections().main; track section.id) {
          <app-cv-section [class.profile]="section.id === 'perfil'" [section]="section" [skills]="section.skills" />
        }
      </div>
    </article>
  `,
  styleUrl: './ejecutiva.scss',
})
export class Ejecutiva {
  readonly content = input.required<CvContent>();
  readonly spec = input.required<TemplateSpec>();
  protected readonly sections = computed(() => layoutSections(this.content(), this.spec()));
}
