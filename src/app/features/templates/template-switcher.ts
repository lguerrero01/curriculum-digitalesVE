import { afterRenderEffect, Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import type { CvModel } from '../../core/models/cv.model';
import { cvContent } from '../../core/utils/cv-content';
import { LETTER_HEIGHT_PX } from '../../core/utils/page-size';
import { accentFor, templateRegistry } from './template-registry';

@Component({
  selector: 'app-template-switcher',
  imports: [NgComponentOutlet],
  host: {
    '[style.--cv-accent]': 'accent()',
    '[attr.data-align]': 'cv().alineacion',
    '[style.--photo-radius]': 'circularPhoto() ? "50%" : null',
    '[style.--photo-ratio]': 'circularPhoto() ? "1" : null',
    '[style.--photo-height]': 'circularPhoto() ? "auto" : null',
  },
  styles: `
    :host { display: block; position: relative; }
    .page-guide {
      position: absolute; inset-inline: 0; z-index: 1; pointer-events: none;
      border-top: 1px dashed var(--color-muted); text-align: right;
      color: var(--color-muted); font: 12px/1.2 sans-serif;
    }
    .page-guide span { padding: 2px 8px; background: white; }
  `,
  template: `
    <ng-container *ngComponentOutlet="spec().component; inputs: inputs()" />
    @for (offset of pageGuides(); track $index) {
      <div class="page-guide no-print" [style.top.px]="offset"><span>Fin de página {{ $index + 1 }}</span></div>
    }
  `,
})
export class TemplateSwitcher {
  readonly cv = input.required<CvModel>();
  /** Guías de fin de página (no en las miniaturas de "Mis CVs"). */
  readonly guides = input(true);
  private readonly spec = computed(() => templateRegistry[this.cv().plantilla]);
  protected readonly accent = computed(() => accentFor(this.cv()));
  private readonly content = cvContent(this.cv);
  protected readonly circularPhoto = computed(() => this.cv().personal.fotoForma === 'circulo');
  protected readonly pageGuides = signal<number[]>([]);
  protected readonly inputs = computed(() => {
    const spec = this.spec();
    return { ...spec.inputs, spec, content: this.content() };
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const resize = new ResizeObserver(() => {
      const pages = host.querySelectorAll<HTMLElement>('.page');
      const guides: number[] = [];
      pages.forEach((page, index) => {
        for (let end = LETTER_HEIGHT_PX; end < page.offsetHeight; end += LETTER_HEIGHT_PX) {
          guides.push(page.offsetTop + end);
        }
        if (index < pages.length - 1) guides.push(page.offsetTop + page.offsetHeight);
      });
      const previous = this.pageGuides();
      if (guides.length !== previous.length || guides.some((offset, index) => offset !== previous[index])) {
        this.pageGuides.set(guides);
      }
    });
    afterRenderEffect({ read: () => {
      this.spec();
      resize.disconnect();
      if (!this.guides()) return;
      resize.observe(host);
      const firstPage = host.querySelector('.page');
      if (firstPage) resize.observe(firstPage);
    } });
    inject(DestroyRef).onDestroy(() => resize.disconnect());
  }
}
