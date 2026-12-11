import { Component, computed, input } from '@angular/core';
import { atsSections, CvContent } from '../../core/utils/cv-content';
import { CvSection } from './cv-section';

@Component({
  selector: 'app-ats',
  imports: [CvSection],
  template: `
    @let cv = content();
    <article class="cv page">
      @if (cv.nombre) { <h1>{{ cv.nombre }}</h1> }
      @if (cv.cargo) { <p><strong>{{ cv.cargo }}</strong></p> }
      @if (cv.contacto.length) { <p>{{ cv.contacto.join(' | ') }}</p> }
      @for (section of sections(); track section.id) {
        <app-cv-section [section]="section" [columns]="section.id === 'habilidades' || section.id === 'aptitudes'" />
      }
    </article>
  `,
  styleUrl: './ats.scss',
})
export class Ats {
  readonly content = input.required<CvContent>();
  protected readonly sections = computed(() => atsSections(this.content()));
}
