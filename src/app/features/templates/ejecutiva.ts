import { Component, computed, input } from '@angular/core';
import { SeccionId } from '../../core/models/cv.model';
import { atsSections, CvContent, seccionesDe } from '../../core/utils/cv-content';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';

const sidebarIds: readonly SeccionId[] = ['formacion', 'cursos', 'habilidades', 'aptitudes', 'idiomas'];

@Component({
  selector: 'app-ejecutiva',
  imports: [CvSection, ContactList],
  template: `
    @let cv = content();
    <article class="cv page">
      <aside>
        @if (cv.foto) { <div class="photo-wrap"><img [src]="cv.foto" alt="Fotografía profesional"></div> }
        @if (cv.contacto.length) {
          <app-contact-list class="contact" [items]="cv.contacto" [showIcons]="cv.mostrarIconos" layout="column" />
        }
        @for (section of sidebarSections(); track section.id) {
          <app-cv-section [section]="section" />
        }
      </aside>
      <div class="main">
        @if (cv.nombre) { <h1>{{ cv.nombre }}</h1> }
        @if (cv.cargo) { <p class="headline">{{ cv.cargo }}</p> }
        @for (section of mainSections(); track section.id) {
          <app-cv-section [class.profile]="section.id === 'perfil'" [section]="section" />
        }
      </div>
    </article>
  `,
  styleUrl: './ejecutiva.scss',
})
export class Ejecutiva {
  readonly content = input.required<CvContent>();
  private readonly sections = computed(() => atsSections(this.content()).map(section => {
    switch (section.id) {
      case 'perfil': return { ...section, heading: '' };
      case 'cursos': return { ...section, heading: 'Cursos realizados' };
      case 'habilidades': return { ...section, heading: 'Habilidades' };
      case 'aptitudes': return { ...section, heading: 'Aptitudes' };
      case 'referencias': return { ...section, bullets: true };
      default: return section;
    }
  }));
  protected readonly sidebarSections = computed(() => seccionesDe(this.sections(), sidebarIds));
  protected readonly mainSections = computed(() => seccionesDe(this.sections(), sidebarIds, true));
}
