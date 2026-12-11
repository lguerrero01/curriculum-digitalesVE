import { Component, computed, input } from '@angular/core';
import { AtsSection } from '../../core/utils/cv-content';
import type { TemplateSpec } from './template-registry';

@Component({
  selector: 'app-cv-section',
  template: `
    @let item = section();
    <section [attr.data-align]="item.align">
      @if (item.heading) { <h2>{{ item.heading }}</h2> }
      <div class="entries" [class.tags]="skills() === 'tags'" [class.columns]="skills() === 'columns'">
        @for (entry of item.entries; track $index) {
          <div class="entry rich-content" [class.bullet]="item.bullets && skills() !== 'tags'" [innerHTML]="entry"></div>
        }
      </div>
      @for (job of item.jobs; track $index) {
        <div class="job" [class.timeline]="timeline()">
          @if (timeline()) { <div class="date">{{ job.fechas }}</div> }
          <div class="job-details">
            @if (job.empresa) { <div class="company">{{ job.empresa }}</div> }
            @if (job.cargo) { <div class="meta">{{ job.cargo }}</div> }
            @if (!timeline() && job.fechas) { <div class="meta">{{ job.fechas }}</div> }
            @if (job.resumen) { <div class="description rich-content" [innerHTML]="job.resumen"></div> }
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    :host { display: contents; }
    section { display: var(--section-display, block); grid-template-columns: var(--section-columns, none); column-gap: var(--section-gap, 0); align-items: start; padding: var(--section-padding, 0); border-top: var(--section-top, 0); border-bottom: var(--section-bottom, 0); margin: var(--section-margin, 0); }
    .entries, .entry, .job { grid-column: var(--section-content-column, auto); }
    h2 { grid-column: 1; grid-row: 1; color: var(--heading-color, inherit); font-family: var(--heading-font, inherit); font-size: var(--heading-size, inherit); line-height: var(--heading-line, 1); font-weight: var(--heading-weight, 800); margin: var(--heading-margin, 0 0 1.2mm); text-transform: var(--heading-case, none); font-variant-caps: var(--heading-caps, normal); letter-spacing: var(--heading-tracking, normal); text-align: var(--heading-align, start); border-bottom: var(--heading-rule, 0); padding-bottom: var(--heading-padding, 0); }
    .entries { display: contents; }
    .entries.columns { display: block; columns: 2; column-gap: 5mm; }
    .entries.columns .entry { break-inside: avoid; }
    .entries.tags { display: var(--tags-display, flex); justify-content: var(--cv-flex-align); gap: 1.5mm; flex-wrap: wrap; grid-template-columns: var(--tags-columns, none); }
    .entries.tags .entry { margin: 0; padding: .7mm 2mm; border-radius: var(--tag-radius, 2mm); background: color-mix(in srgb, var(--accent) 9%, white); border: 1px solid color-mix(in srgb, var(--accent) 24%, white); break-inside: avoid; }
    .entry { margin: var(--entry-margin, 0 0 1.4mm); font-size: var(--entry-size, inherit); line-height: var(--entry-line, inherit); text-align: var(--cv-text-align); text-align-last: var(--cv-text-align-last); white-space: pre-line; }
    .entry:last-child, .job:last-child { margin-bottom: 0; }
    .bullet { padding-left: .8em; text-indent: -.8em; }
    .bullet::before { content: '• '; font-weight: 900; }
    .job { margin: var(--job-margin, 0 0 3mm); font-size: var(--job-size, inherit); line-height: var(--job-line, inherit); }
    .company { font-weight: 800; text-transform: var(--company-case, none); font-size: var(--company-size, inherit); break-after: avoid; }
    .company::before { content: var(--company-prefix, none); }
    .meta { font-weight: 700; break-after: avoid; }
    .description { text-align: var(--cv-text-align); text-align-last: var(--cv-text-align-last); margin-top: .5mm; white-space: pre-line; }
    .job-details { display: contents; }
    .timeline { display: grid; grid-template-columns: 1.15in minmax(0, 1fr); margin: 0; }
    .timeline .date { font-size: .88em; font-weight: 600; padding: 0 3mm 3.5mm 0; }
    .timeline .job-details { display: block; position: relative; border-inline-start: 1px solid color-mix(in srgb, var(--accent) 55%, white); padding: 0 0 3.5mm 4mm; }
    .timeline .job-details::before { content: ''; position: absolute; inset: .38em auto auto -3.5px; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
    .description.rich-content, .entry:has(> *) { white-space: pre-wrap; }
    :host ::ng-deep .rich-content p { margin: 0; }
    :host ::ng-deep .rich-content ul { margin: 0; padding-inline-start: 1.4em; list-style: disc; }
    :host ::ng-deep .rich-content li { text-indent: 0; }
    :host ::ng-deep .rich-content.bullet > p { display: inline; }
    @media print {
      .entry, .job { break-inside: avoid; }
    }
  `,
})
export class CvSection {
  readonly section = input.required<AtsSection>();
  readonly skills = input<TemplateSpec['skillsDisplay'] | null>(null);
  readonly jobsDisplay = input<TemplateSpec['jobsDisplay']>('list');
  protected readonly timeline = computed(() => this.jobsDisplay() === 'timeline');
}
