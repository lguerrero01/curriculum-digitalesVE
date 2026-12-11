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
      @for (section of sections(); track $index) {
        <app-cv-section [heading]="section.heading" [entries]="section.entries ?? []"
          [richEntries]="section.richEntries ?? []" [jobs]="section.jobs ?? []" [bullets]="section.bullets" [visible]="section.visible ?? false" />
      }
    </article>
  `,
  styles: `
    .cv { font: 11pt/1.4 Arial, sans-serif; color: #202020; padding: .65in; --section-margin: .16in 0 0; --heading-size: 12pt; }
    h1 { font-size: 21pt; margin: 0 0 .08in; }
    p { margin: 0 0 .06in; }
  `,
})
export class Ats {
  readonly content = input.required<CvContent>();
  protected readonly sections = computed(() => atsSections(this.content()));
}
