import { booleanAttribute, Component, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';

@Component({
  selector: 'app-cv-section',
  template: `
    @if (visible() || entries().length || richEntries().length || jobs().length) {
      <section>
        @if (heading()) { <h2>{{ heading() }}</h2> }
        @for (entry of entries(); track $index) {
          <p class="entry" [class.bullet]="bullets()">{{ entry }}</p>
        }
        @for (entry of richEntries(); track $index) {
          <div class="entry rich-content" [class.bullet]="bullets()" [innerHTML]="entry"></div>
        }
        @for (job of jobs(); track $index) {
          <div class="job">
            @if (job.empresa) { <div class="company">{{ job.empresa }}</div> }
            @if (job.cargo) { <div class="meta">{{ job.cargo }}</div> }
            @if (job.fechas) { <div class="meta">{{ job.fechas }}</div> }
            @if (job.resumen) { <div class="description rich-content" [innerHTML]="job.resumen"></div> }
          </div>
        }
      </section>
    }
  `,
  styles: `
    :host { display: contents; }
    section { padding: var(--section-padding, 0); border-top: var(--section-top, 0); border-bottom: var(--section-bottom, 0); margin: var(--section-margin, 0); }
    h2 { color: var(--heading-color, inherit); font-size: var(--heading-size, inherit); line-height: var(--heading-line, 1); font-weight: 800; margin: var(--heading-margin, 0 0 1.2mm); text-transform: var(--heading-case, none); border-bottom: var(--heading-rule, 0); padding-bottom: var(--heading-padding, 0); break-after: avoid; }
    .entry { margin: var(--entry-margin, 0 0 1.4mm); font-size: var(--entry-size, inherit); line-height: var(--entry-line, inherit); text-align: var(--entry-align, left); white-space: pre-line; }
    .entry:last-child, .job:last-child { margin-bottom: 0; }
    .bullet { padding-left: .8em; text-indent: -.8em; }
    .bullet::before { content: '• '; font-weight: 900; }
    .job { margin: var(--job-margin, 0 0 3mm); font-size: var(--job-size, inherit); line-height: var(--job-line, inherit); }
    .company { font-weight: 800; text-transform: var(--company-case, none); font-size: var(--company-size, inherit); break-after: avoid; }
    .company::before { content: var(--company-prefix, none); }
    .meta { font-weight: 700; break-after: avoid; }
    .description { text-align: var(--description-align, left); margin-top: .5mm; white-space: pre-line; }
    .rich-content { white-space: pre-wrap; }
    :host ::ng-deep .rich-content p { margin: 0; }
    :host ::ng-deep .rich-content ul { margin: 0; padding-inline-start: 1.4em; list-style: disc; }
    :host ::ng-deep .rich-content li { text-indent: 0; }
    :host ::ng-deep .rich-content.bullet > p { display: inline; }
  `,
})
export class CvSection {
  readonly heading = input('');
  readonly visible = input(false, { transform: booleanAttribute });
  readonly entries = input<string[]>([]);
  readonly richEntries = input<string[]>([]);
  readonly jobs = input<CvContent['experiencias']>([]);
  readonly bullets = input(false, { transform: booleanAttribute });
}
