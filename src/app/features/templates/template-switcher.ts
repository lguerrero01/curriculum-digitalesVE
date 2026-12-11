import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, signal, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { Plantilla, plantillaLabels, plantillas } from '../../core/models/cv.model';
import { CvStore } from '../../core/services/cv-store.service';
import { cvContent } from '../../core/utils/cv-content';
import { Ejecutiva } from './ejecutiva';
import { HarvardLayout } from './harvard';
import { Ats } from './ats';
import { Moderna } from './moderna';
import { Lateral } from './lateral';
import { Timeline } from './timeline';
import { Elegante } from './elegante';
import { Compacta } from './compacta';

const components = {
  ejecutiva: Ejecutiva,
  harvard: HarvardLayout,
  'harvard-sin-foto': HarvardLayout,
  ats: Ats,
  moderna: Moderna,
  lateral: Lateral,
  timeline: Timeline,
  elegante: Elegante,
  compacta: Compacta,
} satisfies Record<Plantilla, unknown>;

export const templateRegistry = plantillas.map(id => ({ id, label: plantillaLabels[id], component: components[id] as Type<unknown> }));

@Component({
  selector: 'app-template-switcher',
  imports: [NgComponentOutlet],
  host: {
    '[style.--cv-accent]': 'store.cv().colorPrincipal || null',
    '[class.photo-circle]': 'store.cv().personal.fotoForma === "circulo"',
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
    <ng-container *ngComponentOutlet="selected().component; inputs: inputs()" />
    @for (offset of pageGuides(); track $index) {
      <div class="page-guide no-print" [style.top.px]="offset"><span>Fin de página {{ $index + 1 }}</span></div>
    }
  `,
})
export class TemplateSwitcher {
  protected readonly store = inject(CvStore);
  protected readonly pageGuides = signal<number[]>([]);
  protected readonly content = computed(() => cvContent(this.store.cv()));
  protected readonly selected = computed(() => templateRegistry.find(item => item.id === this.store.plantilla())!);
  protected readonly inputs = computed(() => {
    const content = this.content();
    const { id, component } = this.selected();
    return component === HarvardLayout ? { content, withPhoto: id === 'harvard' } : { content };
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const resize = new ResizeObserver(() => {
        const pages = Array.from(host.querySelectorAll<HTMLElement>('.page'));
        const sheetHeight = 11 * 96;
        const guides: number[] = [];
        pages.forEach((page, index) => {
          for (let end = sheetHeight; end < page.offsetHeight; end += sheetHeight) {
            guides.push(page.offsetTop + end);
          }
          if (index < pages.length - 1) guides.push(page.offsetTop + page.offsetHeight);
        });
        this.pageGuides.set(guides);
      });
      const observePages = () => {
        resize.disconnect();
        resize.observe(host);
        host.querySelectorAll('.page').forEach(page => resize.observe(page));
      };
      const mutations = new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
          node instanceof Element && (node.matches('.page') || node.querySelector('.page'))))) observePages();
      });
      observePages();
      mutations.observe(host, { childList: true, subtree: true });
      destroyRef.onDestroy(() => {
        resize.disconnect();
        mutations.disconnect();
      });
    });
  }
}
